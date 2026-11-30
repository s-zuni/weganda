import json
import unittest
from datetime import date, timedelta
from unittest import mock

from tests import _bootstrap  # noqa: F401
from bot.analytics_service import AnalyticsService
from config import Config
from crawlers.nurselink_crawler import (
    TIER_PUBLIC, TIER_UNIV, NurseLinkCrawler, classify_org, extract_role, is_nurse_posting,
)
from pipeline import content_pillars as cp
from pipeline.fallback_posts import FUN
from pipeline.insights import FetchResult, fetch_insights
from pipeline.job_digest import (
    build_digest, build_package, from_job, new_window_start, render_threads_post, short_org, to_job,
)
from pipeline.publishers.instagram_publisher import InstagramPublisher
from pipeline.quality_gate import check_posts, check_texts
from pipeline.threads_viral_engine import _is_well_formatted, make_choice

TODAY = date(2026, 11, 30)


def activity(aid, org, title, end_iso, apply_type="NORMAL", start="2026-11-20T15:00:00.000Z"):
    return f"Activity:{aid}", {
        "__typename": "Activity", "id": aid, "organizationName": org, "title": title,
        "recruitProcedure": {"applyStartDate": start, "applyEndDate": end_iso, "applyType": apply_type},
    }


def page(*acts):
    state = dict(acts)
    data = {"props": {"pageProps": {"__APOLLO_STATE__": state}}}
    return f'<html><script id="__NEXT_DATA__" type="application/json">{json.dumps(data, ensure_ascii=False)}</script></html>'


SAMPLE = page(
    activity("1", "인하대학교병원", "[~12/07] 인하대학교병원 2026년 심장혈관흉부외과 전담간호사 모집 (정규전환 기회부여)", "2026-12-07T06:00:00.000Z"),
    activity("2", "서울아산병원 ", "[~12/02] 서울아산병원 2026년 호흡기내과 간호사 모집", "2026-12-02T14:00:00.000Z"),
    activity("3", "통영적십자병원", "[~12/02] 통영적십자병원 2026년 정규직 간호사 채용 공고", "2026-12-02T14:59:00.000Z"),
    activity("4", "영천요양병원", "[영천요양병원] E/N간호사를 모집합니다", "2026-12-08T14:59:00.000Z"),
    activity("5", "아주대학교병원", "[~12/12] 아주대학교병원 2026년 간호조무사(계약직) 모집공고", "2026-12-12T14:59:00.000Z"),
    activity("6", "삼성서울병원", "[~채용시까지] 삼성서울병원 2026년 간호본부 간호사 채용", "2027-02-01T14:59:59.000Z", "ASAP"),
    activity("7", "서울아산병원", "[~12/02] 서울아산병원 2026년 임상시험센터 연구코디네이터 모집", "2026-12-02T14:00:00.000Z"),
    activity("8", "아주대학교병원", "[~12/02] 아주대학교병원 2026년 병동 간호사 모집", "2026-12-02T14:59:00.000Z"),
    activity("9", "아주대학교병원", "[~12/02] 아주대학교병원 2026년 병동 간호사 모집", "2026-12-02T14:59:00.000Z"),  # 중복
)


class NurseLink(unittest.TestCase):
    def test_classification(self):
        self.assertEqual(classify_org("서울아산병원 "), TIER_UNIV)
        self.assertEqual(classify_org("가톨릭대학교 서울성모병원"), TIER_UNIV)
        self.assertEqual(classify_org("통영적십자병원"), TIER_PUBLIC)
        self.assertEqual(classify_org("경상국립대학교병원"), TIER_PUBLIC)
        self.assertIsNone(classify_org("영천요양병원"))
        self.assertIsNone(classify_org("뷰티온의원 시흥은계점"))
        self.assertIsNone(classify_org("연세우리병원"))

    def test_nurse_titles_only(self):
        self.assertTrue(is_nurse_posting("서울아산병원 2026년 호흡기내과 간호사 모집"))
        self.assertFalse(is_nurse_posting("아주대학교병원 간호조무사(계약직) 모집"))
        self.assertFalse(is_nurse_posting("서울아산병원 임상시험센터 연구코디네이터 모집"))

    def test_role_extraction(self):
        self.assertEqual(
            extract_role("인하대학교병원", "[~12/07] 인하대학교병원 2026년 심장혈관흉부외과 전담간호사 모집 (정규전환 기회부여)"),
            "심장혈관흉부외과 전담간호사",
        )

    def test_parse_filters_dedupes_and_converts_to_kst(self):
        items = NurseLinkCrawler().parse_listings(SAMPLE)
        orgs = sorted(i.org for i in items)
        self.assertEqual(orgs, ["삼성서울병원", "서울아산병원", "아주대학교병원", "인하대학교병원", "통영적십자병원"])
        by_org = {i.org: i for i in items}
        # 06:00Z = 15:00 KST, 14:00Z = 23:00 KST, 14:59Z = 23:59 KST — 모두 같은 날
        self.assertEqual(by_org["인하대학교병원"].end, date(2026, 12, 7))
        self.assertEqual(by_org["서울아산병원"].end, date(2026, 12, 2))
        self.assertIsNone(by_org["삼성서울병원"].end)  # 채용시까지

    def test_broken_pages_return_empty(self):
        crawler = NurseLinkCrawler()
        self.assertEqual(crawler.parse_listings(""), [])
        self.assertEqual(crawler.parse_listings("<html>no data</html>"), [])
        self.assertEqual(crawler.parse_listings('<script id="__NEXT_DATA__">{bad json</script>'), [])


class Digest(unittest.TestCase):
    """TODAY=11/30(월): 새 공고 창은 금 11/27~일 11/29, 마감 임박은 11/30~12/1."""

    def setUp(self):
        def act(aid, org, role, start, end):
            return activity(aid, org, f"[~12/09] {org} 2026년 {role} 간호사 모집", end, start=start)

        self.listings = NurseLinkCrawler().parse_listings(page(
            act("1", "서울아산병원", "호흡기내과", "2026-11-26T15:00:00.000Z", "2026-12-08T14:59:00.000Z"),   # 금 시작
            act("2", "인하대학교병원", "소아청소년과", "2026-11-28T15:00:00.000Z", "2026-12-03T14:59:00.000Z"),  # 일 시작, 마감 빠름
            act("3", "통영적십자병원", "병동", "2026-11-29T15:00:00.000Z", "2026-12-05T14:59:00.000Z"),     # 오늘 시작 → 제외
            act("4", "경북대학교병원", "중환자실", "2026-11-20T15:00:00.000Z", "2026-11-30T14:59:00.000Z"),   # 오늘 마감
            act("5", "아주대학교병원", "외래", "2026-11-20T15:00:00.000Z", "2026-12-01T14:59:00.000Z"),     # 내일 마감
            act("6", "삼성서울병원", "외래", "2026-11-20T15:00:00.000Z", "2026-12-20T14:59:00.000Z"),       # 해당 없음
        ))
        self.digest = build_digest(self.listings, TODAY)

    def test_new_postings_use_start_date_and_monday_includes_weekend(self):
        self.assertEqual([d.day for d in self.digest.days], [date(2026, 11, 27), date(2026, 11, 29)])
        self.assertEqual(self.digest.total, 2)
        # 화요일이면 어제(월) 시작분만 본다
        tue = build_digest(self.listings, date(2026, 12, 1))
        self.assertEqual([i.org for i in tue.new_items], ["통영적십자병원"])
        self.assertEqual(new_window_start(date(2026, 12, 2)), date(2026, 12, 1))

    def test_items_sorted_by_deadline(self):
        self.assertEqual([i.org for i in self.digest.new_items], ["인하대학교병원", "서울아산병원"])

    def test_closing_soon_is_today_and_tomorrow_only(self):
        self.assertEqual([i.org for i in self.digest.closing], ["경북대학교병원", "아주대학교병원"])

    def test_nothing_new_gives_none(self):
        self.assertIsNone(build_digest(self.listings, date(2026, 12, 20)))
        self.assertIsNone(build_digest([], TODAY))

    def test_threads_post_fits_and_passes_gate(self):
        post = render_threads_post(self.digest)
        self.assertLessEqual(len(post), 480)
        self.assertFalse(check_posts([post]).blocked)
        self.assertTrue(_is_well_formatted([post]))
        self.assertIn("(~12/3)", post)
        self.assertIn("오늘·내일 마감", post)

    def test_threads_post_stays_within_limit_for_busy_days(self):
        many = [activity(str(i), "서울아산병원", f"[~12/0{1 + i % 8}] 서울아산병원 2026년 매우 긴 이름의 진료과 전담간호사 모집 {i}",
                         f"2026-12-0{1 + i % 8}T14:00:00.000Z", start="2026-11-28T15:00:00.000Z") for i in range(60)]
        digest = build_digest(NurseLinkCrawler().parse_listings(page(*many)), TODAY)
        self.assertLessEqual(len(render_threads_post(digest)), 480)

    def test_package_is_complete_and_clean(self):
        pkg = build_package(self.digest)
        self.assertTrue(3 <= len(pkg.carousel.slides) <= 6)
        self.assertEqual(pkg.carousel.slides[0].slide_type, "cover")
        self.assertEqual(pkg.carousel.slides[-1].slide_type, "cta")
        self.assertEqual(pkg.carousel.slides[-2].title, "오늘·내일 마감")
        self.assertLessEqual(len(pkg.carousel.caption), 2200)
        texts = [pkg.carousel.caption, pkg.community.title, pkg.community.content, *pkg.threads.posts]
        self.assertFalse(check_texts(texts).issues)
        self.assertEqual(pkg.source_id, f"nurselink:digest:{TODAY.isoformat()}")

    def test_job_roundtrip_keeps_digest(self):
        job = to_job(self.digest)
        self.assertEqual(job.source, "nurselink")
        again = from_job(job)
        self.assertEqual([d.day for d in again.days], [d.day for d in self.digest.days])
        self.assertEqual(again.total, self.digest.total)
        self.assertEqual(len(again.closing), 2)
        job.raw_details = "not json"
        self.assertIsNone(from_job(job))

    def test_short_org(self):
        self.assertEqual(short_org("고려대학교 안암병원"), "고려대 안암병원")
        self.assertEqual(short_org("인하대학교병원"), "인하대병원")
        self.assertEqual(short_org("가톨릭대학교 서울성모병원"), "서울성모병원")


class FunContent(unittest.TestCase):
    def test_exactly_twenty_percent_of_slots(self):
        start = date(2026, 12, 1)
        slots = [((start + timedelta(days=i)).isoformat(), s) for i in range(30) for s in ("morning", "afternoon", "evening")]
        fun = [x for x in slots if cp.is_fun_slot(*x, every=5)]
        self.assertEqual(len(fun), 18)
        self.assertEqual({s for _, s in fun}, {"morning", "afternoon", "evening"})  # 시간대가 고르게 돈다
        self.assertFalse(any(cp.is_fun_slot(*x, every=0) for x in slots))
        self.assertFalse(cp.is_fun_slot("bad-date", "morning"))

    def test_fun_formats_only_when_forced(self):
        for slot in ("morning", "afternoon", "evening"):
            self.assertTrue(cp.formats_for_slot(slot, False, cp.PILLAR_FUN), slot)
            self.assertFalse([f for f in cp.formats_for_slot(slot, True) if f.pillar == cp.PILLAR_FUN])
            choice = make_choice(slot, False, force_pillar=cp.PILLAR_FUN)
            self.assertEqual(choice.format.pillar, cp.PILLAR_FUN)
        self.assertTrue(all(f.closing in cp.CLOSING_STYLES for f in cp.FUN_FORMATS))

    def test_fallback_fun_posts_pass_gate(self):
        for post in FUN:
            self.assertFalse(check_posts([post]).issues, post[:20])
            self.assertTrue(_is_well_formatted([post]))


class Resp:
    def __init__(self, status, body):
        self.status_code, self._body, self.ok, self.text = status, body, status < 400, ""

    def json(self):
        return self._body


class MissingPost(unittest.TestCase):
    ERR = {"error": {"code": 100, "error_subcode": 33, "message":
           "Unsupported get request. Object with ID '1' does not exist, cannot be loaded due to missing permissions, or does not support this operation"}}

    def test_deleted_post_is_not_a_channel_wide_failure(self):
        res = fetch_insights("u", {}, http_get=lambda *a, **k: Resp(400, self.ERR))
        self.assertFalse(res.ok)
        self.assertTrue(res.gone)
        self.assertFalse(res.fatal)
        real = fetch_insights("u", {}, http_get=lambda *a, **k: Resp(
            400, {"error": {"code": 10, "message": "Application does not have permission"}}))
        self.assertTrue(real.fatal)
        self.assertFalse(real.gone)

    def test_service_skips_gone_post_and_collects_the_rest(self):
        s = _bootstrap.make_storage()
        now = 1_800_000_000
        for ext in ("GONE", "OK1", "OK2"):
            s.record_content_post(channel="threads", external_id=ext, slot="x", published_ts=now - 2 * 86400)

        class Pub:
            def __init__(self):
                self.calls = []

            def fetch_insights(self, ext):
                self.calls.append(ext)
                return FetchResult(False, error="[100] gone", gone=True) if ext == "GONE" else FetchResult(True, {"views": 9.0})

        pub, sent = Pub(), []
        service = AnalyticsService(s, lambda: pub, None, None, notify=sent.append, clock=lambda: now)
        Config.INSIGHTS_ENABLED = True
        self.assertEqual(service.collect(), 2)
        self.assertEqual(sent, [])  # 알림 없음
        pub.calls.clear()
        service.collect()
        self.assertEqual(pub.calls, [])  # 삭제된 글은 다시 시도하지 않고, 나머지는 이미 수집됨


class InstagramAccountCorrection(unittest.TestCase):
    def test_wrong_account_id_is_corrected_from_token_scopes(self):
        err = Resp(400, {"error": {"code": 100, "message": "Object does not exist ... missing permissions"}})

        def fake_get(url, params=None, timeout=0):
            if url.endswith("/debug_token"):
                return Resp(200, {"data": {"granular_scopes": [{"scope": "instagram_basic", "target_ids": ["RIGHT"]}]}})
            return Resp(200, {"id": "RIGHT"}) if url.endswith("/RIGHT") else err

        with mock.patch("pipeline.publishers.instagram_publisher.requests.get", fake_get), \
                mock.patch.object(Config, "FB_APP_ID", "app"), mock.patch.object(Config, "FB_APP_SECRET", "secret"):
            pub = InstagramPublisher()
            pub.account_id, pub.access_token = "WRONG", "token"
            self.assertIsNone(pub.check_token())
            self.assertEqual(pub.account_id, "RIGHT")
            self.assertEqual(pub.corrected_from, "WRONG")

    def test_without_app_credentials_gives_actionable_message(self):
        err = Resp(400, {"error": {"code": 100, "message": "Object does not exist ... missing permissions"}})
        with mock.patch("pipeline.publishers.instagram_publisher.requests.get", lambda *a, **k: err), \
                mock.patch.object(Config, "FB_APP_ID", ""), mock.patch.object(Config, "FB_APP_SECRET", ""):
            pub = InstagramPublisher()
            pub.account_id, pub.access_token = "WRONG", "token"
            msg = pub.check_token()
            self.assertIn("INSTAGRAM_ACCOUNT_ID", msg)
            self.assertEqual(pub.account_id, "WRONG")


if __name__ == "__main__":
    unittest.main()

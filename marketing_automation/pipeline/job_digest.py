"""널스링크 채용달력 공고를 '어제 새로 올라온 공고 + 오늘·내일 마감 공고'로 묶어 인스타 카드뉴스·쓰레드·앱 커뮤니티용 콘텐츠로 만든다.

- 새 공고: 접수 시작일이 어제인 공고 (월요일에는 주말이 비므로 금·토·일 시작분을 함께 묶는다)
- 마감 임박: 오늘·내일 마감되는 공고 (이미 새 공고에 들어간 것은 제외)

LLM을 쓰지 않는다. 기관명·직무·날짜만 그대로 옮기므로 사실 오류(없는 공고·틀린 날짜)가 생기지 않는다.
"""
import json
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Dict, List, Optional, Sequence

from crawlers.models import RawJobPosting, d_day_label
from crawlers.nurselink_crawler import RecruitListing
from pipeline.content_planner import (
    CarouselPlan, CommunityPlan, ContentPackage, SlideItem, ThreadsPlan,
)

SOURCE = "nurselink"
MAX_THREADS_LEN = 460     # Threads 본문 한도(500자)에 여유
MAX_SLIDE_ITEMS = 4       # 카드뉴스 한 장에 담는 공고 수
MAX_NEW_SLIDES = 3        # 표지·마감 임박·CTA 제외 새 공고 슬라이드 수 (총 6장)
SOON_DAYS = 1             # 오늘 + N일 안에 마감되는 공고를 '마감 임박'으로 본다
_WEEKDAYS = "월화수목금토일"

# 기관명을 짧게 (쓰레드 줄 길이 절약). 긴 이름부터 치환한다.
_ORG_SHORT = (
    ("가톨릭대학교 ", ""), ("차의과학대학교 ", ""),
    ("대학교병원", "대병원"), ("대학병원", "대병원"), ("대학교 ", "대 "), ("대학교", "대"),
)


def short_org(name: str) -> str:
    out = name.strip()
    for old, new in _ORG_SHORT:
        out = out.replace(old, new)
    return out.strip() or name.strip()


def _clip(text: str, limit: int) -> str:
    """limit자 이내로 자른다. 가능하면 단어(공백) 경계에서 자르고 '…'를 붙인다."""
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    space = cut.rfind(" ")
    if space >= int(limit * 0.6):
        cut = cut[:space]
    return cut.rstrip(" ([") + "…"


def day_label(d: date) -> str:
    return f"{d.month}/{d.day}({_WEEKDAYS[d.weekday()]})"


def _end_label(item: RecruitListing) -> str:
    return "상시" if item.end is None else f"~{item.end.month}/{item.end.day}"


def _deadline_order(i: RecruitListing):
    return (i.end or date.max, short_org(i.org), i.role)  # 마감 빠른 순, 상시는 마지막


@dataclass(frozen=True)
class DigestDay:
    day: date                      # 접수 시작일
    items: List[RecruitListing]


@dataclass(frozen=True)
class JobDigest:
    today: date
    days: List[DigestDay]          # 새 공고(접수 시작일별)
    closing: List[RecruitListing]  # 오늘·내일 마감 공고

    @property
    def total(self) -> int:
        return sum(len(d.items) for d in self.days)

    @property
    def new_items(self) -> List[RecruitListing]:
        """새 공고 전체를 마감 빠른 순으로 (상시는 마지막)."""
        return sorted((i for d in self.days for i in d.items), key=_deadline_order)


def new_window_start(today: date) -> date:
    """새 공고로 볼 접수 시작일의 하한. 월요일에는 금요일부터(주말에 올라온 공고 포함), 그 외에는 어제."""
    return today - timedelta(days=3 if today.weekday() == 0 else 1)


def build_digest(listings: Sequence[RecruitListing], today: date) -> Optional[JobDigest]:
    """접수 시작일이 어제(월요일이면 금~일)인 공고를 묶고 오늘·내일 마감 공고를 덧붙인다. 새 공고가 없으면 None."""
    start = new_window_start(today)
    by_day: Dict[date, List[RecruitListing]] = {}
    for item in listings:
        if item.start and start <= item.start < today:
            by_day.setdefault(item.start, []).append(item)
    if not by_day:
        return None

    order = _deadline_order
    days = [DigestDay(d, sorted(items, key=order)) for d, items in sorted(by_day.items())]
    new_ids = {i.listing_id for d in days for i in d.items}
    last = today + timedelta(days=SOON_DAYS)
    closing = sorted(
        (i for i in listings if i.end and today <= i.end <= last and i.listing_id not in new_ids),
        key=order,
    )
    return JobDigest(today=today, days=days, closing=closing)


def _span_label(digest: JobDigest) -> str:
    first, last = digest.days[0].day, digest.days[-1].day
    return day_label(first) if first == last else f"{day_label(first)}~{day_label(last)}"


def _line(item: RecruitListing, role_len: int = 18, with_end: bool = True) -> str:
    text = f"· {short_org(item.org)} {_clip(item.role, role_len)}"
    return f"{text} ({_end_label(item)})" if with_end else text


def render_threads_post(digest: JobDigest) -> str:
    """쓰레드 본문 1개. 새 공고를 마감 빠른 순으로 채우고, 한도를 넘으면 '외 N건'으로 줄인다."""
    head = f"어제 올라온 간호사 채용 공고\n{_span_label(digest)} 접수 시작 · {digest.total}건"
    tail = "저장해두고 마감 전에 챙기세요\n이번에 지원할 곳 있으면 댓글로 알려주세요"
    soon_lines = [_line(i, 14) for i in digest.closing[:2]]
    soon_block = "\n".join(["오늘·내일 마감", *soon_lines]) if soon_lines else ""

    def compose(n: int, soon: str) -> str:
        lines = [_line(i) for i in digest.new_items[:n]]
        if n < digest.total:
            lines.append(f"· 외 {digest.total - n}건")
        parts = [head, "\n".join(lines)]
        if soon:
            parts.append(soon)
        parts.append(tail)
        return "\n\n".join(parts)

    n = min(digest.total, 6)
    while n > 1 and len(compose(n, soon_block)) > MAX_THREADS_LEN:
        n -= 1
    text = compose(n, soon_block)
    if len(text) > MAX_THREADS_LEN and soon_block:  # 그래도 길면 마감 임박 블록을 뺀다
        text = compose(n, "")
    return _clip(text, 480)


def render_slides(digest: JobDigest) -> List[SlideItem]:
    slides = [SlideItem(
        slide_type="cover",
        title="어제 올라온\n간호사 채용 공고",
        subtitle=f"{_span_label(digest)} 접수 시작 · 대학병원·공공병원",
        badge=f"{digest.total}건",
        bullets=["마감 빠른 순으로 모아봤어요", "저장해두고 마감 전에 확인하세요"],
    )]
    items = digest.new_items
    chunks = [items[i:i + MAX_SLIDE_ITEMS] for i in range(0, len(items), MAX_SLIDE_ITEMS)]
    shown_chunks = chunks[:MAX_NEW_SLIDES]
    for idx, chunk in enumerate(shown_chunks, start=1):
        bullets = [f"{short_org(i.org)} · {_clip(i.role, 20)} ({_end_label(i)})" for i in chunk]
        if idx == len(shown_chunks) and len(items) > idx * MAX_SLIDE_ITEMS:
            bullets.append(f"외 {len(items) - idx * MAX_SLIDE_ITEMS}건은 캡션·앱에서 확인")
        slides.append(SlideItem(
            slide_type="schedule", title="새로 올라온 공고",
            subtitle=f"{idx}/{len(shown_chunks)}", badge="NEW", bullets=bullets,
        ))
    if digest.closing:
        slides.append(SlideItem(
            slide_type="schedule", title="오늘·내일 마감",
            subtitle=f"{len(digest.closing)}건", badge="마감 임박",
            bullets=[f"{short_org(i.org)} · {_clip(i.role, 20)} ({_end_label(i)})" for i in digest.closing[:MAX_SLIDE_ITEMS]],
        ))
    slides.append(SlideItem(
        slide_type="cta",
        title="마감일 놓치지 않게\n캘린더에 기록하세요",
        subtitle="간호사를 위한 듀티 & 일정 캘린더",
        badge="weganda 우간다",
        bullets=["채용 일정과 3교대 듀티를 한곳에서", "프로필 링크에서 우간다 앱 확인 👉"],
    ))
    return slides


def render_caption(digest: JobDigest) -> str:
    lines = [f"📢 어제 올라온 간호사 채용 공고 ({digest.total}건)", "대학병원·공공병원 새 공고를 마감 빠른 순으로 모았어요.\n"]
    for d in digest.days:
        lines.append(f"🆕 {day_label(d.day)} 접수 시작")
        lines += [_line(i, 24) for i in d.items]
        lines.append("")
    if digest.closing:
        lines.append("⏰ 오늘·내일 마감")
        lines += [_line(i, 24) for i in digest.closing]
        lines.append("")
    lines += [
        "※ 접수 기간·자격 등 세부 내용은 각 병원 공식 공고 원문을 꼭 확인하세요.",
        "",
        "📱 간호사 듀티 관리와 채용/취업 정보는 프로필 링크의 '우간다(weganda)' 앱에서",
        "",
        "#간호사채용 #간호사취업 #병원채용 #대학병원 #공공병원 #우간다 #weganda #간호사",
    ]
    return _clip("\n".join(lines), 2200)


def render_community(digest: JobDigest) -> CommunityPlan:
    parts = [f"## 🆕 어제 올라온 간호사 채용 공고\n\n대학병원·공공병원 새 공고를 **마감 빠른 순**으로 정리했어요. (총 {digest.total}건)\n"]
    for d in digest.days:
        parts.append(f"### {day_label(d.day)} 접수 시작")
        parts += [f"- **{i.org}** — {i.role} ({_end_label(i)})" for i in d.items]
        parts.append("")
    if digest.closing:
        parts.append("### ⏰ 오늘·내일 마감")
        parts += [f"- **{i.org}** — {i.role} ({_end_label(i)})" for i in digest.closing]
        parts.append("")
    parts.append("---\n*접수 기간과 자격 요건은 각 병원 공식 채용 페이지의 원문 공고를 반드시 확인하세요. 공고 목록은 널스링크 채용달력을 참고했습니다.*")
    return CommunityPlan(
        category="채용/취업 정보",
        title=_clip(f"[신규 채용] {_span_label(digest)} 올라온 대학병원·공공병원 간호사 공고 {digest.total}건", 200),
        content="\n".join(parts),
    )


def _soonest_label(digest: JobDigest) -> str:
    ends = [i.end for i in digest.new_items + digest.closing if i.end]
    return d_day_label((min(ends) - digest.today).days) if ends else ""


def build_package(digest: JobDigest) -> ContentPackage:
    return ContentPackage(
        hospital_name="주요 병원 신규 채용 공고",
        d_day=_soonest_label(digest),
        carousel=CarouselPlan(slides=render_slides(digest), caption=render_caption(digest)),
        threads=ThreadsPlan(posts=[render_threads_post(digest)]),
        community=render_community(digest),
        source_id=f"{SOURCE}:digest:{digest.today.isoformat()}",
        source_url="",
    )


# ---- RawJobPosting 어댑터: 기존 승인·발행·중복방지 흐름이 '공고 1건'을 기준으로 동작하므로 다이제스트를 공고 1건처럼 싣는다 ----
def _row(i: RecruitListing) -> List[Optional[str]]:
    return [i.org, i.role, i.tier, i.listing_id, i.start.isoformat() if i.start else None, i.end.isoformat() if i.end else None]


def to_job(digest: JobDigest) -> RawJobPosting:
    payload = {"today": digest.today.isoformat(), "new": [_row(i) for i in digest.new_items], "closing": [_row(i) for i in digest.closing]}
    ends = [i.end for i in digest.new_items if i.end]
    soonest = min(ends) if ends else None
    return RawJobPosting(
        hospital_name="주요 병원 신규 채용 공고",
        title=f"{_span_label(digest)} 접수 시작 간호사 공고 {digest.total}건",
        category="대학병원·공공병원",
        deadline=soonest.isoformat() if soonest else "상시",
        d_day=_soonest_label(digest),
        url="",
        raw_details=json.dumps(payload, ensure_ascii=False),
        source=SOURCE,
        source_id=f"{SOURCE}:digest:{digest.today.isoformat()}",
        hire_type="",
        days_left=(soonest - digest.today).days if soonest else None,
    )


def from_job(job: RawJobPosting) -> Optional[JobDigest]:
    if job.source != SOURCE:
        return None
    try:
        raw = json.loads(job.raw_details)

        def listing(r: Sequence[Optional[str]]) -> RecruitListing:
            org, role, tier, lid, start, end = r
            return RecruitListing(
                lid, org, role, role, tier,
                date.fromisoformat(start) if start else None, date.fromisoformat(end) if end else None,
            )

        by_day: Dict[date, List[RecruitListing]] = {}
        for r in raw["new"]:
            item = listing(r)
            by_day.setdefault(item.start, []).append(item)
        days = [DigestDay(d, items) for d, items in sorted(by_day.items())]
        if not days:
            return None
        return JobDigest(date.fromisoformat(raw["today"]), days, [listing(r) for r in raw.get("closing", [])])
    except (ValueError, KeyError, TypeError):
        return None

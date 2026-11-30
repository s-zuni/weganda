"""널스링크(nurse-link.co.kr) 채용달력 수집기.

채용달력 페이지는 서버가 이번 달 공고를 Next.js 의 __NEXT_DATA__(Apollo 캐시)에 담아 내려준다.
별도 API 호출 없이 이 페이지 한 장(robots.txt 허용 경로)만 읽어서 기관명·공고명·접수 기간을 얻는다.

- 대상: 주요 대학병원 + 공공병원의 '간호사' 공고 (요양병원·의원·간호조무사·연구원 공고는 제외)
- 마감일은 한국시간(KST) 날짜로 변환한다 (원본은 UTC라 그대로 쓰면 하루씩 밀린다)
"""
import json
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from config import redact_secrets
from .base_crawler import BaseCrawler

CALENDAR_URL = "https://nurse-link.co.kr/recruit-calendar"
KST = timezone(timedelta(hours=9))

TIER_UNIV = "대학병원"
TIER_PUBLIC = "공공병원"

# 간호사 대상이 아니거나 '주요 병원'으로 보기 어려운 기관/직무
_EXCLUDE_ORG_RE = re.compile(r"요양|한방|한의원|의원$|의원\s|아동|소아청소년과병원|재활|안과|치과|피부|이송|코드블루|학원|협회|감염병관리지원단")
_EXCLUDE_TITLE_RE = re.compile(r"간호조무사|간호보조|서무|병원보조원|조무사|사회복지|위촉연구원|연구원\s|행정|원무|영양사|약사|방사선사")

# 대학병원: 학교법인/대학 병원, 의료원(대학 소속), 빅5·주요 사립대 병원 브랜드
_UNIV_RE = re.compile(
    r"대학교?\s*(?:[가-힣]+\s*)?(?:병원|의료원)|대학교?\s*부속|대의료원|"
    r"세브란스|아산병원|삼성서울|삼성창원|서울성모|성모병원|성빈센트|"
    r"경희의료원|이화의료원|이대(?:목동|서울)병원|서울대병원|분당서울대|"
    r"한림대|순천향|강남차병원|차의과학|고신대|가천|인하대|을지대|"
    r"강동성심|구로성심|동탄성심|한강성심"
)
# 공공병원: 국립·시립·도립·군립·지방의료원, 공공기관 운영 병원
_PUBLIC_RE = re.compile(
    r"국립|시립|도립|군립|공립|지방의료원|서울의료원|적십자|보훈|산재|근로복지|"
    r"경찰병원|일산병원|원자력|국민건강보험|보라매|서울특별시|경기도의료원|인천의료원|"
    r"[가-힣]+의료원$"
)


@dataclass(frozen=True)
class RecruitListing:
    listing_id: str
    org: str          # 기관명 (정리된 이름)
    title: str        # 공고 제목 원문
    role: str         # 기관명·연도·[~12/07] 등을 뺀 직무 설명
    tier: str         # TIER_UNIV | TIER_PUBLIC
    start: Optional[date]
    end: Optional[date]  # None = 채용시까지(상시)


def _to_kst_date(iso_text: Any) -> Optional[date]:
    if not isinstance(iso_text, str) or not iso_text:
        return None
    try:
        dt = datetime.fromisoformat(iso_text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(KST).date()


def classify_org(name: str) -> Optional[str]:
    """주요 대학병원/공공병원이면 구분을, 아니면 None. 공공 키워드를 먼저 본다(국립대병원은 공공으로 표기)."""
    name = (name or "").strip()
    if not name or _EXCLUDE_ORG_RE.search(name):
        return None
    if re.search(r"국립|시립|도립|군립|공립|지방의료원|서울의료원|적십자|보훈|산재|근로복지|경찰병원|일산병원|원자력|국민건강보험|보라매", name):
        return TIER_PUBLIC
    if _UNIV_RE.search(name):
        return TIER_UNIV
    if _PUBLIC_RE.search(name):
        return TIER_PUBLIC
    return None


def is_nurse_posting(title: str) -> bool:
    """간호사 공고인지. '간호'가 들어가고 조무사·보조원·행정 등 비간호 직무가 아닌 것."""
    return "간호" in (title or "") and not _EXCLUDE_TITLE_RE.search(title or "")


# 직무 설명에서 빼도 의미가 바뀌지 않는 군더더기 (부서 접두어·채용 문구)
_ROLE_NOISE_RE = re.compile(
    r"^(?:간호부|간호국|간호본부|간호처|간호팀)\s+|"
    r"(?:신규|신입)?\s*교?직원|공개\s*채용|채용\s*공고|모집\s*공고|채용\s*안내|"
    r"(?:수시|상시)\s*채용|\s채용(?=\s|$)|\s모집(?=\s|$)"
)


def extract_role(org: str, title: str) -> str:
    """'[~12/07] 인하대학교병원 2026년 심장혈관흉부외과 전담간호사 모집 (정규전환 기회부여)' → '심장혈관흉부외과 전담간호사'."""
    text = re.sub(r"^\s*\[[^\]]*\]\s*", "", title or "")           # 맨 앞 [~12/07], [11/01~01/24], [~채용시까지]
    text = text.replace(org.strip(), " ", 1) if org.strip() else text
    text = re.sub(r"20\d{2}\s*S?\s*년?", " ", text)                # 2026년
    text = re.sub(r"\([^)]*(?:기회|가능|우대)[^)]*\)", " ", text)   # (정규전환 기회부여) 같은 부가 설명
    text = re.sub(r"\[([^\]]*)\]", lambda m: f"({m.group(1)})", text)  # 중간 [계약직] → (계약직)
    for _ in range(3):
        text = _ROLE_NOISE_RE.sub(" ", re.sub(r"\s+", " ", text).strip())
    text = re.sub(r"\(\s*\)", " ", text)
    text = re.sub(r"\s+", " ", text).strip(" -/·")
    if text and "간호" not in text:  # '간호부 ○○과' 처럼 부서명에만 간호가 있던 경우 직군이 사라지지 않게 보정
        text += " 간호직"
    return text or (title or "").strip()


class NurseLinkCrawler(BaseCrawler):
    def parse_listings(self, html: str) -> List[RecruitListing]:
        match = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html or "", re.S)
        if not match:
            return []
        try:
            state: Dict[str, Any] = json.loads(match.group(1))["props"]["pageProps"]["__APOLLO_STATE__"]
        except (ValueError, KeyError, TypeError):
            return []

        listings: List[RecruitListing] = []
        seen = set()
        for key, node in state.items():
            if not key.startswith("Activity:") or not isinstance(node, dict):
                continue
            org = str(node.get("organizationName") or "").strip()
            title = str(node.get("title") or "").strip()
            tier = classify_org(org)
            if not tier or not is_nurse_posting(title):
                continue
            proc = node.get("recruitProcedure") or {}
            always = proc.get("applyType") == "ASAP"
            end = None if always else _to_kst_date(proc.get("applyEndDate"))
            if not always and end is None:
                continue  # 마감일을 알 수 없는 공고는 날짜별 묶음에 넣을 수 없다
            role = extract_role(org, title)
            dedupe = (org, role, end)
            if dedupe in seen:
                continue
            seen.add(dedupe)
            listings.append(RecruitListing(
                listing_id=str(node.get("id") or key),
                org=org,
                title=title,
                role=role,
                tier=tier,
                start=_to_kst_date(proc.get("applyStartDate")),
                end=end,
            ))
        return listings

    def fetch_listings(self) -> List[RecruitListing]:
        """채용달력 페이지를 읽어 대상 공고를 돌려준다. 실패하면 빈 목록(호출자가 다른 수집원으로 대체)."""
        html = self.fetch(CALENDAR_URL)
        if not html:
            return []
        try:
            return self.parse_listings(html)
        except Exception as e:  # 페이지 구조가 바뀌어도 발행 흐름을 막지 않는다
            print(f"[널스링크] 파싱 실패: {type(e).__name__}: {redact_secrets(e)}")
            return []

-- App Store Guidelines 5.1.1(i) / 5.1.2(i) 대응:
-- 제3자 AI 서비스 데이터 전송에 대한 기능별 동의(agreed=true) 및 철회(agreed=false) 이력을 기록할 수 있도록
-- consent_type 허용 목록에 AI 기능별 유형을 추가한다. (기존 RLS: 본인 행만 추가/조회 — 변경 없음)
alter table public.consent_logs drop constraint if exists consent_logs_consent_type_check;
alter table public.consent_logs add constraint consent_logs_consent_type_check
  check (consent_type = any (array[
    'age14','age18','terms','privacy','membership','marketing','community',
    'ai_ask_ai','ai_fortune','ai_saju','ai_ocr'
  ]::text[]));

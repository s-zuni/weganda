/**
 * aiDataConsent.ts
 * Apple App Store Guidelines 5.1.1(i) & 5.1.2(i) 준수 — 제3자 AI 서비스 데이터 전송 고지 단일 원천.
 *
 * 기능별로 (1) 실제로 전송되는 데이터 항목, (2) 수신자, (3) 이용 목적을 정의한다.
 * 각 Edge Function(supabase/functions/*)의 프롬프트/요청 본문이 바뀌면 이 파일도 반드시 함께 갱신해야 한다.
 *  - askAi  → clinical-ai-qa
 *  - fortune → fortune-generate
 *  - saju   → saju-analyze, saju-chat
 *  - ocr    → schedule-ocr
 */

export type AiConsentFeature = 'askAi' | 'fortune' | 'saju' | 'ocr';

/** 고지 내용이 바뀌면 버전을 올린다 — consent_logs에 동의 문구 버전으로 기록된다. */
export const AI_CONSENT_VERSION = 'v2';

export interface AiConsentRecipient {
  company: string;
  service: string;
  country: string;
  note?: string;
}

export interface AiConsentFeatureInfo {
  /** 동의 화면/설정 화면에 표시할 기능 이름 */
  featureName: string;
  /** 설정 화면 보조 설명 */
  settingDescription: string;
  recipients: AiConsentRecipient[];
  dataItems: string[];
  purpose: string;
}

const OPENAI: AiConsentRecipient = {
  company: 'OpenAI, L.L.C.',
  service: 'OpenAI API',
  country: '미국',
};

const GOOGLE_GEMINI: AiConsentRecipient = {
  company: 'Google LLC',
  service: 'Google Gemini API',
  country: '미국',
  note: 'OpenAI 처리 실패 시 대체 처리',
};

export const AI_CONSENT_FEATURES: Record<AiConsentFeature, AiConsentFeatureInfo> = {
  askAi: {
    featureName: '간호 학습 AI 어시스턴트',
    settingDescription: '학습 탭의 AI 질문',
    recipients: [OPENAI],
    dataItems: [
      '직접 입력한 질문 내용',
      '같은 대화창의 최근 대화 내용(최대 6개 메시지)',
    ],
    purpose: '질문에 대한 AI 답변 생성',
  },
  fortune: {
    featureName: 'AI 워크스타일 & 컨디션 리포트',
    settingDescription: '오늘의 운세·컨디션 리포트',
    recipients: [OPENAI],
    dataItems: [
      '본인의 생년월일, 태어난 시간, 양력/음력, 성별',
      '애인운 이용 시: 입력한 상대방의 생년월일, 태어난 시간, MBTI',
      '직업운 이용 시: 입력한 동료의 이름',
    ],
    purpose: '오늘의 운세 및 컨디션 리포트 생성',
  },
  saju: {
    featureName: 'AI 워크스타일 리포트 & 상담',
    settingDescription: '사주 심층 리포트·AI 상담',
    recipients: [OPENAI],
    dataItems: [
      '본인의 생년월일, 태어난 시간, 양력/음력, 성별 및 이를 바탕으로 계산된 사주 정보',
      '입력한 경우: 본인의 MBTI',
      'AI 상담 이용 시: 직접 입력한 질문과 최근 대화 내용',
      '궁합 분석 이용 시: 입력한 상대방의 이름과 상대방 생년월일로 계산된 사주 정보',
    ],
    purpose: '워크스타일 심층 리포트 및 AI 상담 답변 생성',
  },
  ocr: {
    featureName: '근무표 이미지 AI 인식(OCR)',
    settingDescription: '근무표 사진 자동 인식',
    recipients: [OPENAI, GOOGLE_GEMINI],
    dataItems: [
      '업로드한 근무표 이미지(이미지에 포함된 이름 등 모든 내용)',
      '대상 연월 및 근무 코드 설정',
    ],
    purpose: '근무표 이미지에서 근무 일정을 인식',
  },
};

/** 모든 기능에 공통으로 적용되는 보호 조치 및 미전송 항목 고지 */
export const AI_CONSENT_COMMON_NOTICES: string[] = [
  '이름, 이메일, 병원·병동 정보 등 계정 정보는 함께 전송하지 않습니다.',
  '모든 데이터는 TLS로 암호화되어 전송되며, 위 목적 외에는 사용되지 않습니다.',
  '전송된 데이터는 제3자 AI 모델 학습에 사용되지 않으며, 수신자는 우간다 개인정보 처리방침과 동등하거나 그 이상의 보호 수준으로 처리합니다.',
  '동의는 마이페이지 > AI 데이터 전송 동의 관리에서 언제든 철회할 수 있습니다.',
];

export const AI_CONSENT_FEATURE_ORDER: AiConsentFeature[] = ['askAi', 'fortune', 'saju', 'ocr'];

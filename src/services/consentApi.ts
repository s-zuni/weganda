import { Platform } from 'react-native';
import { supabase } from './supabase';
import { TERMS_OF_SERVICE, PRIVACY_POLICY, COMMUNITY_TERMS } from '../constants/legal';
import { AI_CONSENT_VERSION, type AiConsentFeature } from '../constants/aiDataConsent';

// 로그인 시점에 사용자가 동의한 약관 버전을 서버에 기록한다(분쟁·법적 입증 대비). RLS: 본인 행만 추가/조회.
// 세션이 없으면(게스트 등) no-op. 기록 실패가 로그인 흐름을 막지 않도록 호출부에서 예외를 삼킨다.
type ConsentType = 'age18' | 'terms' | 'privacy' | 'community';

const AGE18_VERSION = 'v1'; // 만 18세 이상 확인 문구 버전 (App Store Guideline 1.2: 18+)

// 주의: 'age18', 'community'는 consent_logs_consent_type_check 제약에 포함되어야 한다
// (supabase/migrations/20261013_consent_logs_age18_community.sql 적용 필수).
const CURRENT_CONSENTS: { type: ConsentType; version: string }[] = [
  { type: 'age18', version: AGE18_VERSION },
  { type: 'terms', version: TERMS_OF_SERVICE.version },
  { type: 'privacy', version: PRIVACY_POLICY.version },
  { type: 'community', version: COMMUNITY_TERMS.version },
];

// 제3자 AI 데이터 전송 동의 유형 (supabase/migrations/20261202120000_consent_logs_ai_features.sql 적용 필수)
const AI_CONSENT_TYPES: Record<AiConsentFeature, string> = {
  askAi: 'ai_ask_ai',
  fortune: 'ai_fortune',
  saju: 'ai_saju',
  ocr: 'ai_ocr',
};

export const consentApi = {
  // 제3자 AI 데이터 전송 동의/철회 이력 기록 (Guideline 5.1.1(i)/5.1.2(i) 입증용).
  // 세션이 없으면(게스트 등) no-op. 기록 실패가 기능 이용을 막지 않도록 호출부에서 예외를 삼킨다.
  async recordAiDataConsent(feature: AiConsentFeature, agreed: boolean): Promise<void> {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return;

    const { error } = await supabase.from('consent_logs').insert({
      user_id: userId,
      consent_type: AI_CONSENT_TYPES[feature],
      document_version: AI_CONSENT_VERSION,
      agreed,
      platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
    });
    if (error) throw error;
  },

  // 현재 약관 버전에 모두 동의한 이력이 있는지 확인(최초 가입자/약관 개정 시 false)
  async hasAgreedCurrent(): Promise<boolean> {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return true;

    const { data, error } = await supabase
      .from('consent_logs')
      .select('consent_type, document_version')
      .eq('user_id', userId);
    if (error) throw error;

    const recorded = new Set((data || []).map((r) => `${r.consent_type}:${r.document_version}`));
    return CURRENT_CONSENTS.every((c) => recorded.has(`${c.type}:${c.version}`));
  },

  // 현재 약관 버전에 대한 동의 이력이 없는 항목만 기록
  async recordCurrentConsents(): Promise<void> {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return;

    const { data: existing, error: selectError } = await supabase
      .from('consent_logs')
      .select('consent_type, document_version')
      .eq('user_id', userId);

    if (selectError) {
      console.error('Error fetching consent logs:', selectError);
      throw selectError;
    }

    const recorded = new Set((existing || []).map((r) => `${r.consent_type}:${r.document_version}`));
    const rows = CURRENT_CONSENTS.filter((c) => !recorded.has(`${c.type}:${c.version}`)).map((c) => ({
      user_id: userId,
      consent_type: c.type,
      document_version: c.version,
      agreed: true,
      platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
    }));

    if (rows.length === 0) return;

    const { error } = await supabase.from('consent_logs').insert(rows);
    if (error) {
      console.error('Error recording consent logs:', error);
      throw error;
    }
  },
};

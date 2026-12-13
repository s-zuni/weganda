import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { COLORS, useAppTheme } from '../../../constants/theme';
import { BotIcon } from '../../common/Icon';
import { AiDataConsentModal } from '../../common/AiDataConsentModal';
import { useUserStore } from '../../../store/useUserStore';
import {
  AI_CONSENT_FEATURES,
  AI_CONSENT_FEATURE_ORDER,
  type AiConsentFeature,
} from '../../../constants/aiDataConsent';

/**
 * 제3자 AI 데이터 전송 동의 관리 (Guideline 5.1.1(i)/5.1.2(i)) —
 * 기능별 동의 현황을 보여주고, 철회(즉시) 및 재동의(고지 모달 경유)를 지원한다.
 */
export const MyPageAiConsentSection: React.FC = () => {
  const theme = useAppTheme();
  const aiDataConsents = useUserStore((s) => s.aiDataConsents);
  const setAiDataConsent = useUserStore((s) => s.setAiDataConsent);
  const [pendingFeature, setPendingFeature] = useState<AiConsentFeature | null>(null);

  const handleToggle = (feature: AiConsentFeature, next: boolean) => {
    if (next) {
      // 재동의는 반드시 전송 항목·수신자 고지를 다시 보여준 뒤 받는다
      setPendingFeature(feature);
      return;
    }
    setAiDataConsent(feature, false);
  };

  return (
    <View style={[styles.sectionCard, { borderColor: theme.border }]}>
      <View style={styles.sectionTitleGroup}>
        <BotIcon size={18} color={theme.primary} />
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>AI 데이터 전송 동의 관리</Text>
      </View>
      <Text style={[styles.sectionDesc, { color: theme.textMuted }]}>
        아래 기능은 이용 시 입력한 데이터를 외부 AI 서비스(OpenAI, Google)로 전송합니다. 동의를 끄면 해당 기능의 데이터 전송이 즉시 중단됩니다.
      </Text>

      {AI_CONSENT_FEATURE_ORDER.map((feature) => {
        const info = AI_CONSENT_FEATURES[feature];
        const agreed = aiDataConsents[feature] === true;
        return (
          <View key={feature} style={[styles.row, { borderTopColor: theme.border }]}>
            <View style={styles.rowTexts}>
              <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>{info.featureName}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                {info.settingDescription} · {info.recipients.map((r) => r.company).join(', ')}
              </Text>
            </View>
            <Switch
              value={agreed}
              onValueChange={(next) => handleToggle(feature, next)}
              trackColor={{ false: COLORS.border, true: theme.primaryLight }}
              thumbColor={agreed ? theme.primary : COLORS.cardBackground}
              accessibilityLabel={`${info.featureName} AI 데이터 전송 동의`}
            />
          </View>
        );
      })}

      {pendingFeature && (
        <AiDataConsentModal
          visible
          feature={pendingFeature}
          onAccept={() => {
            setAiDataConsent(pendingFeature, true);
            setPendingFeature(null);
          }}
          onDecline={() => setPendingFeature(null)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginTop: 12,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  sectionDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowTexts: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
});

import React, { useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, NEUTRAL, useAppTheme, type ThemeColors } from '../../constants/theme';
import { BotIcon, ShieldCheckIcon } from './Icon';
import {
  AI_CONSENT_FEATURES,
  AI_CONSENT_COMMON_NOTICES,
  type AiConsentFeature,
} from '../../constants/aiDataConsent';

interface AiDataConsentModalProps {
  visible: boolean;
  /** 동의 대상 기능 — 기능별로 실제 전송 항목/수신자를 고지한다 */
  feature: AiConsentFeature;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * Apple App Store Guidelines 5.1.1(i) & 5.1.2(i) 준수:
 * 제3자 AI 서비스로 데이터를 전송하기 전, 해당 기능이 실제로 전송하는
 * 1) 데이터 항목, 2) 수신자(제3자 AI 제공자), 3) 이용 목적과 보호 조치를 고지하고
 * 사용자의 명시적 사전 동의를 받는 모달. 고지 내용의 단일 원천은 constants/aiDataConsent.ts.
 */
export const AiDataConsentModal: React.FC<AiDataConsentModalProps> = ({
  visible,
  feature,
  onAccept,
  onDecline,
}) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const info = AI_CONSENT_FEATURES[feature];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={Platform.OS === 'android'}
      onRequestClose={onDecline}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { marginBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <BotIcon size={24} color={theme.primary} />
            </View>
            <Text style={styles.title}>제3자 AI 서비스 데이터 전송 동의</Text>
            <Text style={styles.subtitle}>
              '{info.featureName}' 기능을 이용하면 아래 데이터가 외부 AI 서비스로 전송됩니다. 동의하신 경우에만 전송됩니다.
            </Text>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.infoBox}>
              <Text style={styles.sectionTitle}>1. 전송되는 데이터</Text>
              {info.dataItems.map((item) => (
                <Text key={item} style={styles.itemText}>• {item}</Text>
              ))}
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.sectionTitle}>2. 데이터를 받는 곳 (수신자)</Text>
              {info.recipients.map((r) => (
                <Text key={r.company} style={styles.itemText}>
                  • <Text style={styles.bold}>{r.company}</Text> ({r.country}) — {r.service}
                  {r.note ? ` (${r.note})` : ''}
                </Text>
              ))}
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.sectionTitle}>3. 이용 목적 및 보호 조치</Text>
              <Text style={styles.itemText}>• 이용 목적: {info.purpose}</Text>
              {AI_CONSENT_COMMON_NOTICES.map((notice) => (
                <Text key={notice} style={styles.itemText}>• {notice}</Text>
              ))}
            </View>

            <View style={styles.shieldRow}>
              <ShieldCheckIcon size={16} color={COLORS.status.success} />
              <Text style={styles.shieldText}>
                동의하지 않으면 이 기능만 이용할 수 없으며, 듀티 캘린더·수당 계산·커뮤니티 등 다른 기능은 그대로 이용하실 수 있습니다.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.declineBtn}
              onPress={onDecline}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="동의하지 않음"
            >
              <Text style={styles.declineBtnText}>동의하지 않음</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={onAccept}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${info.featureName} 데이터 전송에 동의하고 사용하기`}
            >
              <Text style={styles.acceptBtnText}>동의하고 사용하기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 24,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '85%',
      backgroundColor: '#FFFFFF',
      borderRadius: 24,
      padding: 22,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 10,
    },
    header: {
      alignItems: 'center',
      marginBottom: 14,
    },
    iconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.primaryTint,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: COLORS.textPrimary,
      textAlign: 'center',
      marginBottom: 6,
    },
    subtitle: {
      fontSize: 13,
      color: COLORS.textSecondary,
      textAlign: 'center',
      lineHeight: 19,
    },
    bodyScroll: {
      maxHeight: 330,
      marginBottom: 16,
    },
    infoBox: {
      backgroundColor: NEUTRAL.gray50,
      borderRadius: 14,
      padding: 13,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    itemText: {
      fontSize: 12.5,
      color: COLORS.textSecondary,
      lineHeight: 19,
    },
    bold: {
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    shieldRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      paddingHorizontal: 4,
      marginTop: 4,
      marginBottom: 4,
    },
    shieldText: {
      flex: 1,
      fontSize: 12,
      color: COLORS.textMuted,
      lineHeight: 17,
    },
    buttonRow: {
      flexDirection: 'row',
      gap: 10,
    },
    declineBtn: {
      flex: 1,
      height: 48,
      borderRadius: 24,
      backgroundColor: NEUTRAL.gray100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    declineBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    acceptBtn: {
      flex: 1.4,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    acceptBtnText: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.onPrimaryText,
    },
  });

export default AiDataConsentModal;

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, useAppTheme, type ThemeColors } from '../../../constants/theme';
import { useStudyStore } from '../../../store/useStudyStore';
import { useUserStore } from '../../../store/useUserStore';
import { OFFICIAL_MEDICAL_CITATIONS } from '../../../constants/medicalCitations';
import { FREE_LIMITS } from '../../../constants/membership';
import { PaywallBottomSheet } from '../../common/PaywallBottomSheet';
import { AiDataConsentModal } from '../../common/AiDataConsentModal';
import { MembershipScreen } from '../../../screens/MyPage/MembershipScreen';
import { BotIcon, SendIcon } from '../../common/Icon';
import { useKeyboardOffset } from '../../../hooks/useKeyboardOffset';
import { SwipeDismissModal } from '../../common/SwipeDismissModal';

interface AskAiModalProps {
  visible: boolean;
  onClose: () => void;
  initialQuestion?: string;
}

const QUICK_QUESTIONS = [
  '기초 단위 환산(mg, mcg, mL) 원리 알려줘',
  'K-ACLS 심폐소생술 핵심 프로토콜',
  '수혈 간호 핵심 5R 원칙',
  'SBAR 의사소통 작성 요령',
];

const getCitationUrl = (agency: string) => {
  if (agency.includes('간호협회') || agency.includes('KNA')) return 'https://www.koreanurse.or.kr';
  if (agency.includes('병원간호') || agency.includes('KHNA')) return 'https://khna.or.kr';
  if (agency.includes('식약처') || agency.includes('MFDS')) return 'https://nedrug.mfds.go.kr';
  if (agency.includes('질병관리청') || agency.includes('KDCA')) return 'https://health.kdca.go.kr';
  if (agency.includes('심폐소생') || agency.includes('KACPR') || agency.includes('ACLS')) return 'https://www.kacpr.org';
  if (agency.includes('INS')) return 'https://www.ins1.org';
  return 'https://health.kdca.go.kr';
};

export const AskAiModal: React.FC<AskAiModalProps> = ({
  visible,
  onClose,
  initialQuestion,
}) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const keyboardOffset = useKeyboardOffset(Platform.OS === 'ios' ? 10 : 0);
  const insets = useSafeAreaInsets();
  const { aiMessages, askAi } = useStudyStore();
  const { isPremium, dailyAiCount, incrementDailyAiCount, setAiDataConsent } = useUserStore();
  const hasAiDataConsent = useUserStore((s) => s.aiDataConsents.askAi === true);
  const [inputText, setInputText] = useState('');
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [membershipVisible, setMembershipVisible] = useState(false);
  const [aiConsentVisible, setAiConsentVisible] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  const executeAskAi = (questionText: string) => {
    askAi(questionText);
    if (!isPremium) {
      incrementDailyAiCount();
    }
  };

  // 검색창에서 전달된 질문이 있을 경우 자동 질문 전송 (AI 데이터 전송 동의 확인)
  React.useEffect(() => {
    if (visible && initialQuestion && initialQuestion.trim()) {
      if (!isPremium && dailyAiCount >= FREE_LIMITS.maxDailyAiQueries) {
        setPaywallVisible(true);
        return;
      }
      if (!hasAiDataConsent) {
        setPendingQuestion(initialQuestion.trim());
        setAiConsentVisible(true);
        return;
      }
      executeAskAi(initialQuestion.trim());
    }
  }, [visible, initialQuestion]);

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    if (!isPremium && dailyAiCount >= FREE_LIMITS.maxDailyAiQueries) {
      setPaywallVisible(true);
      return;
    }

    if (!hasAiDataConsent) {
      setPendingQuestion(text.trim());
      setAiConsentVisible(true);
      return;
    }

    executeAskAi(text.trim());
    setInputText('');
  };

  return (
    <SwipeDismissModal visible={visible} onClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
        style={styles.container}
      >
        {/* 헤더 */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) + 14 }]}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.backText}>‹ 닫기</Text>
          </TouchableOpacity>

          <View style={styles.headerTitleRow}>
            <BotIcon size={18} color={theme.primary} />
            <Text style={styles.headerTitle}>임상 간호 AI 멘토</Text>
            {!isPremium && (
              <View style={styles.limitBadge}>
                <Text style={styles.limitBadgeText}>{dailyAiCount}/3회</Text>
              </View>
            )}
          </View>

          <View style={{ width: 40 }} />
        </View>

        {/* 퀵 질문 칩 바 */}
        <View style={styles.quickBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {QUICK_QUESTIONS.map((q, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.quickChip}
                onPress={() => handleSend(q)}
                activeOpacity={0.8}
              >
                <Text style={styles.quickChipText}>{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 의학 면책조항 및 공식 출처 안내 배너 (Guideline 1.4.1 준수) */}
        <View style={styles.medicalNoticeBar}>
          <Text style={styles.medicalNoticeTitle}>
            🩺 임상 참고 및 보건의료 공식 출처 안내
          </Text>
          <Text style={styles.medicalNoticeDesc}>
            본 AI 자문은 실무 참고용이며, 실제 투약 시 의사 처방 및 기관 프로토콜을 확인해야 합니다.
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.citationPillRow}>
            {OFFICIAL_MEDICAL_CITATIONS.map((cit) => (
              <TouchableOpacity
                key={cit.id}
                style={styles.citationPill}
                onPress={() => Linking.openURL(cit.url)}
                activeOpacity={0.7}
              >
                <Text style={styles.citationPillText}>{cit.agency} ↗</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 메시지 스트림 */}
        <ScrollView
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {aiMessages.map((msg) => {
            const isMe = msg.sender === 'user';
            return (
              <View
                key={msg.id}
                style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowAi]}
              >
                {!isMe && (
                  <View style={styles.aiAvatar}>
                    <BotIcon size={16} color={theme.primary} />
                  </View>
                )}

                <View style={{ maxWidth: '82%' }}>
                  <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleAi]}>
                    <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextAi]}>
                      {msg.text}
                    </Text>

                    {/* 🏷️ 공식 임상 지침 출처 (Grounding Badge) */}
                    {!isMe && msg.sources && msg.sources.length > 0 && (
                      <View style={styles.sourcesContainer}>
                        <View style={styles.sourceHeaderRow}>
                          <Text style={styles.sourceHeaderIcon}>🏷️</Text>
                          <Text style={styles.sourceHeaderText}>공식 표준 임상 출처 (Grounding)</Text>
                        </View>
                        {msg.sources.map((src, sIdx) => (
                          <TouchableOpacity
                            key={sIdx}
                            style={styles.sourceBadge}
                            onPress={() => Linking.openURL(getCitationUrl(src.sourceAgency))}
                            activeOpacity={0.7}
                          >
                            <View style={styles.agencyPill}>
                              <Text style={styles.agencyPillText}>{src.sourceAgency}</Text>
                            </View>
                            <Text style={styles.sourceBadgeTitle} numberOfLines={1} ellipsizeMode="tail">
                              {src.title}
                            </Text>
                            <Text style={{ fontSize: 10, color: '#2563EB', fontWeight: '700', marginLeft: 4 }}>
                              출처 ↗
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                  <Text style={[styles.timeText, isMe ? { textAlign: 'right' } : { textAlign: 'left' }]}>
                    {msg.time}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* 하단 인풋 바 */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="간호 술기, 임상 프로토콜을 질문하세요..."
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="send"
            onSubmitEditing={() => handleSend()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!inputText.trim()}
            activeOpacity={0.85}
          >
            <SendIcon size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <PaywallBottomSheet
          visible={paywallVisible}
          onClose={() => setPaywallVisible(false)}
          onSubscribe={() => {
            setPaywallVisible(false);
            setTimeout(() => setMembershipVisible(true), 250);
          }}
          onLearnMore={() => {
            setPaywallVisible(false);
            setTimeout(() => setMembershipVisible(true), 250);
          }}
          featureTitle="Ask AI 무제한 질문"
          featureDescription="무료 일일 3회 초과 시 weganda+로 무제한 임상 멘토링을 이용하세요"
        />

        <MembershipScreen
          visible={membershipVisible}
          onClose={() => setMembershipVisible(false)}
        />

        <AiDataConsentModal
          visible={aiConsentVisible}
          feature="askAi"
          onAccept={() => {
            setAiDataConsent('askAi', true);
            setAiConsentVisible(false);
            if (pendingQuestion) {
              executeAskAi(pendingQuestion);
              setPendingQuestion(null);
              setInputText('');
            }
          }}
          onDecline={() => {
            setAiConsentVisible(false);
            setPendingQuestion(null);
          }}
        />
      </KeyboardAvoidingView>
    </SwipeDismissModal>
  );
};

const createStyles = (theme: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.primary,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  quickBar: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  quickChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chatScroll: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  chatContent: {
    padding: 16,
    gap: 14,
  },
  msgRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  msgRowMe: {
    justifyContent: 'flex-end',
  },
  msgRowAi: {
    justifyContent: 'flex-start',
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleMe: {
    backgroundColor: theme.primary,
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 23,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
  },
  bubbleTextAi: {
    color: COLORS.textPrimary,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#E5E7EB',
  },
  limitBadge: {
    backgroundColor: theme.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 6,
  },
  limitBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.primary,
  },
  sourcesContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 6,
  },
  sourceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  sourceHeaderIcon: {
    fontSize: 12,
  },
  sourceHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: -0.2,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  agencyPill: {
    backgroundColor: '#EFF6FF',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  agencyPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2563EB',
    lineHeight: 14,
  },
  sourceBadgeTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    lineHeight: 16,
    flex: 1,
  },
  medicalNoticeBar: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#BAE6FD',
  },
  medicalNoticeTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0369A1',
    marginBottom: 2,
  },
  medicalNoticeDesc: {
    fontSize: 11,
    color: '#0C4A6E',
    lineHeight: 15,
    marginBottom: 6,
  },
  citationPillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  citationPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#7DD3FC',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  citationPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0284C7',
  },
});

export default AskAiModal;


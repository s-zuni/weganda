import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useFortuneStore, BirthInfo, PartnerBirthData } from '../../store/useFortuneStore';
import { COLORS, NEUTRAL, useAppTheme, type ThemeColors } from '../../constants/theme';
import {
  SAJU_CATEGORIES,
  SAJU_TOPICS,
  SajuCategoryId,
  SajuTopicItem,
} from '../../mocks/sajuCategories';
import { SajuTopicInputModal } from '../../components/specific/Fortune/SajuTopicInputModal';
import { useUserStore } from '../../store/useUserStore';
import { FREE_LIMITS } from '../../constants/membership';
import { PaywallBottomSheet } from '../../components/common/PaywallBottomSheet';
import { AiDataConsentModal } from '../../components/common/AiDataConsentModal';
import { MembershipScreen } from '../MyPage/MembershipScreen';

type RouteParams = {
  SajuCategoryTopics: {
    categoryId: SajuCategoryId;
  };
};

export const SajuCategoryTopicsScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RouteParams, 'SajuCategoryTopics'>>();
  const categoryId = route.params?.categoryId || 'nurse';

  const category = SAJU_CATEGORIES.find((c) => c.id === categoryId) || SAJU_CATEGORIES[0];
  const topics = SAJU_TOPICS[categoryId] || [];

  const { runManseryeokAnalysis, isAnalyzingManseryeok } = useFortuneStore();

  const [selectedTopic, setSelectedTopic] = useState<SajuTopicItem | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [membershipVisible, setMembershipVisible] = useState(false);
  const [aiConsentVisible, setAiConsentVisible] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<{
    birthInfo: BirthInfo;
    partnerData?: PartnerBirthData;
  } | null>(null);
  const hasAiDataConsent = useUserStore((s) => s.aiDataConsents.saju === true);
  const setAiDataConsent = useUserStore((s) => s.setAiDataConsent);

  const handleSelectTopic = (topic: SajuTopicItem) => {
    const { isPremium, monthlyFortuneCount } = useUserStore.getState();
    if (!isPremium && monthlyFortuneCount >= FREE_LIMITS.maxMonthlyFortune) {
      setPaywallVisible(true);
      return;
    }
    setSelectedTopic(topic);
    setModalVisible(true);
  };

  const executeAnalysisSubmit = async (data: {
    birthInfo: BirthInfo;
    partnerData?: PartnerBirthData;
  }) => {
    if (!selectedTopic) return;

    const { isPremium, monthlyFortuneCount } = useUserStore.getState();
    if (!isPremium && monthlyFortuneCount >= FREE_LIMITS.maxMonthlyFortune) {
      setModalVisible(false);
      setPaywallVisible(true);
      return;
    }

    const report = await runManseryeokAnalysis(
      selectedTopic,
      data.birthInfo,
      data.partnerData
    );

    if (report) {
      if (!isPremium) {
        useUserStore.getState().incrementFortuneCount();
      }
      setModalVisible(false);
      navigation.navigate('SajuDetailResult', {
        topicId: selectedTopic.id,
      });
    }
  };

  const handleAnalysisSubmit = async (data: {
    birthInfo: BirthInfo;
    partnerData?: PartnerBirthData;
  }) => {
    if (!selectedTopic) return;
    if (!hasAiDataConsent) {
      setPendingSubmitData(data);
      setAiConsentVisible(true);
      return;
    }
    await executeAnalysisSubmit(data);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 상단 네비게이션 헤더 */}
      <View style={styles.navHeader}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={NEUTRAL.gray800} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>{category.title}</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* 카테고리 메인 히어로 배너 */}
        <View style={[styles.heroCard, { backgroundColor: category.bgLightColor, borderColor: category.themeColor }]}>
          <View style={styles.masterBadgeRow}>
            <View style={[styles.masterBadge, { backgroundColor: category.themeColor }]}>
              <Text style={styles.masterBadgeText}>교대근무 라이프 & 심리 분석 리포트</Text>
            </View>
            <Text style={styles.topicsCountBadge}>총 {topics.length}개 주제</Text>
          </View>
          <Text style={styles.heroTitle}>{category.title} 정밀 분석</Text>
          <Text style={styles.heroDescription}>{category.description}</Text>

          <View style={styles.personaCallout}>
            <Ionicons name="sparkles" size={16} color={category.themeColor} />
            <Text style={styles.personaCalloutText}>
              생체 리듬 및 기질 프로필 기반 1,000자+ 심층 리포트 & 실전 가이드 제공
            </Text>
          </View>
        </View>

        {/* 사주 세부 주제 그리드 / 리스트 섹션 */}
        <View style={styles.topicsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>분석 주제를 선택하세요</Text>
            <Text style={styles.sectionSubtitle}>관심 있는 임상 및 인생 고민을 선택하세요</Text>
          </View>

          <View style={styles.topicList}>
            {topics.map((topic, index) => (
              <TouchableOpacity
                key={topic.id}
                style={styles.topicCard}
                onPress={() => handleSelectTopic(topic)}
                activeOpacity={0.88}
              >
                {/* 상단 배지 행 */}
                <View style={styles.topicTopRow}>
                  <View style={styles.topicLeftBadges}>
                    <View style={[styles.badgePill, { backgroundColor: topic.badgeColor }]}>
                      <Text style={styles.badgePillText}>{topic.badge}</Text>
                    </View>
                    <Text style={styles.readTimePill}>{topic.estimatedReadTime}</Text>
                  </View>
                  <Text style={styles.indexNumber}>0{index + 1}</Text>
                </View>

                {/* 타이틀 & 설명 */}
                <Text style={styles.topicTitle}>{topic.title}</Text>
                <Text style={styles.topicSubtitle}>{topic.subtitle}</Text>
                <Text style={styles.topicDescription}>{topic.description}</Text>

                {/* 태그 리스트 */}
                <View style={styles.tagRow}>
                  {topic.tags.map((tag) => (
                    <View key={tag} style={styles.tagBadge}>
                      <Text style={styles.tagBadgeText}>{tag}</Text>
                    </View>
                  ))}
                </View>

                {/* 액션 버튼 유도 영역 */}
                <View style={styles.cardFooter}>
                  <Text style={[styles.actionBtnText, { color: category.themeColor }]}>
                    워크스타일 리포트 받기
                  </Text>
                  <Ionicons name="arrow-forward-circle" size={20} color={category.themeColor} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* 정보 입력 팝업 모달 */}
      <SajuTopicInputModal
        visible={modalVisible}
        topic={selectedTopic || undefined}
        onClose={() => setModalVisible(false)}
        onSubmit={handleAnalysisSubmit}
        isLoading={isAnalyzingManseryeok}
      />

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
        featureTitle="워크스타일 리포트"
        featureDescription="매달 횟수 제한 없이 근무 리듬과 워크스타일 리포트를 확인하세요"
      />

      <MembershipScreen
        visible={membershipVisible}
        onClose={() => setMembershipVisible(false)}
      />

      <AiDataConsentModal
        visible={aiConsentVisible}
        feature="saju"
        onAccept={() => {
          setAiDataConsent('saju', true);
          setAiConsentVisible(false);
          if (pendingSubmitData) {
            const data = pendingSubmitData;
            setPendingSubmitData(null);
            executeAnalysisSubmit(data);
          }
        }}
        onDecline={() => {
          setAiConsentVisible(false);
          setPendingSubmitData(null);
        }}
      />
    </SafeAreaView>
  );
};

const createStyles = (theme: ThemeColors) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.cardBackground,
  },
  navHeader: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: NEUTRAL.gray900,
  },
  headerRightSpacer: {
    width: 36,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    marginBottom: 24,
  },
  masterBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  masterBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  masterBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.onPrimaryText,
  },
  topicsCountBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: NEUTRAL.gray600,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: NEUTRAL.gray900,
    marginBottom: 6,
  },
  heroDescription: {
    fontSize: 13,
    color: NEUTRAL.gray600,
    lineHeight: 19,
    marginBottom: 12,
  },
  personaCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBackground,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  personaCalloutText: {
    fontSize: 11,
    fontWeight: '600',
    color: NEUTRAL.gray700,
    flex: 1,
  },
  topicsSection: {
    marginTop: 4,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: NEUTRAL.gray900,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: NEUTRAL.gray500,
    marginTop: 2,
  },
  topicList: {
    gap: 16,
  },
  topicCard: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: NEUTRAL.gray950,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  topicTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  topicLeftBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.onPrimaryText,
  },
  readTimePill: {
    fontSize: 11,
    color: NEUTRAL.gray500,
    fontWeight: '500',
  },
  indexNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: NEUTRAL.gray300,
  },
  topicTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: NEUTRAL.gray900,
    marginBottom: 4,
  },
  topicSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: NEUTRAL.gray600,
    marginBottom: 8,
  },
  topicDescription: {
    fontSize: 13,
    color: NEUTRAL.gray500,
    lineHeight: 18,
    marginBottom: 12,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  tagBadge: {
    backgroundColor: NEUTRAL.gray100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagBadgeText: {
    fontSize: 11,
    color: NEUTRAL.gray600,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});


import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../components/common/AppHeader';
import { useFortuneStore } from '../../store/useFortuneStore';
import { useUserStore } from '../../store/useUserStore';
import { useTabBarHeight } from '../../hooks/useTabBarHeight';

// 분리된 서브 모달 및 컴포넌트들
import {
  BirthInfoModal,
  NurseSajuDetailModal,
  LoveFortuneDetailModal,
  CareerFortuneDetailModal,
  WealthFortuneDetailModal,
  BirthInfoBanner,
  HeroFortuneCard,
  ThemeFortuneGrid,
  AdviceCard,
} from '../../components/specific/Fortune';

import { PaywallBottomSheet } from '../../components/common/PaywallBottomSheet';
import { AiDataConsentModal } from '../../components/common/AiDataConsentModal';
import { MembershipScreen } from '../MyPage/MembershipScreen';
import { SajuCategoryId } from '../../mocks/sajuCategories';
import { FREE_LIMITS } from '../../constants/membership';
import { COLORS } from '../../constants/theme';
import { getDailyOverallScore } from '../../utils/dailyFortuneGenerator';

export const FortuneScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const {
    birthInfo,
    currentFortune,
    isLoading,
    fetchAiFortune,
    setSelectedCategory,
    checkDailyRefresh,
  } = useFortuneStore();
  const { isPremium, monthlyFortuneCount, incrementFortuneCount, setAiDataConsent } = useUserStore();
  const hasAiDataConsent = useUserStore((s) => s.aiDataConsents.fortune === true);
  const tabBarHeight = useTabBarHeight();
  const [aiConsentVisible, setAiConsentVisible] = useState(false);

  // 오늘 날짜 동적 계산
  const today = new Date();
  const daysOfWeek = ['일', '월', '화', '수', '목', '금', '토'];
  const formattedToday = `${today.getFullYear()}. ${today.getMonth() + 1}. ${today.getDate()} (${daysOfWeek[today.getDay()]})`;

  useEffect(() => {
    checkDailyRefresh();
    if (birthInfo.isRegistered && !currentFortune && hasAiDataConsent) {
      fetchAiFortune('daily');
    }
  }, [birthInfo.isRegistered, currentFortune, hasAiDataConsent, fetchAiFortune, checkDailyRefresh]);

  // 모달 상태 관리
  const [birthModalVisible, setBirthModalVisible] = useState(false);
  const [nurseModalVisible, setNurseModalVisible] = useState(false);
  const [loveModalVisible, setLoveModalVisible] = useState(false);
  const [careerModalVisible, setCareerModalVisible] = useState(false);
  const [wealthModalVisible, setWealthModalVisible] = useState(false);

  const [paywallVisible, setPaywallVisible] = useState(false);
  const [membershipVisible, setMembershipVisible] = useState(false);

  const executeRefreshDaily = () => {
    fetchAiFortune('daily');
    if (!isPremium) {
      incrementFortuneCount();
    }
  };

  const handleRefreshDaily = () => {
    if (!isPremium && monthlyFortuneCount >= FREE_LIMITS.maxMonthlyFortune) {
      setPaywallVisible(true);
      return;
    }
    if (!hasAiDataConsent) {
      setAiConsentVisible(true);
      return;
    }
    executeRefreshDaily();
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
      return;
    }
    navigation.navigate('Main');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      <AppHeader
        leftElement={
          <TouchableOpacity
            onPress={handleBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ flexDirection: 'row', alignItems: 'center' }}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
          >
            <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} style={{ marginRight: 4 }} />
            <Text style={{ fontSize: 17, fontWeight: '700', color: COLORS.textPrimary }}>
              워크스타일 리포트
            </Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: tabBarHeight + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 사주 탄생 정보 배너 */}
        <BirthInfoBanner
          birthInfo={birthInfo}
          onPress={() => setBirthModalVisible(true)}
        />

        {/* 메인 운세 카드 (점수 + 오늘의 행운 아이템 통합) */}
        <HeroFortuneCard
          formattedToday={formattedToday}
          overallScore={currentFortune?.overallScore ?? getDailyOverallScore(new Date(), birthInfo.birthDate)}
          isLoading={isLoading}
          onRefresh={handleRefreshDaily}
          luckyColor={currentFortune?.lucky?.color}
          luckyColorHex={currentFortune?.lucky?.colorHex}
          luckyNumber={currentFortune?.lucky?.number}
          luckyDirection={currentFortune?.lucky?.direction}
          luckyItem={currentFortune?.lucky?.item}
          birthDate={birthInfo.birthDate}
        />

        {/* 50년 명인 5대 사주 카테고리 섹션 */}
        <ThemeFortuneGrid
          isPremium={isPremium}
          monthlyFortuneCount={monthlyFortuneCount}
          onSelectCategory={(categoryId: SajuCategoryId) => {
            setSelectedCategory(categoryId);
            navigation.navigate('SajuCategoryTopics', { categoryId });
          }}
          onOpenPaywall={() => setPaywallVisible(true)}
        />

        {/* 오늘의 조언 */}
        <AdviceCard advice={currentFortune?.advice} />
      </ScrollView>

      {/* 5대 디테일 모달 컴포넌트 */}
      <BirthInfoModal
        visible={birthModalVisible}
        onClose={() => setBirthModalVisible(false)}
      />

      <NurseSajuDetailModal
        visible={nurseModalVisible}
        onClose={() => setNurseModalVisible(false)}
        onOpenBirthInfo={() => {
          setNurseModalVisible(false);
          setBirthModalVisible(true);
        }}
      />

      <LoveFortuneDetailModal
        visible={loveModalVisible}
        onClose={() => setLoveModalVisible(false)}
      />

      <CareerFortuneDetailModal
        visible={careerModalVisible}
        onClose={() => setCareerModalVisible(false)}
      />

      <WealthFortuneDetailModal
        visible={wealthModalVisible}
        onClose={() => setWealthModalVisible(false)}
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
        feature="fortune"
        onAccept={() => {
          setAiDataConsent('fortune', true);
          setAiConsentVisible(false);
          executeRefreshDaily();
        }}
        onDecline={() => setAiConsentVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
  },
});

export default FortuneScreen;

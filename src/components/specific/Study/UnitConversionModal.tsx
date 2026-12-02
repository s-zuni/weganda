import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { COLORS, NEUTRAL, useAppTheme, type ThemeColors } from '../../../constants/theme';
import { OFFICIAL_MEDICAL_CITATIONS, MEDICAL_DISCLAIMER_TEXT } from '../../../constants/medicalCitations';
import { BookOpenIcon } from '../../common/Icon';
import { SwipeableBottomSheet, BottomSheetScrollView } from '../../common/SwipeableBottomSheet';

interface UnitConversionModalProps {
  visible: boolean;
  onClose: () => void;
}

const UNIT_CONVERSION_ROWS = [
  { from: '1 kg', to: '1,000 g', note: '질량 기본 단위' },
  { from: '1 g', to: '1,000 mg', note: '밀리그램 환산' },
  { from: '1 mg', to: '1,000 mcg (μg)', note: '마이크로그램 환산' },
  { from: '1 L', to: '1,000 mL (cc)', note: '부피 기본 단위' },
  { from: '1 hr', to: '60 min (3,600 sec)', note: '시간 단위 환산' },
];


/**
 * Guideline 1.4.2 준수:
 * 약물 용량·투여량·주입 속도·점적 속도를 계산하거나 계산 공식을 안내하는 기능/콘텐츠를 모두 제거하고,
 * 약물과 무관한 SI 기본 단위 환산표(정적 레퍼런스)만 제공한다.
 */
export const UnitConversionModal: React.FC<UnitConversionModalProps> = ({
  visible,
  onClose,
}) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SwipeableBottomSheet visible={visible} onClose={onClose} height="92%">
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <BookOpenIcon size={20} color={theme.primary} />
          <Text style={styles.headerTitle}>기초 단위 환산표</Text>
        </View>

        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.closeText}>닫기</Text>
        </TouchableOpacity>
      </View>

      <BottomSheetScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introBanner}>
          <Text style={styles.introTitle}>간호학 기초 단위 학습 레퍼런스</Text>
          <Text style={styles.introDesc}>
            질량·부피·시간의 SI 기본 단위 관계를 복습할 수 있는 학습용 요약표입니다. 본 앱은 약물 용량이나 주입 속도를 계산하지 않으며, 투약은 반드시 처방과 소속 기관의 공식 지침을 따르세요.
          </Text>
        </View>

        <Text style={styles.sectionLabel}>📐 SI 기본 단위 환산표</Text>
        <View style={styles.tableCard}>
          {UNIT_CONVERSION_ROWS.map((row, idx) => (
            <View
              key={row.from}
              style={[
                styles.tableRow,
                idx < UNIT_CONVERSION_ROWS.length - 1 && styles.tableRowBorder,
              ]}
            >
              <Text style={styles.tableFrom}>{row.from}</Text>
              <Text style={styles.tableEq}>=</Text>
              <Text style={styles.tableTo}>{row.to}</Text>
              <Text style={styles.tableNote}>{row.note}</Text>
            </View>
          ))}
        </View>


        {/* 공식 간호 지침 출처 및 면책 조항 */}
        <View style={styles.citationSection}>
          <Text style={styles.citationSectionTitle}>공식 간호 지침 및 출처</Text>
          <Text style={styles.disclaimerText}>{MEDICAL_DISCLAIMER_TEXT}</Text>

          <View style={styles.citationList}>
            {OFFICIAL_MEDICAL_CITATIONS.filter((c) => c.category === '간호술기').map((cit) => (
              <TouchableOpacity
                key={cit.id}
                style={styles.citationCard}
                onPress={() => Linking.openURL(cit.url)}
                activeOpacity={0.7}
              >
                <View style={styles.citationBadge}>
                  <Text style={styles.citationBadgeText}>{cit.agency}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.citationTitle}>{cit.title}</Text>
                  <Text style={styles.citationDesc}>{cit.description}</Text>
                  <Text style={styles.citationUrl}>{cit.url} ↗</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </BottomSheetScrollView>
    </SwipeableBottomSheet>
  );
};

const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 6,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: '#F3F4F6',
    },
    headerTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '800',
      color: COLORS.textPrimary,
    },
    closeText: {
      fontSize: 15,
      fontWeight: '600',
      color: COLORS.textMuted,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 40,
    },
    introBanner: {
      backgroundColor: theme.primaryTint,
      borderRadius: 16,
      padding: 16,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.primaryTintBorder,
    },
    introTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.primary,
      marginBottom: 4,
    },
    introDesc: {
      fontSize: 12.5,
      color: COLORS.textSecondary,
      lineHeight: 18,
    },
    sectionLabel: {
      fontSize: 15,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 10,
      marginTop: 4,
    },
    tableCard: {
      backgroundColor: '#FFFFFF',
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 6,
      marginBottom: 22,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    tableRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 11,
      gap: 8,
    },
    tableRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: '#F3F4F6',
    },
    tableFrom: {
      width: 48,
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textPrimary,
    },
    tableEq: {
      fontSize: 13,
      color: COLORS.textMuted,
    },
    tableTo: {
      flex: 1,
      fontSize: 13.5,
      fontWeight: '800',
      color: theme.primary,
    },
    tableNote: {
      fontSize: 11.5,
      color: COLORS.textMuted,
    },
    citationSection: {
      marginTop: 14,
      backgroundColor: '#F8FAFC',
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: '#E2E8F0',
    },
    citationSectionTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: COLORS.textPrimary,
      marginBottom: 6,
    },
    disclaimerText: {
      fontSize: 11.5,
      color: COLORS.textSecondary,
      lineHeight: 17,
      marginBottom: 12,
    },
    citationList: {
      gap: 8,
    },
    citationCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: '#FFFFFF',
      padding: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      gap: 10,
    },
    citationBadge: {
      backgroundColor: '#EFF6FF',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    citationBadgeText: {
      fontSize: 10.5,
      fontWeight: '700',
      color: '#2563EB',
    },
    citationTitle: {
      fontSize: 12.5,
      fontWeight: '700',
      color: COLORS.textPrimary,
      marginBottom: 2,
    },
    citationDesc: {
      fontSize: 11,
      color: COLORS.textSecondary,
      marginBottom: 3,
    },
    citationUrl: {
      fontSize: 11,
      color: '#2563EB',
      fontWeight: '600',
    },
  });

export default UnitConversionModal;

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, useAppTheme, type ThemeColors } from '../../../constants/theme';
import { BookOpenIcon } from '../../common/Icon';

interface StudyUnitConversionBannerProps {
  onPress: () => void;
}

export const StudyUnitConversionBanner: React.FC<StudyUnitConversionBannerProps> = ({ onPress }) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <TouchableOpacity
      style={styles.calcCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.calcCardLeft}>
        <View style={styles.iconBox}>
          <BookOpenIcon size={20} color={COLORS.textSecondary} />
        </View>
        <View style={styles.calcTexts}>
          <View style={styles.titleRow}>
            <Text style={styles.calcTitle}>기초 단위 환산표</Text>
          </View>
          <Text style={styles.calcSub}>질량 · 부피 · 시간 SI 기본 단위 정리</Text>
        </View>
      </View>
      <View style={styles.calcGoBadge}>
        <Text style={styles.calcGoText}>환산표 보기 ›</Text>
      </View>
    </TouchableOpacity>
  );
};

const createStyles = (theme: ThemeColors) => StyleSheet.create({
  calcCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  calcCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  calcTexts: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calcTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#191F28',
  },
  calcSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  calcGoBadge: {
    backgroundColor: theme.primaryTint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  calcGoText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.primary,
  },
});


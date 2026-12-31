import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import CardBase from './CardBase';
import Divider from '../Divider/Divider';
import FolderTabShape from './FolderTabShape';
import { formatWon, truncateDigits } from '../../../utils/currency';
import { CALENDAR_WEEKDAY_LABELS } from '../../../constants/calendarScreenText';
import type { MiniCalendarData } from '../../../types/dashboard';
import {
  FEEDBACK_NEGATIVE_BOLD,
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../../assets/icons/nav/Chevron Right.png');

export const MINI_CALENDAR_TAB_OVERHANG = 25;

type MiniCalendarCardProps = {
  data: MiniCalendarData;
  onPress: () => void;
};

function MiniCalendarCard({ data, onPress }: MiniCalendarCardProps) {
  return (
    <CardBase style={styles.card}>
      <FolderTabShape fill={FILL_NEUTRAL_SUBTLE} overhang={MINI_CALENDAR_TAB_OVERHANG} />
      <Pressable style={styles.header} onPress={onPress}>
        <Text style={styles.monthLabel}>{data.monthLabel}</Text>
        <Image source={CHEVRON_RIGHT_ICON} style={styles.chevronIcon} />
      </Pressable>
      <View style={styles.dividerWrapper}>
        <Divider />
      </View>

      <View style={styles.weekdayRow}>
        {CALENDAR_WEEKDAY_LABELS.map(label => (
          <Text key={label} style={styles.weekdayLabel}>
            {label}
          </Text>
        ))}
      </View>

      {data.weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={[styles.weekRow, weekIndex > 0 && styles.weekRowSpaced]}>
          {week.map((cell, cellIndex) => {
            return (
              <View key={cell.dateKey} style={styles.dayCell}>
                <View style={styles.dateCircle}>
                  <Text
                    style={[
                      styles.dateText,
                      cellIndex === 0 && styles.dateTextSunday,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
                <View style={styles.amountWrap}>
                  {cell.income > 0 && (
                    <Text style={styles.amountTextIncome} numberOfLines={1}>
                      +{truncateDigits(formatWon(cell.income), 8)}
                    </Text>
                  )}
                  {cell.expense > 0 && (
                    <Text style={styles.amountTextExpense} numberOfLines={1}>
                      -{truncateDigits(formatWon(cell.expense), 8)}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}
    </CardBase>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthLabel: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
  },
  chevronIcon: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  dividerWrapper: {
    marginTop: 8,
    marginBottom: 15,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  weekdayLabel: {
    ...TYPOGRAPHY.subtitle3,
    width: 36,
    textAlign: 'center',
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekRowSpaced: {
    marginTop: 8,
  },
  dayCell: {
    width: 36,
    alignItems: 'center',
    gap: 4,
  },
  dateCircle: {
    width: 32,
    height: 24,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  dateTextSunday: {
    color: FEEDBACK_NEGATIVE_BOLD,
  },
  // 금액이 없는 날도 같은 높이를 잡아 주 간격이 52 로 유지되게 한다
  amountWrap: {
    height: 16,
    alignItems: 'center',
  },
  amountTextIncome: {
    ...TYPOGRAPHY.data,
    lineHeight: 8,
    color: FOREGROUND_SECONDARY,
  },
  amountTextExpense: {
    ...TYPOGRAPHY.data,
    lineHeight: 8,
    color: FOREGROUND_PRIMARY,
  },
});

export default MiniCalendarCard;

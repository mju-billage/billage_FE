import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import DateField from '../../Input/Date Field/DateField';
import { formatCompactWon, formatWon, truncateDigits } from '../../../utils/currency';
import {
  formatDateKey,
  getMonthGridWeeks,
  getRecentDaysWeeks,
} from '../../../utils/calendarGrid';
import { CALENDAR_WEEKDAY_LABELS } from '../../../constants/calendarScreenText';
import { TYPOGRAPHY } from '../../../constants/typography';
import {
  FEEDBACK_NEGATIVE_BOLD,
  FILL_NEUTRAL_NORMAL,
  FILL_SECONDARY_SUBTLE,
  FILL_SECONDARY_SUBTLER,
  FOREGROUND_DISABLED,
  FOREGROUND_INVERSE,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';

const CHEVRON_LEFT_ICON = require('../../../assets/icons/nav/Chevron Left.png');
const CHEVRON_RIGHT_ICON = require('../../../assets/icons/nav/Chevron Right.png');

// 시안 실측: 기간 시작일은 종료일(FOREGROUND_SECONDARY) 색의 60%.
// 글자는 불투명하게 유지해야 해서 opacity 대신 배경 알파를 쓴다.
const RANGE_START_FILL = 'rgba(74, 127, 231, 0.6)';

type CalendarProps = {
  year: number;
  month: number;
  selectedStartDate?: string;
  selectedEndDate?: string;
  disabledDates?: string[];
  /** ledger 전용 — 흐리게 그리고 금액을 숨긴다. disabledDates 와 달리 누를 수는 있다. */
  dimmedDates?: string[];
  outlinedDates?: string[];
  weeksToShow?: number;
  showHeader?: boolean;
  interactive?: boolean;
  onSelectDate?: (date: string) => void;
  onChangeMonth?: (delta: number) => void;
  showDateFields?: boolean;
  largeDates?: boolean;
  variant?: 'default' | 'mini' | 'ledger';
  amountsSplitByDate?: Record<number, { income: number; expense: number }>;
  todayDate?: number;
};

function Calendar({
  year,
  month,
  selectedStartDate,
  selectedEndDate,
  disabledDates,
  dimmedDates,
  outlinedDates,
  weeksToShow,
  showHeader = true,
  interactive = true,
  onSelectDate,
  onChangeMonth,
  showDateFields = true,
  largeDates = false,
  variant = 'default',
  amountsSplitByDate,
  todayDate,
}: CalendarProps) {
  const allWeeks = getMonthGridWeeks(year, month);
  const weeks =
    variant === 'mini' && todayDate != null
      ? getRecentDaysWeeks(year, month, todayDate)
      : weeksToShow != null
      ? allWeeks.slice(0, weeksToShow)
      : allWeeks;

  const renderLedgerDayCell = (
    cellIndex: number,
    cell: { date: number } | null,
  ) => {
    if (!cell) {
      return (
        <View key={cellIndex} style={[styles.dayCell, styles.dayCellLedger]} />
      );
    }
    const dateKey = formatDateKey(year, month, cell.date);
    const isSelected = dateKey === selectedStartDate || dateKey === selectedEndDate;
    const isDisabled = disabledDates?.includes(dateKey) ?? false;
    const isDimmed = isDisabled || (dimmedDates?.includes(dateKey) ?? false);
    const split = amountsSplitByDate?.[cell.date];
    const income = split?.income ?? 0;
    const expense = split?.expense ?? 0;

    const cellStyle = (pressed: boolean) => [
      styles.dayCell,
      styles.dayCellLedger,
      isSelected && styles.dayCellLedgerSelected,
      !isSelected && !isDisabled && pressed && styles.dayCellLedgerPressed,
    ];

    const content = (
      <>
        <View style={styles.ledgerDateWrap}>
          <Text
            style={[
              styles.ledgerDateText,
              isDimmed && styles.dateTextDisabled,
              isSelected && styles.ledgerDateTextSelected,
              isDisabled && styles.dateTextDisabled,
            ]}
          >
            {cell.date}
          </Text>
        </View>
        <View style={styles.ledgerAmountWrap}>
          {!isDimmed && income > 0 && (
            <Text style={styles.ledgerAmountIncome} numberOfLines={1}>
              +{formatCompactWon(income)}
            </Text>
          )}
          {!isDimmed && expense > 0 && (
            <Text style={styles.ledgerAmountExpense} numberOfLines={1}>
              -{formatCompactWon(expense)}
            </Text>
          )}
        </View>
      </>
    );

    if (interactive) {
      return (
        <Pressable
          key={cellIndex}
          style={({ pressed }) => cellStyle(pressed)}
          disabled={isDisabled}
          onPress={() => onSelectDate?.(dateKey)}
        >
          {content}
        </Pressable>
      );
    }
    return (
      <View key={cellIndex} style={cellStyle(false)}>
        {content}
      </View>
    );
  };

  const renderDefaultDayCell = (
    cellIndex: number,
    cell: { date: number } | null,
  ) => {
    if (!cell) {
      return (
        <View key={cellIndex} style={[styles.dayCell, styles.dayCellDefault]} />
      );
    }
    const dateKey = formatDateKey(year, month, cell.date);
    const isStart = dateKey === selectedStartDate;
    const isEnd = dateKey === selectedEndDate;
    const isSelected = isStart || isEnd;
    const hasRange =
      selectedStartDate != null &&
      selectedEndDate != null &&
      selectedStartDate !== selectedEndDate;
    const isRangeStart = isStart && hasRange;
    const isRangeEnd = isEnd && hasRange;
    const isSingleSelected = isSelected && !hasRange;
    const isInRange =
      selectedStartDate != null &&
      selectedEndDate != null &&
      dateKey > selectedStartDate &&
      dateKey < selectedEndDate;
    const isDisabled = disabledDates?.includes(dateKey) ?? false;
    const isOutlined =
      !isSelected &&
      !isInRange &&
      !isDisabled &&
      (outlinedDates?.includes(dateKey) ?? false);

    const cellStateStyle = (pressed: boolean) => {
      if (isSingleSelected) {
        return styles.dayCellSelected;
      }
      if (isRangeStart) {
        return styles.dayCellRangeStart;
      }
      if (isRangeEnd) {
        return styles.dayCellRangeEnd;
      }
      if (isInRange) {
        return styles.dayCellInRange;
      }
      if (isOutlined) {
        return styles.dayCellOutlined;
      }
      if (!isDisabled && pressed) {
        return styles.dayCellPressed;
      }
      return null;
    };

    const textColor =
      isSingleSelected || isRangeStart || isRangeEnd
        ? FOREGROUND_INVERSE
        : isInRange || isOutlined
        ? FOREGROUND_SECONDARY
        : isDisabled
        ? FOREGROUND_DISABLED
        : cellIndex === 0
        ? FEEDBACK_NEGATIVE_BOLD
        : FOREGROUND_NEUTRAL_NORMAL;

    const content = (
      <>
        {isOutlined && <View pointerEvents="none" style={styles.todayOutline} />}
        <Text style={[styles.dateTextDefault, { color: textColor }]}>
          {cell.date}
        </Text>
      </>
    );

    if (interactive) {
      return (
        <Pressable
          key={cellIndex}
          style={({ pressed }) => [
            styles.dayCell,
            styles.dayCellDefault,
            cellStateStyle(pressed),
          ]}
          disabled={isDisabled}
          onPress={() => onSelectDate?.(dateKey)}
        >
          {content}
        </Pressable>
      );
    }
    return (
      <View
        key={cellIndex}
        style={[styles.dayCell, styles.dayCellDefault, cellStateStyle(false)]}
      >
        {content}
      </View>
    );
  };

  const shortDateKey = (dateKey?: string) =>
    dateKey ? dateKey.slice(2) : undefined;

  return (
    <View>
      {showHeader && (
        variant === 'default' ? (
          <View style={styles.header}>
            <Pressable
              onPress={() => onChangeMonth?.(-1)}
              hitSlop={8}
              style={styles.headerButton}
            >
              <Image
                source={CHEVRON_LEFT_ICON}
                style={[styles.chevron, styles.chevronMuted]}
              />
            </Pressable>
            <Text style={styles.monthLabel}>
              {year}년 {month}월
            </Text>
            <Pressable
              onPress={() => onChangeMonth?.(1)}
              hitSlop={8}
              style={styles.headerButton}
            >
              <Image
                source={CHEVRON_RIGHT_ICON}
                style={[styles.chevron, styles.chevronMuted]}
              />
            </Pressable>
          </View>
        ) : (
          <View style={styles.headerMini}>
            <Pressable onPress={() => onChangeMonth?.(-1)} hitSlop={8}>
              <Image source={CHEVRON_LEFT_ICON} style={styles.chevron} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {year}년 {month}월
            </Text>
            <Pressable onPress={() => onChangeMonth?.(1)} hitSlop={8}>
              <Image source={CHEVRON_RIGHT_ICON} style={styles.chevron} />
            </Pressable>
          </View>
        )
      )}

      <View
        style={[
          styles.weekdayRow,
          variant === 'default' && styles.weekdayRowDefault,
          variant === 'ledger' && styles.weekdayRowLedger,
        ]}
      >
        {CALENDAR_WEEKDAY_LABELS.map(label => (
          <Text
            key={label}
            style={[
              styles.weekdayLabel,
              variant === 'ledger' && styles.weekdayLabelLedger,
              variant === 'default' && styles.weekdayLabelFlex,
            ]}
          >
            {label}
          </Text>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View
          key={weekIndex}
          style={[
            styles.weekRow,
            variant === 'ledger' && styles.weekRowLedger,
            variant === 'default' && styles.weekRowDefault,
            variant === 'default' && weekIndex > 0 && styles.weekRowDefaultSpaced,
          ]}
        >
          {week.map((cell, cellIndex) => {
            if (variant === 'ledger') {
              return renderLedgerDayCell(cellIndex, cell);
            }
            if (variant === 'default') {
              return renderDefaultDayCell(cellIndex, cell);
            }
            if (!cell) {
              return <View key={cellIndex} style={styles.dayCell} />;
            }
            const dateKey = formatDateKey(year, month, cell.date);
            const isStart = dateKey === selectedStartDate;
            const isEnd = dateKey === selectedEndDate;
            const isSelected = isStart || isEnd;
            const hasRange =
              selectedStartDate != null &&
              selectedEndDate != null &&
              selectedStartDate !== selectedEndDate;
            const isRangeStart = isStart && hasRange;
            const isRangeEnd = isEnd && hasRange;
            const isInRange =
              selectedStartDate != null &&
              selectedEndDate != null &&
              dateKey > selectedStartDate &&
              dateKey < selectedEndDate;
            const isDisabled = disabledDates?.includes(dateKey) ?? false;
            const isOutlined =
              !isSelected &&
              !isDisabled &&
              (outlinedDates?.includes(dateKey) ?? false);
            const split = amountsSplitByDate?.[cell.date];

            const renderCircle = (pressed: boolean) => (
              <View
                style={[
                  styles.dateCircle,
                  isOutlined && styles.dateCircleOutlined,
                  isSelected && styles.dateCircleSelected,
                  isRangeStart && styles.dateCircleRangeStart,
                  isRangeEnd && styles.dateCircleRangeEnd,
                  !isSelected &&
                    !isDisabled &&
                    !isOutlined &&
                    pressed &&
                    styles.dateCirclePressed,
                ]}
              >
                <Text
                  style={[
                    styles.dateText,
                    largeDates && styles.dateTextLarge,
                    cellIndex === 0 && styles.dateTextSunday,
                    isInRange && styles.dateTextInRange,
                    isOutlined && styles.dateTextOutlined,
                    isSelected && styles.dateTextSelected,
                    isDisabled && styles.dateTextDisabled,
                  ]}
                >
                  {cell.date}
                </Text>
              </View>
            );

            return (
              <View key={cellIndex} style={styles.dayCell}>
                {(isInRange || isRangeStart || isRangeEnd) && (
                  <View
                    style={[
                      styles.rangeBand,
                      isInRange && styles.rangeBandFull,
                      isRangeStart && styles.rangeBandStart,
                      isRangeEnd && styles.rangeBandEnd,
                    ]}
                  />
                )}
                {interactive ? (
                  <Pressable
                    style={styles.dayCellTouchable}
                    disabled={isDisabled}
                    onPress={() => onSelectDate?.(dateKey)}
                  >
                    {({ pressed }) => renderCircle(pressed)}
                  </Pressable>
                ) : (
                  renderCircle(false)
                )}
                {split && (split.income > 0 || split.expense > 0) && (
                  <View style={styles.amountWrap}>
                    {split.income > 0 && (
                      <Text style={styles.amountTextIncome} numberOfLines={1}>
                        +{truncateDigits(formatWon(split.income), 8)}
                      </Text>
                    )}
                    {split.expense > 0 && (
                      <Text style={styles.amountTextExpense} numberOfLines={1}>
                        -{truncateDigits(formatWon(split.expense), 8)}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}

      {showDateFields && (
        <View
          style={[
            styles.dateFieldWrapper,
            variant === 'default' && styles.dateFieldWrapperDefault,
          ]}
        >
          {variant === 'default' ? (
            <DateField
              startDate={shortDateKey(selectedStartDate)}
              endDate={shortDateKey(selectedEndDate)}
              onPress={() => {}}
              bleed={20}
            />
          ) : (
            <DateField
              startDate={selectedStartDate}
              endDate={selectedEndDate}
              onPress={() => {}}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    // 시트 제목 아래 16 과 합쳐 디자인의 18
    marginTop: 2,
    marginBottom: 19,
  },
  headerButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    width: 20,
    height: 20,
  },
  chevronMuted: {
    width: 24,
    height: 24,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  monthLabel: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
  },
  headerMini: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekdayRowDefault: {
    marginBottom: 15,
  },
  weekdayRowLedger: {
    marginBottom: 13,
  },
  weekdayLabel: {
    ...TYPOGRAPHY.subtitle3,
    width: 36,
    textAlign: 'center',
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  weekdayLabelLedger: {
    flex: 1,
  },
  weekdayLabelFlex: {
    flex: 1,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  weekRowLedger: {
    marginBottom: 0,
  },
  weekRowDefault: {
    marginBottom: 0,
  },
  weekRowDefaultSpaced: {
    marginTop: 2,
  },
  dayCell: {
    width: 36,
    alignItems: 'center',
    gap: 2,
    position: 'relative',
  },
  dayCellDefault: {
    flex: 1,
    aspectRatio: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: 'transparent',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dayCellSelected: {
    backgroundColor: FOREGROUND_SECONDARY,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  dayCellRangeStart: {
    backgroundColor: RANGE_START_FILL,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  dayCellRangeEnd: {
    backgroundColor: FOREGROUND_SECONDARY,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  dayCellInRange: {
    backgroundColor: FILL_SECONDARY_SUBTLER,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dayCellOutlined: {
    backgroundColor: 'transparent',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  dayCellPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  todayOutline: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: FOREGROUND_SECONDARY,
    borderRadius: 6,
  },
  dateTextDefault: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  dayCellLedger: {
    flex: 1,
    gap: 4,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dayCellLedgerSelected: {
    backgroundColor: FILL_SECONDARY_SUBTLER,
  },
  dayCellLedgerPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  ledgerDateWrap: {
    height: 24,
    justifyContent: 'center',
  },
  ledgerDateText: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  ledgerDateTextSelected: {
    color: FOREGROUND_PRIMARY,
  },
  ledgerAmountWrap: {
    height: 16,
    alignItems: 'center',
  },
  ledgerAmountIncome: {
    ...TYPOGRAPHY.data,
    lineHeight: 8,
    color: FOREGROUND_SECONDARY,
  },
  ledgerAmountExpense: {
    ...TYPOGRAPHY.data,
    lineHeight: 8,
    color: FOREGROUND_PRIMARY,
  },
  rangeBand: {
    position: 'absolute',
    top: 0,
    height: 32,
  },
  rangeBandFull: {
    left: 0,
    right: 0,
    backgroundColor: FILL_SECONDARY_SUBTLE,
  },
  rangeBandStart: {
    left: '50%',
    right: 0,
    backgroundColor: FILL_SECONDARY_SUBTLE,
    borderTopLeftRadius: 9,
    borderBottomLeftRadius: 9,
  },
  rangeBandEnd: {
    left: 0,
    right: '50%',
    backgroundColor: FILL_SECONDARY_SUBTLE,
    borderTopRightRadius: 9,
    borderBottomRightRadius: 9,
  },
  dayCellTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  dateCircle: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCirclePressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  dateCircleSelected: {
    backgroundColor: FOREGROUND_SECONDARY,
    borderRadius: 9,
  },
  dateCircleRangeStart: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    opacity: 0.6,
  },
  dateCircleRangeEnd: {
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  dateCircleOutlined: {
    borderWidth: 1.5,
    borderColor: FOREGROUND_SECONDARY,
  },
  dateText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_PRIMARY,
  },
  dateTextLarge: {
    ...TYPOGRAPHY.subtitle1,
  },
  dateTextSunday: {
    color: FEEDBACK_NEGATIVE_BOLD,
  },
  dateTextInRange: {
    color: FOREGROUND_SECONDARY,
  },
  dateTextOutlined: {
    color: FOREGROUND_SECONDARY,
    fontWeight: 'bold',
  },
  dateTextSelected: {
    color: FOREGROUND_INVERSE,
    fontWeight: 'bold',
  },
  dateTextDisabled: {
    color: FOREGROUND_DISABLED,
  },
  amountWrap: {
    alignItems: 'center',
  },
  amountTextIncome: {
    ...TYPOGRAPHY.data,
    color: FOREGROUND_SECONDARY,
  },
  amountTextExpense: {
    ...TYPOGRAPHY.data,
    color: FOREGROUND_PRIMARY,
  },
  dateFieldWrapper: {
    marginTop: 16,
  },
  dateFieldWrapperDefault: {
    marginTop: 0,
  },
});

export default Calendar;

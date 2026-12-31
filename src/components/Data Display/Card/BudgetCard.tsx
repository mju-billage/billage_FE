import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import ProgressBar from '../../Feedback/Progress Bar/ProgressBar';
import Divider from '../Divider/Divider';
import CardBase from './CardBase';
import { formatExpense, formatWon } from '../../../utils/currency';
import { FOREGROUND_NEUTRAL_SUBTLE, FOREGROUND_PRIMARY } from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type BudgetCardProps = (
  | { state: 'empty'; emptyMessage?: string }
  | {
      state?: 'default';
      remainingBudget: number;
      expense: number;
      budget: number;
    }
) & {
  style?: StyleProp<ViewStyle>;
};

function BudgetCard(props: BudgetCardProps) {
  if (props.state === 'empty') {
    return (
      <CardBase style={[styles.emptyCard, props.style]}>
        <Text style={styles.emptyMessage}>
          {props.emptyMessage ??
            '예산을 설정하고\n장부를 체계적으로 관리해보세요!'}
        </Text>
      </CardBase>
    );
  }

  const { remainingBudget, expense, budget } = props;
  const ratio = budget > 0 ? Math.min(expense / budget, 1) : 0;

  return (
    <CardBase style={props.style}>
      <Text style={styles.remainingTitle}>
        <Text style={styles.remainingLabel}>남은 예산 </Text>
        {formatWon(remainingBudget)}원
      </Text>
      <View style={styles.statRow}>
        <View style={styles.statColumn}>
          <Text style={styles.statLabel}>지출</Text>
          <Text style={styles.statValue}>{formatExpense(expense)}</Text>
        </View>
        <View style={styles.statDividerWrapper}>
          <Divider orientation="vertical" />
        </View>
        <View style={styles.statColumn}>
          <Text style={styles.statLabel}>예산</Text>
          <Text style={styles.statValue}>{formatWon(budget)}원</Text>
        </View>
      </View>
      <ProgressBar progress={ratio} showLabel style="round" />
    </CardBase>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    minHeight: 140,
    justifyContent: 'center',
  },
  emptyMessage: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
    textAlign: 'center',
  },
  remainingTitle: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
  },
  remainingLabel: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  // 카드 높이가 디자인의 140 이 되는 간격
  statRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: 8,
    marginBottom: 8,
  },
  statColumn: {
    flex: 1,
    gap: 2,
  },
  statDividerWrapper: {
    marginHorizontal: 16,
  },
  statLabel: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  statValue: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
  },
});

export default BudgetCard;

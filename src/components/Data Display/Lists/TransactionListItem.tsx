import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Badge from '../Badge/Badge';
import { CALENDAR_APPROVAL_BADGE_LABEL } from '../../../constants/calendarScreenText';
import { formatExpense, formatWon } from '../../../utils/currency';
import { truncateWithEllipsis } from '../../../utils/truncateWithEllipsis';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_SECONDARY,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const RECEIPT_ICON = require('../../../assets/icons/content/Bill.png');

type TransactionListItemProps = {
  label?: string; 
  itemName: string;
  amount: number;
  hasReceipt?: boolean;
  isPendingApproval?: boolean;
  onPress?: () => void;
};

function TransactionListItem({
  label,
  itemName,
  amount,
  hasReceipt = false,
  isPendingApproval = false,
  onPress,
}: TransactionListItemProps) {
  const [hovered, setHovered] = useState(false);
  const isIncome = amount > 0;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        isPendingApproval && styles.containerPending,
        (pressed || hovered) && styles.containerActive,
      ]}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
    >
      <View style={styles.topRow}>
        {label ? <Text style={styles.groupName}>{label}</Text> : null}
        <View style={styles.statusSlot}>
          {isPendingApproval ? (
            <Badge label={CALENDAR_APPROVAL_BADGE_LABEL} status="warning" />
          ) : hasReceipt ? (
            <Image source={RECEIPT_ICON} style={styles.statusIcon} />
          ) : null}
        </View>
      </View>
      <View style={styles.bottomRow}>
        <Text style={styles.itemName} accessibilityLabel={itemName}>
          {truncateWithEllipsis(itemName)}
        </Text>
        <Text style={[styles.amount, isIncome && styles.amountIncome]}>
          {amount < 0 ? formatExpense(-amount) : `${formatWon(Math.abs(amount))}원`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: -20,
  },
  // 승인요청 배지가 있는 줄은 디자인에서 68 높이(위아래 10, 간격 4)
  containerPending: {
    gap: 4,
    paddingVertical: 10,
  },
  containerActive: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 16,
  },
  groupName: {
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  statusSlot: {
    marginLeft: 'auto',
  },
  statusIcon: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  itemName: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
    flex: 1,
  },
  amount: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
  },
  amountIncome: {
    color: FOREGROUND_SECONDARY,
  },
});

export default TransactionListItem;

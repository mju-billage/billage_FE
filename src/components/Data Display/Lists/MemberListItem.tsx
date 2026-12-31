import { Pressable, StyleSheet, Text, View } from 'react-native';
import CheckBox from '../../Input/Control/CheckBox';
import { formatWon } from '../../../utils/currency';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_DISABLED,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type MemberListItemProps = {
  name: string;
  amount?: number;
  showAmount?: boolean;
  showCheckbox?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
};

function MemberListItem({
  name,
  amount,
  showAmount = true,
  showCheckbox = true,
  selected = false,
  disabled = false,
  onPress,
}: MemberListItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        pressed && !disabled && styles.rowPressed,
        disabled && styles.rowDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <View style={styles.leftGroup}>
        {showCheckbox && (
          <View style={styles.checkBoxSlot}>
            <CheckBox
              checked={selected}
              onToggle={onPress ?? (() => {})}
              disabled={disabled}
            />
          </View>
        )}
        <Text style={[styles.name, disabled && styles.nameDisabled]}>
          {name}
        </Text>
      </View>
      {showAmount && amount != null && (
        <Text style={styles.amount}>{formatWon(amount)}원</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    borderRadius: 8,
  },
  rowPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  rowDisabled: {
    opacity: 0.5,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkBoxSlot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
  nameDisabled: {
    color: FOREGROUND_DISABLED,
  },
  amount: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
});

export default MemberListItem;

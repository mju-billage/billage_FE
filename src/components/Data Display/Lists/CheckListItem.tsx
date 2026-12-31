import { Image, Pressable, StyleSheet, Text } from 'react-native';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_DISABLED,
  FOREGROUND_SECONDARY,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const CHECK_ICON = require('../../../assets/icons/action/Check.png');

type CheckListItemProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
};

function CheckListItem({
  label,
  selected = false,
  disabled = false,
  onPress,
}: CheckListItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.item,
        pressed && !disabled && styles.itemPressed,
        disabled && styles.itemDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.label, disabled && styles.labelDisabled]}>
        {label}
      </Text>
      {selected && <Image source={CHECK_ICON} style={styles.checkmark} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  itemPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  itemDisabled: {
    opacity: 0.5,
  },
  label: {
    ...TYPOGRAPHY.body1,
    color: FOREGROUND_PRIMARY,
  },
  labelDisabled: {
    color: FOREGROUND_DISABLED,
  },
  checkmark: {
    width: 24,
    height: 24,
    tintColor: FOREGROUND_SECONDARY,
  },
});

export default CheckListItem;

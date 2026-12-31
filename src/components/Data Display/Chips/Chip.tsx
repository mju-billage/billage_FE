import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const CLOSE_ICON = require('../../../assets/icons/action/Close.png');

type ChipProps = {
  label: string;
  removable?: boolean;
  onRemove?: () => void;
  /** 'badge'면 Other/Badge 모양(34x20, 흐린 글자)으로 그린다(옵트인). */
  variant?: 'default' | 'badge';
};

function Chip({ label, removable = true, onRemove, variant = 'default' }: ChipProps) {
  const isBadge = variant === 'badge';
  return (
    <View style={[styles.chip, isBadge && styles.badge]}>
      <Text style={[styles.label, isBadge && styles.badgeLabel]}>{label}</Text>
      {removable && (
        <Pressable onPress={onRemove} hitSlop={8}>
          <Image source={CLOSE_ICON} style={styles.icon} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderRadius: 4,
    paddingHorizontal: 8,
    height: 22,
  },
  badge: {
    justifyContent: 'center',
    minWidth: 34,
    height: 20,
    paddingVertical: 2,
  },
  label: {
    ...TYPOGRAPHY.chips,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  badgeLabel: {
    ...TYPOGRAPHY.badge,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  icon: {
    width: 12,
    height: 12,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
});

export default Chip;

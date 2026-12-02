import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import {
  BORDER_NEUTRAL_NORMAL,
  FILL_NEUTRAL_SUBTLE,
} from '../../../constants/colors';

type CardVariant = 'filled' | 'dashed';

type CardBaseProps = {
  variant?: CardVariant;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

function CardBase({ variant = 'filled', onPress, style, children }: CardBaseProps) {
  const cardStyle = [styles.base, styles[variant], style];

  if (onPress) {
    return (
      <Pressable style={cardStyle} onPress={onPress}>
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 8,
    padding: 16,
  },
  filled: {
    backgroundColor: FILL_NEUTRAL_SUBTLE,
  },
  dashed: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: BORDER_NEUTRAL_NORMAL,
  },
});

export default CardBase;

import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import {
  FILL_SECONDARY_SUBTLER,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';

type GraphicIconProps = {
  icon: ImageSourcePropType;
  variant?: 'primary' | 'secondary';
  size?: 24 | 32;
};

function GraphicIcon({ icon, variant = 'primary', size = 24 }: GraphicIconProps) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <Image
        source={icon}
        style={[styles.icon, variant === 'secondary' ? styles.secondary : styles.primary]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: 8,
    backgroundColor: FILL_SECONDARY_SUBTLER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 16,
    height: 16,
  },
  primary: {
    tintColor: FOREGROUND_PRIMARY,
  },
  secondary: {
    tintColor: FOREGROUND_SECONDARY,
  },
});

export default GraphicIcon;

import { Image, StyleSheet, Text, View } from 'react-native';
import { useAuthenticatedImage } from '../../../hooks/useAuthenticatedImage';
import {
  BORDER_NEUTRAL_NORMAL,
  BORDER_SECONDARY_SUBTLE,
  FILL_NEUTRAL_NORMAL,
  FILL_SECONDARY_SUBTLER,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';

const MEMBER_ICON = require('../../../assets/icons/user/Member.png');

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
type AvatarStyleVariant = 'default' | 'neutral';

type AvatarProps =
  | { type: 'icon'; size?: AvatarSize; style?: AvatarStyleVariant; iconSize?: number }
  | {
      type: 'initial';
      initial: string;
      size?: AvatarSize;
      style?: AvatarStyleVariant;
    }
  | {
      type: 'image';
      imageUri: string;
      size?: AvatarSize;
      style?: AvatarStyleVariant;
    };

const SIZE_BY_KEY: Record<AvatarSize, number> = { sm: 24, md: 32, lg: 48, xl: 88 };
export const RADIUS_BY_KEY: Record<AvatarSize, number> = { sm: 8, md: 12, lg: 16, xl: 32 };
const ICON_SIZE_BY_KEY: Record<AvatarSize, number> = { sm: 16, md: 24, lg: 32, xl: 64 };

function Avatar(props: AvatarProps) {
  const size = props.size ?? 'md';
  const variant = props.style ?? 'default';
  const dimension = SIZE_BY_KEY[size];
  const iconSize =
    props.type === 'icon' && props.iconSize ? props.iconSize : ICON_SIZE_BY_KEY[size];
  const { uri: resolvedImageUri, status: imageStatus } = useAuthenticatedImage(
    props.type === 'image' ? props.imageUri : undefined,
  );
  const showFallbackIcon = props.type === 'icon' || (props.type === 'image' && imageStatus === 'error');

  return (
    <View
      style={[
        styles.circle,
        { width: dimension, height: dimension, borderRadius: RADIUS_BY_KEY[size] },
        variant === 'neutral' ? styles.neutral : styles.default,
        size === 'xl' && styles.borderless,
      ]}
    >
      {showFallbackIcon && (
        <Image
          source={MEMBER_ICON}
          style={[
            variant === 'neutral' ? styles.iconNeutral : styles.icon,
            { width: iconSize, height: iconSize },
          ]}
        />
      )}
      {props.type === 'initial' && (
        <Text style={[styles.initial, { fontSize: dimension * 0.4 }]}>
          {props.initial}
        </Text>
      )}
      {props.type === 'image' && imageStatus !== 'error' && resolvedImageUri && (
        <Image source={{ uri: resolvedImageUri }} style={styles.image} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  default: {
    backgroundColor: FILL_SECONDARY_SUBTLER,
    borderWidth: 1,
    borderColor: BORDER_SECONDARY_SUBTLE,
  },
  neutral: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderWidth: 1,
    borderColor: BORDER_NEUTRAL_NORMAL,
  },
  borderless: {
    borderWidth: 0,
  },
  icon: {
    tintColor: FOREGROUND_SECONDARY,
  },
  iconNeutral: {
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  initial: {
    fontWeight: 'bold',
    color: FOREGROUND_SECONDARY,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

export default Avatar;

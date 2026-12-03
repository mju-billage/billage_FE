import { Image, StyleSheet, Text, View } from 'react-native';
import { useAuthenticatedImage } from '../../../hooks/useAuthenticatedImage';
import {
  BORDER_SECONDARY_SUBTLE,
  FILL_NEUTRAL_NORMAL,
  FILL_SECONDARY_SUBTLE,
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

const SIZE_BY_KEY: Record<AvatarSize, number> = { sm: 24, md: 36, lg: 48, xl: 88 };

export function getSquircleRadius(dimension: number): number {
  return dimension * (7 / 24);
}

function Avatar(props: AvatarProps) {
  const size = props.size ?? 'md';
  const variant = props.style ?? 'default';
  const dimension = SIZE_BY_KEY[size];
  const cornerRadius = getSquircleRadius(dimension);
  const { uri: resolvedImageUri, status: imageStatus } = useAuthenticatedImage(
    props.type === 'image' ? props.imageUri : undefined,
  );
  const showFallbackIcon = props.type === 'icon' || (props.type === 'image' && imageStatus === 'error');

  return (
    <View
      style={[
        styles.circle,
        { width: dimension, height: dimension, borderRadius: cornerRadius },
        variant === 'neutral' ? styles.neutral : styles.default,
      ]}
    >
      {showFallbackIcon && (
        <Image
          source={MEMBER_ICON}
          style={[
            variant === 'neutral' ? styles.iconNeutral : styles.icon,
            {
              width: props.type === 'icon' && props.iconSize ? props.iconSize : dimension * 0.5,
              height: props.type === 'icon' && props.iconSize ? props.iconSize : dimension * 0.5,
            },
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
    backgroundColor: FILL_SECONDARY_SUBTLE,
    borderWidth: 1,
    borderColor: BORDER_SECONDARY_SUBTLE,
  },
  neutral: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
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

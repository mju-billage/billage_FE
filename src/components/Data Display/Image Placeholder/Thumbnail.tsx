import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { useAuthenticatedImage } from '../../../hooks/useAuthenticatedImage';
import {
  BORDER_NEUTRAL_NORMAL,
  BORDER_NEUTRAL_SUBTLE,
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_INVERSE,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  OVERLAY_SCRIM,
} from '../../../constants/colors';

const CLOSE_ICON = require('../../../assets/icons/action/Close.png');
const IMAGE_ICON = require('../../../assets/icons/content/Image.png');

type ThumbnailProps = {
  /** 로컬 미리보기(촬영 직후 등). 이미 바로 그릴 수 있는 uri — fetch 안 함. */
  imageUri?: string;
  /** 인증이 필요한 서버 이미지 url. 내부에서 useAuthenticatedImage 로 받아 그린다. */
  imageUrl?: string;
  size?: number;
  onRemove?: () => void;
  uploading?: boolean;
};

function Thumbnail({
  imageUri,
  imageUrl,
  size = 56,
  onRemove,
  uploading = false,
}: ThumbnailProps) {
  const { uri: resolvedUri } = useAuthenticatedImage(imageUri ? undefined : imageUrl);
  const finalUri = imageUri || resolvedUri;
  /** `uri`는 받았지만 `<Image>`가 실제로 못 그린 경우(예: data URI 디코딩 실패) — 원인과 무관하게 빈 placeholder로 눈에 보이게 한다(FT-08·FT-13). */
  const [renderFailed, setRenderFailed] = useState(false);

  // finalUri 가 바뀌면(다른 사진으로 재사용되는 등) 이전 실패 기록을 지운다.
  const [lastUri, setLastUri] = useState(finalUri);
  if (finalUri !== lastUri) {
    setLastUri(finalUri);
    if (renderFailed) {
      setRenderFailed(false);
    }
  }

  const showImage = Boolean(finalUri) && !renderFailed;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {showImage ? (
        <Image
          source={{ uri: finalUri }}
          style={styles.image}
          onError={() => setRenderFailed(true)}
        />
      ) : (
        <View style={styles.emptyBackground}>
          <Image
            source={IMAGE_ICON}
            style={[styles.emptyIcon, { width: size * 0.4, height: size * 0.4 }]}
          />
        </View>
      )}
      {uploading && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator color={FOREGROUND_INVERSE} />
        </View>
      )}
      {onRemove && !uploading && (
        <Pressable style={styles.removeButton} onPress={onRemove} hitSlop={8}>
          <Image source={CLOSE_ICON} style={styles.removeIcon} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'visible',
  },
  emptyBackground: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_NEUTRAL_NORMAL,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  image: {
    flex: 1,
    borderRadius: 12,
  },
  removeButton: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
    borderWidth: 1,
    borderColor: BORDER_NEUTRAL_SUBTLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    backgroundColor: OVERLAY_SCRIM,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Thumbnail;

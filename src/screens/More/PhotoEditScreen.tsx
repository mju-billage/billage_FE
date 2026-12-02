import { useRef, useState } from 'react';
import { Image as RNImage, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import Svg, { Circle, Defs, Mask, Rect } from 'react-native-svg';
import AppBar from '../../components/Navigation/App bar/AppBar';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { PHOTO_EDIT_TITLE } from '../../constants/settingsScreenText';
import { OVERLAY_SCRIM } from '../../constants/colors';
import type { PickedImage } from '../../utils/imagePicker';

const CHECK_ICON = require('../../assets/icons/action/Check.png');

const CROP_SIZE = 280;
const MIN_SCALE = 1;
const MAX_SCALE = 4;

type PhotoEditScreenProps = {
  imageUri: string;
  onCancel: () => void;
  onConfirm: (image: PickedImage) => void;
};

function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

function PhotoEditScreen({ imageUri, onCancel, onConfirm }: PhotoEditScreenProps) {
  const [displaySize, setDisplaySize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const viewShotRef = useRef<ViewShotRef>(null);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  if (!displaySize) {
    RNImage.getSize(
      imageUri,
      (naturalWidth, naturalHeight) => {
        const coverScale = Math.max(CROP_SIZE / naturalWidth, CROP_SIZE / naturalHeight);
        setDisplaySize({
          width: naturalWidth * coverScale,
          height: naturalHeight * coverScale,
        });
      },
      () => setDisplaySize({ width: CROP_SIZE, height: CROP_SIZE }),
    );
  }

  const width = displaySize?.width ?? CROP_SIZE;
  const height = displaySize?.height ?? CROP_SIZE;

  const panGesture = Gesture.Pan().onUpdate(event => {
    const maxX = Math.max(0, (width * scale.value - CROP_SIZE) / 2);
    const maxY = Math.max(0, (height * scale.value - CROP_SIZE) / 2);
    translateX.value = clamp(savedTranslateX.value + event.translationX, -maxX, maxX);
    translateY.value = clamp(savedTranslateY.value + event.translationY, -maxY, maxY);
  }).onEnd(() => {
    savedTranslateX.value = translateX.value;
    savedTranslateY.value = translateY.value;
  });

  const pinchGesture = Gesture.Pinch()
    .onUpdate(event => {
      scale.value = clamp(savedScale.value * event.scale, MIN_SCALE, MAX_SCALE);
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const composedGesture = Gesture.Simultaneous(panGesture, pinchGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleConfirm = async () => {
    const captured = await viewShotRef.current?.capture?.();
    if (!captured) {
      return;
    }
    onConfirm({
      uri: captured.startsWith('file://') ? captured : `file://${captured}`,
      fileName: `profile_${Date.now()}.png`,
      type: 'image/png',
    });
  };

  return (
    <ScreenContainer background="primary">
      <AppBar
        type="sub"
        title={PHOTO_EDIT_TITLE}
        onBackPress={onCancel}
        rightIcons={[{ icon: CHECK_ICON, onPress: handleConfirm, accessibilityLabel: 'confirm' }]}
      />
      <View style={styles.previewArea}>
        <ViewShot
          ref={viewShotRef}
          options={{ format: 'png', quality: 1 }}
          style={styles.cropCircle}
        >
          <GestureDetector gesture={composedGesture}>
            <Animated.Image
              source={{ uri: imageUri }}
              style={[{ width, height }, animatedStyle]}
            />
          </GestureDetector>
        </ViewShot>
        <Svg
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          pointerEvents="none"
        >
          <Defs>
            <Mask id="crop-mask">
              <Rect x="0" y="0" width="100%" height="100%" fill="white" />
              <Circle cx="50%" cy="50%" r={CROP_SIZE / 2} fill="black" />
            </Mask>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={OVERLAY_SCRIM}
            mask="url(#crop-mask)"
          />
        </Svg>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  previewArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cropCircle: {
    width: CROP_SIZE,
    height: CROP_SIZE,
    borderRadius: CROP_SIZE / 2,
    overflow: 'hidden',
  },
});

export default PhotoEditScreen;

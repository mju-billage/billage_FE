import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as fileService from '../../services/fileService';
import * as ocrService from '../../services/ocrService';
import { ApiError } from '../../services/apiClient';
import type { PickedImage } from '../../utils/imagePicker';
import { isNetworkError, toUserErrorMessage } from '../../constants/apiErrorMessages';
import { SNACKBAR_IMAGE_UPLOAD_FAILED } from '../../constants/commonText';
import {
  SNACKBAR_SCAN_ERROR_ATTACHED,
  SNACKBAR_SCAN_NETWORK_ERROR_ATTACHED,
} from '../../constants/transactionScreenText';
import { BASIC_0, FOREGROUND_SECONDARY, GREY_800 } from '../../constants/colors';

const CHEVRON_LEFT_ICON = require('../../assets/icons/nav/Chevron Left.png');
const CLOSE_ICON = require('../../assets/icons/action/Close.png');

const SWEEP_BAND_HEIGHT = 120;
/** 진짜 그라데이션 라이브러리 없이, 불투명도 다른 띠를 겹쳐 그라데이션처럼 보이게 한다. */
const SWEEP_BAND_OPACITIES = [0.04, 0.12, 0.28, 0.5, 0.28, 0.12, 0.04];

/**
 * 스캔 결과. 인식에 성공하면 `result`가 오고, 실패해도 **업로드된 `fileId`는 남는다** —
 * 사용자가 "인식은 안 됐지만 증빙으로는 첨부"할 수 있어야 해서 실패 쪽에도 실어 보낸다.
 */
export type ScanOutcome =
  | {
      kind: 'ok';
      result: ocrService.OcrResult;
      fileId: number;
      previewUri: string;
      sourceUrl: string;
    }
  | {
      kind: 'notRecognized';
      fileId: number;
      previewUri: string;
      sourceUrl: string;
      message?: string;
    }
  | { kind: 'rateLimited'; fileId: number }
  | { kind: 'failed'; message: string };

type ReceiptScanningViewProps = {
  image: PickedImage;
  onComplete: (outcome: ScanOutcome) => void;
  onCancel: () => void;
};

/**
 * 촬영한 영수증을 올리고 인식하는 동안 보여주는 화면.
 *
 * 업로드(`POST /files`)와 인식(`POST /files/{fileId}/ocr`)이 서버에서 나뉘어 있어
 * 여기서도 두 번 부른다. 나뉜 덕에 인식이 실패해도 파일이 남아 증빙으로 쓸 수 있다.
 *
 * 예전엔 `utils/mockOcr.ts`가 1.5초 뒤 무작위 결과를 돌려줬다(서버 미구현 시절의 임시
 * 장치). 서버가 2026-09-21에 배포되면서 실제 호출로 바꿨고, 이제 애니메이션은 고정
 * 시간이 아니라 **실제 응답이 올 때까지** 돈다.
 */
function ReceiptScanningView({ image, onComplete, onCancel }: ReceiptScanningViewProps) {
  const sweep = useRef(new Animated.Value(0)).current;
  /** 언마운트 뒤 늦게 도착한 응답으로 화면을 전환하지 않기 위한 표식. */
  const alive = useRef(true);
  const [containerHeight, setContainerHeight] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(sweep, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();

    scanReceipt(image).then(outcome => {
      if (alive.current) {
        onComplete(outcome);
      }
    });

    return () => {
      alive.current = false;
      animation.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sweepRange = Math.max(containerHeight - SWEEP_BAND_HEIGHT, 0);
  const translateY = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: [0, sweepRange],
  });

  return (
    <View
      style={styles.container}
      onLayout={event => setContainerHeight(event.nativeEvent.layout.height)}
    >
      <Image source={{ uri: image.uri }} style={styles.previewImage} resizeMode="cover" />
      {containerHeight > 0 && (
        <Animated.View style={[styles.sweepBand, { transform: [{ translateY }] }]}>
          {SWEEP_BAND_OPACITIES.map((opacity, index) => (
            <View key={index} style={[styles.sweepBandSlice, { opacity }]} />
          ))}
        </Animated.View>
      )}
      <View style={[styles.headerRow, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Image source={CHEVRON_LEFT_ICON} style={styles.headerIcon} />
        </Pressable>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Image source={CLOSE_ICON} style={styles.headerIcon} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * 업로드 → 인식. 인식 단계의 실패는 코드로 갈라 돌려준다.
 *
 * `OCR_RESULT_EMPTY`는 오류가 아니라 "못 읽었다"는 정상 분기이고(스캔 실패 화면),
 * `INVALID_OCR_FILE`도 다시 찍으면 되는 일이라 같은 화면으로 보낸다.
 * `OCR_RATE_LIMITED`만 따로 가른다 — **자동 재시도를 유도하면 안 되기 때문이다**
 * (서버가 외부 OCR을 건당 과금으로 부른다).
 */
async function scanReceipt(image: PickedImage): Promise<ScanOutcome> {
  let fileId: number;
  let sourceUrl: string;
  try {
    const uploaded = await fileService.uploadFile(
      image.uri,
      image.fileName,
      image.type,
      'RECEIPT',
    );
    fileId = Number(uploaded.id);
    sourceUrl = uploaded.url;
  } catch (error) {
    // 올리지도 못했으면 남은 파일이 없다 — 증빙으로 붙일 것도 없다.
    return {
      kind: 'failed',
      message: toUserErrorMessage(error, SNACKBAR_IMAGE_UPLOAD_FAILED),
    };
  }

  try {
    const result = await ocrService.recognizeReceipt(String(fileId));
    return { kind: 'ok', result, fileId, previewUri: image.uri, sourceUrl };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === ocrService.OCR_RATE_LIMITED) {
        return { kind: 'rateLimited', fileId };
      }
      if (
        error.code === ocrService.OCR_RESULT_EMPTY ||
        error.code === ocrService.INVALID_OCR_FILE
      ) {
        return { kind: 'notRecognized', fileId, previewUri: image.uri, sourceUrl };
      }
    }
    // 장애(OCR_PROCESSING_FAILED)나 네트워크 문제. 파일은 올라갔으니 증빙으로는 쓸 수 있다.
    return {
      kind: 'notRecognized',
      fileId,
      previewUri: image.uri,
      sourceUrl,
      message: isNetworkError(error)
        ? SNACKBAR_SCAN_NETWORK_ERROR_ATTACHED
        : SNACKBAR_SCAN_ERROR_ATTACHED,
    };
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: GREY_800,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  sweepBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: SWEEP_BAND_HEIGHT,
  },
  sweepBandSlice: {
    flex: 1,
    width: '100%',
    backgroundColor: FOREGROUND_SECONDARY,
  },
  headerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerIcon: {
    width: 24,
    height: 24,
    tintColor: BASIC_0,
  },
});

export default ReceiptScanningView;

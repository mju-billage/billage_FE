/**
 * 증빙 사진 첨부 흐름(촬영/갤러리/스캔) 공통 훅.
 * TransactionRegisterScreen 에 있던 것을 그대로 옮긴 것 — 동작은 한 글자도 다르지 않다.
 * 화면마다 다른 부분(스캔 인식값을 어떻게 반영할지)만 `onScanRecognized` 콜백으로 받는다.
 *
 * 파일 확장자가 .tsx인 이유: stageView/sheetsAndDialogs 가 JSX를 반환해야 해서다
 * (.ts 파일은 JSX 파싱이 안 된다).
 */
import { useCallback, useRef, useState } from 'react';
import { Linking } from 'react-native';
import Dialog from '../components/Feedback/Dialogs/Dialog';
import TransactionAttachMenuSheet from '../screens/Transactions/TransactionAttachMenuSheet';
import type { AttachMenuKey } from '../screens/Transactions/TransactionAttachMenuSheet';
import ReceiptScanningView, { type ScanOutcome } from '../screens/Transactions/ReceiptScanningView';
import ReceiptScanFailedView from '../screens/Transactions/ReceiptScanFailedView';
import ReceiptGalleryPickerScreen from '../screens/Transactions/ReceiptGalleryPickerScreen';
import { captureWithFeedback, type PickedImage } from '../utils/imagePicker';
import * as fileService from '../services/fileService';
import type { OcrItem } from '../services/ocrService';
import { toUserErrorMessage } from '../constants/apiErrorMessages';
import {
  RECEIPT_DELETE_CANCEL_LABEL,
  RECEIPT_DELETE_CONFIRM_DESCRIPTION,
  RECEIPT_DELETE_CONFIRM_LABEL,
  RECEIPT_DELETE_CONFIRM_TITLE,
  SCAN_RESCAN_CANCEL_LABEL,
  SCAN_RESCAN_CONFIRM_DESCRIPTION,
  SCAN_RESCAN_CONFIRM_LABEL,
  SCAN_RESCAN_CONFIRM_TITLE,
  SNACKBAR_RECEIPT_DUPLICATE,
  SNACKBAR_RECEIPT_MAX_LIMIT,
  SNACKBAR_SCAN_NOT_RECOGNIZED,
  SNACKBAR_SCAN_RATE_LIMITED,
  TRANSACTION_REGISTER_RECEIPT_MAX,
} from '../constants/transactionScreenText';
import {
  CAMERA_PERMISSION_DIALOG_DESCRIPTION,
  CAMERA_PERMISSION_DIALOG_TITLE,
  GALLERY_PERMISSION_DIALOG_DESCRIPTION,
  GALLERY_PERMISSION_DIALOG_TITLE,
  PERMISSION_DIALOG_CANCEL_LABEL,
  PERMISSION_SETTINGS_BUTTON_LABEL,
  SNACKBAR_IMAGE_TOO_LARGE,
  SNACKBAR_IMAGE_UPLOAD_FAILED,
} from '../constants/commonText';

export type ReceiptItem = {
  key: string;
  /** 로컬 미리보기(촬영·갤러리·스캔 직후). 서버에서 불러온 증빙은 비워두고 sourceUrl 을 쓴다. */
  previewUri: string;
  fileId?: number;
  uploading: boolean;
  fromScan?: boolean;
  /**
   * 업로드된 파일의 원본 서버 url(인증 전). 서버에서 불러온 증빙, 촬영·갤러리·스캔으로
   * 이번 세션에 올린 모든 경우에 채워진다(QA-041).
   */
  sourceUrl?: string;
  /** 갤러리에서 고른 사진의 중복 판단 키(FT-35) — `imagePicker.ts`의 `PickedImage.sourceKey` 그대로. 카메라/서버에서 불러온 증빙은 없다. */
  sourceKey?: string;
};

/**
 * 스캔 결과 중 폼에 반영할 값. 서버는 `totalAmount` 만 항상 채우고 상호·결제일은
 * 못 읽으면 `null` 로 내리므로, 읽힌 것만 덮어쓰려고 따로 담는다.
 */
export type ScanApplyValues = {
  amount: number;
  date: string | null;
  merchantName: string | null;
  items: OcrItem[];
};

type AttachStage =
  | { kind: 'form' }
  | { kind: 'scanning'; image: PickedImage }
  | { kind: 'scanFailed' }
  | { kind: 'gallery' };

type AttachDialog = 'none' | 'scanRescan' | 'cameraPermission' | 'galleryPermission' | 'removeConfirm';

type UseReceiptAttachmentsOptions = {
  showSnackbar: (message: string) => void;
  /**
   * 스캔 인식에 성공했을 때 호출된다. `attached.attached` 가 false 면 증빙 자리가
   * 꽉 차 사진은 못 붙었지만 인식값은 여전히 쓸모 있다는 뜻이다(원본 동작 그대로:
   * 이 경우엔 충돌 검사 없이 바로 반영해야 한다). `meta.key` 는 붙은 증빙의 key.
   */
  onScanRecognized?: (values: ScanApplyValues, meta: { attached: boolean; key?: string }) => void;
  maxCount?: number;
  /**
   * 증빙 삭제 모달에서 "삭제하기"를 눌러 실제로 목록에서 빠진 직후 호출된다(QA-044).
   * `remainingFileIds` 는 지운 뒤 남는 항목의 fileId 전체(업로드 안 끝난 항목 제외) —
   * 화면이 서버에 반영해야 할 때(PATCH 등) 여기서 처리한다. 등록 화면처럼 제출
   * 시점에만 반영하면 되는 곳은 안 넘겨도 된다.
   */
  onConfirmRemove?: (remainingFileIds: number[], removedKey: string) => void;
};

export function useReceiptAttachments({
  showSnackbar,
  onScanRecognized,
  maxCount = TRANSACTION_REGISTER_RECEIPT_MAX,
  onConfirmRemove,
}: UseReceiptAttachmentsOptions) {
  const [items, setItems] = useState<ReceiptItem[]>([]);
  /**
   * 증빙 목록의 최신 값. 스캔은 업로드와 인식으로 수 초가 걸리는데, 그 결과를 받는 콜백은
   * `ReceiptScanningView` 가 `useEffect(..., [])` 로 처음 받은 것을 계속 들고 있다 —
   * 그 콜백이 보는 `items` 는 스캔을 시작하던 순간의 값이라, 그걸로 상한을 재면
   * 그 사이 늘어난 장수를 못 보고 11번째를 붙일 수 있다. 상한 판정은 이 ref 로 한다.
   */
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const [stage, setStage] = useState<AttachStage>({ kind: 'form' });
  const [attachMenuVisible, setAttachMenuVisible] = useState(false);
  const [dialog, setDialog] = useState<AttachDialog>('none');
  const [pendingRemoveKey, setPendingRemoveKey] = useState<string | null>(null);

  const hasScanReceipt = items.some(item => item.fromScan);
  const isUploading = items.some(item => item.uploading);
  const isFullScreen = stage.kind !== 'form';
  const returnToForm = useCallback(() => setStage({ kind: 'form' }), []);

  const removeItem = (key: string) => {
    setItems(current => current.filter(item => item.key !== key));
  };

  /**
   * X 버튼이 호출하는 진입점. 스캔(OCR)으로 붙은 증빙(QA-044)과 서버에서 불러온 저장된
   * 증빙은 확인 모달을 띄우고, 이번에 촬영·갤러리로 붙인 증빙은 바로 지운다.
   */
  const requestRemove = (key: string) => {
    const item = itemsRef.current.find(current => current.key === key);
    // previewUri 가 비어 있으면 서버에서 불러온 증빙이다.
    if (item?.fromScan || item?.previewUri === '') {
      setPendingRemoveKey(key);
      setDialog('removeConfirm');
      return;
    }
    const remainingFileIds = itemsRef.current
      .filter(current => current.key !== key)
      .filter((current): current is ReceiptItem & { fileId: number } => current.fileId !== undefined)
      .map(current => current.fileId);
    removeItem(key);
    onConfirmRemove?.(remainingFileIds, key);
  };

  const confirmRemove = () => {
    if (pendingRemoveKey) {
      const remainingFileIds = itemsRef.current
        .filter(item => item.key !== pendingRemoveKey)
        .filter((item): item is ReceiptItem & { fileId: number } => item.fileId !== undefined)
        .map(item => item.fileId);
      removeItem(pendingRemoveKey);
      onConfirmRemove?.(remainingFileIds, pendingRemoveKey);
    }
    setPendingRemoveKey(null);
    setDialog('none');
  };

  const cancelRemove = () => {
    setPendingRemoveKey(null);
    setDialog('none');
  };

  const uploadReceiptImage = async (key: string, image: PickedImage) => {
    try {
      const uploaded = await fileService.uploadFile(
        image.uri,
        image.fileName,
        image.type,
        'RECEIPT',
      );
      setItems(current =>
        current.map(item =>
          item.key === key
            ? { ...item, uploading: false, fileId: Number(uploaded.id), sourceUrl: uploaded.url }
            : item,
        ),
      );
    } catch (error) {
      setItems(current => current.filter(item => item.key !== key));
      showSnackbar(toUserErrorMessage(error, SNACKBAR_IMAGE_UPLOAD_FAILED));
    }
  };

  /**
   * 이미 붙은 사진과 `sourceKey`가 같으면(같은 선택 묶음 안의 중복 포함) 걸러서
   * 추가하지 않는다(FT-35) — `sourceKey`가 없는 사진(카메라 촬영, 서버 원본)은
   * 중복 검사 대상이 아니라 항상 통과시킨다.
   */
  const addPickedImages = async (images: PickedImage[]) => {
    const seenKeys = new Set(
      itemsRef.current
        .map(item => item.sourceKey)
        .filter((key): key is string => key != null),
    );
    let foundDuplicate = false;
    const toAdd: PickedImage[] = [];
    for (const image of images) {
      if (image.sourceKey != null) {
        if (seenKeys.has(image.sourceKey)) {
          foundDuplicate = true;
          continue;
        }
        seenKeys.add(image.sourceKey);
      }
      toAdd.push(image);
    }
    if (foundDuplicate) {
      showSnackbar(SNACKBAR_RECEIPT_DUPLICATE);
    }

    for (const image of toAdd) {
      if (image.size !== undefined && image.size > fileService.MAX_UPLOAD_FILE_SIZE_BYTES) {
        showSnackbar(SNACKBAR_IMAGE_TOO_LARGE);
        continue;
      }
      const key = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setItems(current => [
        ...current,
        { key, previewUri: image.uri, uploading: true, sourceKey: image.sourceKey },
      ]);
      await uploadReceiptImage(key, image);
    }
  };

  const handleTakePhoto = async (mode: 'photo' | 'scan') => {
    // 자리가 없으면 카메라를 열지 않는다. 찍고 나서 버리면 스캔은 업로드와 인식(건당 과금)을
    // 이미 마친 뒤라 서버에 주인 없는 파일만 남는다.
    if (itemsRef.current.length >= maxCount) {
      showSnackbar(SNACKBAR_RECEIPT_MAX_LIMIT);
      return;
    }
    // 스캔 실패 화면의 "다시 찍기"에는 스낵바·확인창 자리가 없어, 알릴 게 생기면 폼으로 돌아간다.
    const image = await captureWithFeedback(
      message => {
        returnToForm();
        showSnackbar(message);
      },
      () => {
        returnToForm();
        setDialog('cameraPermission');
      },
    );
    if (!image) {
      return;
    }
    if (mode === 'photo') {
      addPickedImages([image]);
    } else {
      // 촬영본을 그대로 넘긴다 — 스캔 화면이 이걸 올리고 그 fileId 로 인식을 부른다.
      setStage({ kind: 'scanning', image });
    }
  };

  const openAttachMenu = () => setAttachMenuVisible(true);
  const closeAttachMenu = () => setAttachMenuVisible(false);

  const handleSelectAttachMenu = (key: AttachMenuKey) => {
    setAttachMenuVisible(false);
    if (key === 'scan') {
      if (hasScanReceipt) {
        setDialog('scanRescan');
      } else {
        handleTakePhoto('scan');
      }
    } else if (key === 'photo') {
      handleTakePhoto('photo');
    } else {
      setStage({ kind: 'gallery' });
    }
  };

  const handleConfirmRescan = () => {
    setDialog('none');
    handleTakePhoto('scan');
  };

  /**
   * 스캔한 영수증을 증빙 목록에 넣는다. 인식에 실패해도 파일은 올라가 있으므로
   * 똑같이 붙인다 — 사용자가 "인식은 안 됐지만 증빙으로는 남기기"를 할 수 있어야 한다.
   */
  const attachScannedReceipt = (
    fileId: number,
    previewUri: string,
    sourceUrl: string,
  ): string | null => {
    if (itemsRef.current.length >= maxCount) {
      // 인식하는 동안 다른 경로로 증빙이 다 찼다. 그냥 버리면 올린 파일이 어디에도 연결되지
      // 않은 채 서버에 남는데, 그건 업로더 본인만 지울 수 있어 사실상 아무도 손대지 못한다.
      fileService.deleteFile(String(fileId)).catch(() => {
        // 지우기까지 실패하면 남겨 두는 수밖에 없다. 사용자에게 또 알릴 일은 아니다.
      });
      return null;
    }
    const key = `scan-${Date.now()}`;
    setItems(current => [
      ...current,
      {
        key,
        previewUri,
        uploading: false,
        fileId,
        sourceUrl,
        fromScan: true,
      },
    ]);
    return key;
  };

  const handleScanComplete = (outcome: ScanOutcome) => {
    if (outcome.kind === 'rateLimited') {
      // 서버가 외부 OCR 을 건당 과금으로 부른다. 재촬영을 권하는 실패 화면으로 보내면
      // 사용자가 곧장 다시 시도하게 되므로, 폼으로 돌려보내고 알리기만 한다.
      // 폼으로 돌아가면 이 fileId 는 어디에도 연결되지 않으니 서버에 주인 없이 남는다 — 지운다.
      fileService.deleteFile(String(outcome.fileId)).catch(() => {
        // 지우기까지 실패하면 남겨 두는 수밖에 없다. 사용자에게 또 알릴 일은 아니다.
      });
      setStage({ kind: 'form' });
      showSnackbar(SNACKBAR_SCAN_RATE_LIMITED);
      return;
    }
    if (outcome.kind === 'failed') {
      setStage({ kind: 'form' });
      showSnackbar(outcome.message);
      return;
    }
    if (outcome.kind === 'notRecognized' && !outcome.message) {
      // 진짜 인식 실패(OCR_RESULT_EMPTY·INVALID_OCR_FILE) — 증빙으로 붙이지 않고
      // 실패 화면으로 보낸다(FT-32). `message`가 있는 쪽(네트워크·처리 오류)은
      // 파일이 이미 올라가 있으니 증빙으로 유지하는 기존 동작 그대로(아래로 진행).
      // 증빙으로 붙이지 않으므로 이미 올라간 파일은 주인 없이 서버에 남는다 — 지운다.
      fileService.deleteFile(String(outcome.fileId)).catch(() => {
        // 지우기까지 실패하면 남겨 두는 수밖에 없다. 사용자에게 또 알릴 일은 아니다.
      });
      setStage({ kind: 'scanFailed' });
      return;
    }

    const attachedKey = attachScannedReceipt(
      outcome.fileId,
      outcome.previewUri,
      outcome.sourceUrl,
    );
    if (attachedKey === null) {
      // 인식값은 여전히 쓸모가 있으므로 화면에는 반영하되, 증빙이 안 붙은 것은 분명히 알린다.
      setStage({ kind: 'form' });
      setDialog('none');
      if (outcome.kind === 'ok') {
        onScanRecognized?.(
          {
            amount: outcome.result.totalAmount,
            date: outcome.result.purchasedOn,
            merchantName: outcome.result.merchantName,
            items: outcome.result.items,
          },
          { attached: false },
        );
      }
      showSnackbar(SNACKBAR_RECEIPT_MAX_LIMIT);
      return;
    }

    if (outcome.kind === 'notRecognized') {
      // 읽지는 못했지만 증빙으로는 붙었다. 그 사실이 실패 화면에 가려지지 않게 폼으로 돌린다.
      setStage({ kind: 'form' });
      setDialog('none');
      showSnackbar(outcome.message ?? SNACKBAR_SCAN_NOT_RECOGNIZED);
      return;
    }

    setStage({ kind: 'form' });
    onScanRecognized?.(
      {
        amount: outcome.result.totalAmount,
        date: outcome.result.purchasedOn,
        merchantName: outcome.result.merchantName,
        items: outcome.result.items,
      },
      { attached: true, key: attachedKey },
    );
  };

  // 갤러리 화면 위에서도 떠야 해서(그 안의 카메라 타일) 두 곳에서 쓰려고 따로 뺐다.
  const cameraPermissionDialog = (
    <Dialog
      visible={dialog === 'cameraPermission'}
      title={CAMERA_PERMISSION_DIALOG_TITLE}
      description={CAMERA_PERMISSION_DIALOG_DESCRIPTION}
      cancelLabel={PERMISSION_DIALOG_CANCEL_LABEL}
      confirmLabel={PERMISSION_SETTINGS_BUTTON_LABEL}
      onCancel={() => setDialog('none')}
      onConfirm={() => {
        setDialog('none');
        Linking.openSettings();
      }}
    />
  );

  let stageView = null;
  if (stage.kind === 'scanning') {
    stageView = (
      <ReceiptScanningView
        image={stage.image}
        onComplete={handleScanComplete}
        onCancel={returnToForm}
      />
    );
  } else if (stage.kind === 'scanFailed') {
    stageView = (
      <ReceiptScanFailedView onRetry={() => handleTakePhoto('scan')} />
    );
  } else if (stage.kind === 'gallery') {
    stageView = (
      <>
        <ReceiptGalleryPickerScreen
          remainingSlots={maxCount - items.length}
          onPicked={images => {
            setStage({ kind: 'form' });
            addPickedImages(images);
          }}
          onBack={() => setStage({ kind: 'form' })}
          onMessage={showSnackbar}
          onPermanentlyDenied={() => setDialog('galleryPermission')}
          onCameraPermanentlyDenied={() => setDialog('cameraPermission')}
        />
        {cameraPermissionDialog}
      </>
    );
  }

  const sheetsAndDialogs = (
    <>
      <TransactionAttachMenuSheet
        visible={attachMenuVisible}
        onClose={closeAttachMenu}
        onSelect={handleSelectAttachMenu}
      />
      <Dialog
        visible={dialog === 'scanRescan'}
        title={SCAN_RESCAN_CONFIRM_TITLE}
        description={SCAN_RESCAN_CONFIRM_DESCRIPTION}
        cancelLabel={SCAN_RESCAN_CANCEL_LABEL}
        confirmLabel={SCAN_RESCAN_CONFIRM_LABEL}
        destructive
        onCancel={() => setDialog('none')}
        onConfirm={handleConfirmRescan}
      />
      <Dialog
        visible={dialog === 'removeConfirm'}
        title={RECEIPT_DELETE_CONFIRM_TITLE}
        description={RECEIPT_DELETE_CONFIRM_DESCRIPTION}
        cancelLabel={RECEIPT_DELETE_CANCEL_LABEL}
        confirmLabel={RECEIPT_DELETE_CONFIRM_LABEL}
        destructive
        onCancel={cancelRemove}
        onConfirm={confirmRemove}
      />
      {cameraPermissionDialog}
      <Dialog
        visible={dialog === 'galleryPermission'}
        title={GALLERY_PERMISSION_DIALOG_TITLE}
        description={GALLERY_PERMISSION_DIALOG_DESCRIPTION}
        cancelLabel={PERMISSION_DIALOG_CANCEL_LABEL}
        confirmLabel={PERMISSION_SETTINGS_BUTTON_LABEL}
        onCancel={() => setDialog('none')}
        onConfirm={() => {
          setDialog('none');
          Linking.openSettings();
        }}
      />
    </>
  );

  return {
    items,
    setItems,
    removeItem,
    requestRemove,
    openAttachMenu,
    isUploading,
    hasScanReceipt,
    isFullScreen,
    returnToForm,
    stageView,
    sheetsAndDialogs,
    maxCount,
  };
}

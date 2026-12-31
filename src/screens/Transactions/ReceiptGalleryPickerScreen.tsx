import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PhotoIdentifier } from '@react-native-camera-roll/camera-roll';
import AppBar from '../../components/Navigation/App bar/AppBar';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import CheckListItem from '../../components/Data Display/Lists/CheckListItem';
import CheckBox from '../../components/Input/Control/CheckBox';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import {
  captureWithFeedback,
  ensureGalleryPermission,
  type PickedImage,
} from '../../utils/imagePicker';
import {
  getGalleryAlbums,
  getGalleryPhotos,
  toPickedImage,
  type GalleryAlbum,
} from '../../utils/cameraRoll';
import {
  GALLERY_PICKER_TITLE,
  SNACKBAR_RECEIPT_MAX_LIMIT,
} from '../../constants/transactionScreenText';
import { SNACKBAR_GALLERY_PERMISSION_DENIED } from '../../constants/commonText';
import {
  BASIC_0,
  FOREGROUND_INVERSE,
  FOREGROUND_NEUTRAL_NORMAL,
  OVERLAY_SCRIM,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const CAMERA_ICON = require('../../assets/icons/content/Camera.png');

const GRID_COLUMNS = 3;
const GRID_GAP = 2;

type ReceiptGalleryPickerScreenProps = {
  remainingSlots: number;
  onPicked: (images: PickedImage[]) => void;
  onBack: () => void;
  onMessage: (message: string) => void;
  /** 갤러리 권한이 영구 거부된 경우. */
  onPermanentlyDenied: () => void;
  /** 카메라 타일에서 카메라 권한이 영구 거부된 경우 — 이 화면은 닫지 않는다. */
  onCameraPermanentlyDenied: () => void;
};

type GridItem = { kind: 'camera' } | { kind: 'photo'; node: PhotoIdentifier['node'] };

function ReceiptGalleryPickerScreen({
  remainingSlots,
  onPicked,
  onBack,
  onMessage,
  onPermanentlyDenied,
  onCameraPermanentlyDenied,
}: ReceiptGalleryPickerScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const cellSize = (windowWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

  const [permissionState, setPermissionState] = useState<'checking' | 'granted' | 'denied'>(
    'checking',
  );
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [albumTitle, setAlbumTitle] = useState<string | undefined>(undefined);
  const [albumSheetVisible, setAlbumSheetVisible] = useState(false);
  const [photos, setPhotos] = useState<PhotoIdentifier[]>([]);
  const [endCursor, setEndCursor] = useState<string | undefined>(undefined);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  /** 그리드 안 카메라 타일로 바로 찍은 사진(갤러리 목록엔 없는 것들). */
  const [cameraShots, setCameraShots] = useState<PickedImage[]>([]);
  /** 이 화면이 떠 있는 동안에는 부모의 스낵바가 안 그려져, 화면을 안 닫는 안내는 여기서 띄운다. */
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const selectedCount = selectedIds.size + cameraShots.length;

  useEffect(() => {
    if (remainingSlots <= 0) {
      onMessage(SNACKBAR_RECEIPT_MAX_LIMIT);
      onBack();
      return;
    }
    ensureGalleryPermission().then(permission => {
      if (!permission.granted) {
        setPermissionState('denied');
        if (permission.permanent) {
          onPermanentlyDenied();
        } else {
          onMessage(SNACKBAR_GALLERY_PERMISSION_DENIED);
        }
        onBack();
        return;
      }
      setPermissionState('granted');
      getGalleryAlbums().then(setAlbums);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadFirstPage = useCallback((nextAlbumTitle: string | undefined) => {
    getGalleryPhotos(nextAlbumTitle, undefined).then(page => {
      setPhotos(page.items);
      setEndCursor(page.endCursor);
      setHasNextPage(page.hasNextPage);
    });
  }, []);

  useEffect(() => {
    if (permissionState === 'granted') {
      loadFirstPage(albumTitle);
    }
  }, [permissionState, albumTitle, loadFirstPage]);

  const loadMore = () => {
    if (!hasNextPage || isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    getGalleryPhotos(albumTitle, endCursor).then(page => {
      setPhotos(current => [...current, ...page.items]);
      setEndCursor(page.endCursor);
      setHasNextPage(page.hasNextPage);
      setIsLoadingMore(false);
    });
  };

  const togglePhoto = (node: PhotoIdentifier['node']) => {
    if (!selectedIds.has(node.id) && selectedCount >= remainingSlots) {
      setSnackbarMessage(SNACKBAR_RECEIPT_MAX_LIMIT);
      return;
    }
    setSelectedIds(current => {
      const next = new Set(current);
      if (next.has(node.id)) {
        next.delete(node.id);
      } else {
        next.add(node.id);
      }
      return next;
    });
  };

  const handlePressCamera = async () => {
    if (selectedCount >= remainingSlots) {
      setSnackbarMessage(SNACKBAR_RECEIPT_MAX_LIMIT);
      return;
    }
    const image = await captureWithFeedback(setSnackbarMessage, onCameraPermanentlyDenied);
    if (image) {
      setCameraShots(current => [...current, image]);
    }
  };

  const handleSelectAlbum = (nextAlbumTitle: string | undefined) => {
    setAlbumTitle(nextAlbumTitle);
    setAlbumSheetVisible(false);
    setSelectedIds(new Set());
  };

  const handleConfirm = () => {
    if (selectedCount === 0) {
      return;
    }
    const selectedPhotoImages = photos
      .filter(photo => selectedIds.has(photo.node.id))
      .map(photo => toPickedImage(photo.node));
    onPicked([...cameraShots, ...selectedPhotoImages]);
  };

  const gridData: GridItem[] = [
    { kind: 'camera' },
    ...photos.map(photo => ({ kind: 'photo' as const, node: photo.node })),
  ];

  if (permissionState !== 'granted') {
    return <SafeAreaView style={styles.container} edges={['top', 'bottom']} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <AppBar
        type="imageSelect"
        title={albumTitle ?? GALLERY_PICKER_TITLE}
        onBackPress={onBack}
        showDropdown
        onPressDropdown={() => setAlbumSheetVisible(true)}
        selectedCount={selectedCount}
        onPressSelectionCount={handleConfirm}
      />
      <View style={styles.body}>
        <FlatList
          data={gridData}
          numColumns={GRID_COLUMNS}
          keyExtractor={(item, index) => (item.kind === 'camera' ? 'camera' : item.node.id) + index}
          columnWrapperStyle={styles.row}
          onEndReachedThreshold={0.5}
          onEndReached={loadMore}
          renderItem={({ item }) => {
            if (item.kind === 'camera') {
              return (
                <Pressable
                  style={[styles.cell, { width: cellSize, height: cellSize }, styles.cameraCell]}
                  onPress={handlePressCamera}
                >
                  <Image source={CAMERA_ICON} style={styles.cameraIcon} />
                  <Text style={styles.cameraLabel}>카메라</Text>
                </Pressable>
              );
            }
            const selected = selectedIds.has(item.node.id);
            return (
              <Pressable
                style={[styles.cell, { width: cellSize, height: cellSize }]}
                onPress={() => togglePhoto(item.node)}
              >
                <Image source={{ uri: item.node.image.uri }} style={styles.cellImage} />
                {selected && <View style={styles.selectedOverlay} />}
                <View style={styles.checkboxSlot}>
                  <CheckBox checked={selected} onToggle={() => togglePhoto(item.node)} shape="circle" />
                </View>
              </Pressable>
            );
          }}
        />
        <View style={styles.snackbarSlot} pointerEvents="box-none">
          <Snackbar
            visible={snackbarMessage != null}
            title={snackbarMessage ?? ''}
            onClose={() => setSnackbarMessage(null)}
          />
        </View>
      </View>

      <BottomSheet visible={albumSheetVisible} onClose={() => setAlbumSheetVisible(false)}>
        <CheckListItem
          label={GALLERY_PICKER_TITLE}
          selected={albumTitle === undefined}
          onPress={() => handleSelectAlbum(undefined)}
        />
        {albums.map(album => (
          <CheckListItem
            key={album.id}
            label={album.title}
            selected={albumTitle === album.title}
            onPress={() => handleSelectAlbum(album.title)}
          />
        ))}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BASIC_0,
  },
  body: {
    flex: 1,
  },
  snackbarSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 20,
    zIndex: 10,
    elevation: 10,
  },
  row: {
    gap: GRID_GAP,
  },
  cell: {
    marginBottom: GRID_GAP,
    position: 'relative',
  },
  cellImage: {
    width: '100%',
    height: '100%',
  },
  cameraCell: {
    backgroundColor: FOREGROUND_NEUTRAL_NORMAL,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cameraIcon: {
    width: 32,
    height: 32,
    tintColor: FOREGROUND_INVERSE,
  },
  cameraLabel: {
    ...TYPOGRAPHY.button,
    color: FOREGROUND_INVERSE,
  },
  selectedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: OVERLAY_SCRIM,
  },
  checkboxSlot: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
});

export default ReceiptGalleryPickerScreen;

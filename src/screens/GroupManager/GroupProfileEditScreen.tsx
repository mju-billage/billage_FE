import { useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Avatar from '../../components/Data Display/Avatar/Avatar';
import Button from '../../components/Input/Button/Button';
import TextField from '../../components/Input/Text Field/TextField';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import Menu from '../../components/Navigation/Menu/Menu';
import GroupImagePickerScreen from './GroupImagePickerScreen';
import PhotoEditScreen from '../More/PhotoEditScreen';
import { captureWithFeedback, type PickedImage } from '../../utils/imagePicker';
import * as fileService from '../../services/fileService';
import { getActiveGroup } from '../../types/group';
import * as groupService from '../../services/groupService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  getKoreanReason,
  isNetworkError,
  toUserErrorMessage,
} from '../../constants/apiErrorMessages';
import {
  GROUP_NAME_PLACEHOLDER,
  GROUP_PROFILE_EDIT_NAME_LABEL,
  GROUP_PROFILE_EDIT_NAME_MAX_LENGTH,
  GROUP_PROFILE_EDIT_SUBMIT_LABEL,
  GROUP_PROFILE_EDIT_TITLE,
  GROUP_PROFILE_IMAGE_SHEET_CAMERA_LABEL,
  GROUP_PROFILE_IMAGE_SHEET_GALLERY_LABEL,
} from '../../constants/groupManagerScreenText';
import {
  CAMERA_PERMISSION_DIALOG_DESCRIPTION,
  CAMERA_PERMISSION_DIALOG_TITLE,
  GALLERY_PERMISSION_DIALOG_DESCRIPTION,
  GALLERY_PERMISSION_DIALOG_TITLE,
  PERMISSION_DIALOG_CANCEL_LABEL,
  PERMISSION_SETTINGS_BUTTON_LABEL,
  SNACKBAR_IMAGE_TOO_LARGE,
  SNACKBAR_IMAGE_UPLOAD_FAILED,
} from '../../constants/commonText';
import { FILL_PRIMARY, FOREGROUND_INVERSE, OVERLAY_SCRIM } from '../../constants/colors';

const CAMERA_ICON = require('../../assets/icons/content/Camera.png');
const GALLERY_ICON = require('../../assets/icons/content/Image.png');

type GroupProfileEditNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'GroupProfileEdit'
>;

type Stage = 'form' | 'imagePicker' | 'photoEdit';
type ImageAction = 'none' | 'uploaded';
type PermissionDialogKind = 'camera' | 'gallery' | null;

function GroupProfileEditScreen() {
  const navigation = useNavigation<GroupProfileEditNavigationProp>();
  const group = getActiveGroup();
  const [name, setName] = useState(group?.name ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const { isLocked: isSubmitting, run: runSubmit } = useSubmitLock();
  const [stage, setStage] = useState<Stage>('form');
  const [pendingCropUri, setPendingCropUri] = useState<string | null>(null);
  const [imageMenuVisible, setImageMenuVisible] = useState(false);
  const [imageAction, setImageAction] = useState<ImageAction>('none');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [uploadedFileId, setUploadedFileId] = useState<number | null>(null);
  const { isLocked: isUploadingImage, run: runUpload } = useSubmitLock();
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const [permissionDialogKind, setPermissionDialogKind] =
    useState<PermissionDialogKind>(null);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
  };

  const trimmedName = name.trim();
  const hasChanges = trimmedName !== (group?.name ?? '') || imageAction === 'uploaded';
  const canSubmit =
    hasChanges && trimmedName.length > 0 && !isSubmitting && !isUploadingImage;

  const handleImagePicked = async (image: PickedImage) => {
    if (image.size !== undefined && image.size > fileService.MAX_UPLOAD_FILE_SIZE_BYTES) {
      showSnackbar(SNACKBAR_IMAGE_TOO_LARGE);
      return;
    }
    setPreviewUri(image.uri);
    runUpload(async () => {
      try {
        const uploaded = await fileService.uploadFile(
          image.uri,
          image.fileName,
          image.type,
          'GROUP_IMAGE',
        );
        setUploadedFileId(Number(uploaded.id));
        setImageAction('uploaded');
        return true;
      } catch (error) {
        setPreviewUri(null);
        showSnackbar(toUserErrorMessage(error, SNACKBAR_IMAGE_UPLOAD_FAILED));
        return false;
      }
    });
  };

  const handleTakePhoto = async () => {
    const image = await captureWithFeedback(showSnackbar, () =>
      setPermissionDialogKind('camera'),
    );
    if (image) {
      setPendingCropUri(image.uri);
      setStage('photoEdit');
    }
  };

  const handleSubmit = () => {
    if (!canSubmit || !group) {
      return;
    }
    setNameError(undefined);
    runSubmit(async () => {
      try {
        const payload: groupService.UpdateGroupInput = {};
        if (trimmedName !== group.name) {
          payload.name = trimmedName;
        }
        if (imageAction === 'uploaded' && uploadedFileId !== null) {
          payload.groupImageFileId = uploadedFileId;
        }
        if (Object.keys(payload).length > 0) {
          await groupService.updateGroup(group.id, payload);
        }
        navigation.goBack();
        return true;
      } catch (error) {
        if (isNetworkError(error)) {
          setNameError(API_NETWORK_ERROR_MESSAGE);
        } else if (error instanceof ApiError) {
          const nameFieldError = error.fieldErrors.find(
            fieldError => fieldError.field === 'name',
          );
          setNameError(getKoreanReason(nameFieldError?.reason) ?? getApiErrorMessage(error.code, error.message));
        } else {
          setNameError(API_ERROR_DEFAULT_MESSAGE);
        }
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  if (stage === 'imagePicker') {
    return (
      <GroupImagePickerScreen
        onBack={() => setStage('form')}
        onMessage={showSnackbar}
        onPermanentlyDenied={() => setPermissionDialogKind('gallery')}
        onPicked={image => {
          setPendingCropUri(image.uri);
          setStage('photoEdit');
        }}
      />
    );
  }

  if (stage === 'photoEdit' && pendingCropUri) {
    return (
      <PhotoEditScreen
        imageUri={pendingCropUri}
        onCancel={() => {
          setPendingCropUri(null);
          setStage('form');
        }}
        onConfirm={image => {
          setPendingCropUri(null);
          setStage('form');
          handleImagePicked(image);
        }}
      />
    );
  }

  const avatarImageUri = previewUri ?? group?.groupImageUrl ?? '';

  return (
    <ScreenContainer
      background="secondary"
      snackbar={
        <Snackbar
          visible={snackbarMessage != null}
          title={snackbarMessage ?? ''}
          onClose={() => setSnackbarMessage(null)}
        />
      }
    >
      <AppBar
        type="sub"
        title={GROUP_PROFILE_EDIT_TITLE}
        onBackPress={() => navigation.goBack()}
      />

      <View style={styles.body}>
        <Pressable
          style={styles.avatarRow}
          onPress={() => setImageMenuVisible(true)}
          disabled={isUploadingImage}
        >
          <Avatar
            type={avatarImageUri ? 'image' : 'icon'}
            imageUri={avatarImageUri}
            size="xl"
            style="neutral"
          />
          {isUploadingImage ? (
            <View style={styles.avatarUploadingOverlay}>
              <ActivityIndicator color={FOREGROUND_INVERSE} />
            </View>
          ) : (
            <View style={styles.cameraBadge}>
              <Image source={CAMERA_ICON} style={styles.cameraBadgeIcon} />
            </View>
          )}
        </Pressable>

        <TextField
          label={GROUP_PROFILE_EDIT_NAME_LABEL}
          required
          value={name}
          onChangeText={text => {
            setName(text);
            setNameError(undefined);
          }}
          onClear={() => setName('')}
          placeholder={GROUP_NAME_PLACEHOLDER}
          maxLength={GROUP_PROFILE_EDIT_NAME_MAX_LENGTH}
          error={nameError}
        />
      </View>

      <View style={styles.footer}>
        <Button
          label={GROUP_PROFILE_EDIT_SUBMIT_LABEL}
          onPress={handleSubmit}
          disabled={!canSubmit}
          fullWidth
        />
      </View>

      <BottomSheet
        visible={imageMenuVisible}
        onClose={() => setImageMenuVisible(false)}
      >
        <Menu
          sections={[
            [
              {
                key: 'camera',
                label: GROUP_PROFILE_IMAGE_SHEET_CAMERA_LABEL,
                icon: CAMERA_ICON,
              },
              {
                key: 'gallery',
                label: GROUP_PROFILE_IMAGE_SHEET_GALLERY_LABEL,
                icon: GALLERY_ICON,
              },
            ],
          ]}
          onSelect={key => {
            setImageMenuVisible(false);
            if (key === 'camera') {
              handleTakePhoto();
            } else if (key === 'gallery') {
              setStage('imagePicker');
            }
          }}
        />
      </BottomSheet>

      <Dialog
        visible={permissionDialogKind === 'camera'}
        title={CAMERA_PERMISSION_DIALOG_TITLE}
        description={CAMERA_PERMISSION_DIALOG_DESCRIPTION}
        cancelLabel={PERMISSION_DIALOG_CANCEL_LABEL}
        confirmLabel={PERMISSION_SETTINGS_BUTTON_LABEL}
        onCancel={() => setPermissionDialogKind(null)}
        onConfirm={() => {
          setPermissionDialogKind(null);
          Linking.openSettings();
        }}
      />
      <Dialog
        visible={permissionDialogKind === 'gallery'}
        title={GALLERY_PERMISSION_DIALOG_TITLE}
        description={GALLERY_PERMISSION_DIALOG_DESCRIPTION}
        cancelLabel={PERMISSION_DIALOG_CANCEL_LABEL}
        confirmLabel={PERMISSION_SETTINGS_BUTTON_LABEL}
        onCancel={() => setPermissionDialogKind(null)}
        onConfirm={() => {
          setPermissionDialogKind(null);
          Linking.openSettings();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 34,
  },
  avatarRow: {
    alignSelf: 'center',
    marginBottom: 28,
  },
  cameraBadge: {
    position: 'absolute',
    right: -12,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FILL_PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadgeIcon: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_INVERSE,
  },
  avatarUploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    backgroundColor: OVERLAY_SCRIM,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
});

export default GroupProfileEditScreen;

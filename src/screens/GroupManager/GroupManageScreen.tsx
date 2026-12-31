import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import CardBase from '../../components/Data Display/Card/CardBase';
import Avatar from '../../components/Data Display/Avatar/Avatar';
import GraphicIcon from '../../components/Data Display/Graphic Icon/GraphicIcon';
import Divider from '../../components/Data Display/Divider/Divider';
import Button from '../../components/Input/Button/Button';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import { getActiveGroup, getCachedGroups } from '../../types/group';
import type { GroupSummary } from '../../types/group';
import * as groupService from '../../services/groupService';
import * as groupMembershipService from '../../services/groupMembershipService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { getGroupMemberships } from '../../types/groupMembership';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  NO_ACTIVE_GROUP_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  DIALOG_CANCEL_LABEL,
  GROUP_DELETE_CANCEL_LABEL,
  GROUP_DELETE_CONFIRM_DESCRIPTION,
  GROUP_DELETE_CONFIRM_LABEL,
  GROUP_DELETE_CONFIRM_TITLE,
  GROUP_DELETE_NAME_MISMATCH_ERROR,
  GROUP_DELETE_NAME_PLACEHOLDER,
  GROUP_MANAGE_DELETE_LABEL,
  GROUP_MANAGE_LEAVE_LABEL,
  GROUP_MANAGE_LOADING,
  GROUP_MANAGE_MEMBER_MANAGE_LABEL,
  GROUP_MANAGE_PROFILE_EDIT_LABEL,
  GROUP_MANAGE_RETRY_LABEL,
  GROUP_MANAGE_TITLE,
  LEAVE_GROUP_BLOCKED_CONFIRM_LABEL,
  LEAVE_GROUP_BLOCKED_DESCRIPTION,
  LEAVE_GROUP_BLOCKED_TITLE,
  LEAVE_GROUP_CONFIRM_LABEL,
  LEAVE_GROUP_CONFIRM_TITLE,
  SNACKBAR_GROUP_DELETED_PREFIX,
  SNACKBAR_GROUP_DELETED_SUFFIX,
  SNACKBAR_GROUP_LEFT_PREFIX,
  SNACKBAR_GROUP_LEFT_SUFFIX,
} from '../../constants/groupManagerScreenText';
import {
  FEEDBACK_NEGATIVE_BOLD,
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../assets/icons/nav/Chevron Right.png');
const PROFILE_EDIT_ICON = require('../../assets/icons/user/User.png');
const MEMBER_MANAGE_ICON = require('../../assets/icons/user/Group.png');
const LEAVE_ICON = require('../../assets/icons/action/Out.png');
const DELETE_ICON = require('../../assets/icons/action/Delete.png');

type GroupManageNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'GroupManage'
>;

type LoadState = 'loading' | 'error' | 'ready';
type ConfirmKind = 'none' | 'leave' | 'leave-blocked' | 'delete';

function GroupManageScreen() {
  const navigation = useNavigation<GroupManageNavigationProp>();
  const [group, setGroup] = useState<GroupSummary | undefined>(getActiveGroup());
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [confirmKind, setConfirmKind] = useState<ConfirmKind>('none');
  const [deleteInput, setDeleteInput] = useState('');
  const { isLocked: isSubmitting, run } = useSubmitLock();
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
  };

  const viewerIsOwner = group?.myRole === 'OWNER';

  const toErrorMessage = (error: unknown): string => {
    if (isNetworkError(error)) {
      return API_NETWORK_ERROR_MESSAGE;
    }
    if (error instanceof ApiError) {
      return getApiErrorMessage(error.code, error.message);
    }
    return API_ERROR_DEFAULT_MESSAGE;
  };

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      let activeGroup = getActiveGroup();
      if (!activeGroup) {
        await groupService.getMyGroups();
        activeGroup = getActiveGroup();
      }
      setGroup(activeGroup);
      if (!activeGroup) {
        setLoadErrorMessage(NO_ACTIVE_GROUP_MESSAGE);
        setLoadState('error');
        return;
      }
      await groupMembershipService.getMemberships(activeGroup.id);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleApiError = (error: unknown) => {
    setConfirmKind('none');
    showSnackbar(toErrorMessage(error));
  };

  const handlePressLeave = () => {
    if (!group) {
      return;
    }
    const treasurerCount = getGroupMemberships(group.id).filter(
      item => item.role === 'OWNER',
    ).length;
    const isOnlyTreasurer = viewerIsOwner && treasurerCount <= 1;
    setConfirmKind(isOnlyTreasurer ? 'leave-blocked' : 'leave');
  };

  const handleLeave = () => {
    if (!group) {
      return;
    }
    run(async () => {
      try {
        const leftGroupName = group.name;
        await groupMembershipService.leaveGroup(group.id);
        setConfirmKind('none');
        if (getCachedGroups().length === 0) {
          navigation.reset({ index: 0, routes: [{ name: 'PostLogin' }] });
          return true;
        }
        navigation.reset({
          index: 1,
          routes: [
            { name: 'Main', params: { screen: 'More' } },
            {
              name: 'AllGroups',
              params: {
                snackbarMessage: `${SNACKBAR_GROUP_LEFT_PREFIX}${leftGroupName}${SNACKBAR_GROUP_LEFT_SUFFIX}`,
              },
            },
          ],
        });
        return true;
      } catch (error) {
        handleApiError(error);
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  const isDeleteNameMatched = deleteInput === group?.name;

  const handleOpenDelete = () => {
    setDeleteInput('');
    setConfirmKind('delete');
  };

  const handleDelete = () => {
    if (!group || !isDeleteNameMatched) {
      return;
    }
    run(async () => {
      try {
        await groupService.deleteGroup(group.id, deleteInput);
        setConfirmKind('none');
        if (getCachedGroups().length === 0) {
          navigation.reset({ index: 0, routes: [{ name: 'PostLogin' }] });
          return true;
        }
        navigation.reset({
          index: 1,
          routes: [
            { name: 'Main', params: { screen: 'More' } },
            {
              name: 'AllGroups',
              params: {
                snackbarMessage: `${SNACKBAR_GROUP_DELETED_PREFIX}${group.name}${SNACKBAR_GROUP_DELETED_SUFFIX}`,
              },
            },
          ],
        });
        return true;
      } catch (error) {
        handleApiError(error);
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  return (
    <ScreenContainer
      background="primary"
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
        title={GROUP_MANAGE_TITLE}
        onBackPress={() => navigation.goBack()}
      />

      {loadState === 'loading' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{GROUP_MANAGE_LOADING}</Text>
        </View>
      )}

      {loadState === 'error' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{loadErrorMessage}</Text>
          <Button
            label={GROUP_MANAGE_RETRY_LABEL}
            onPress={load}
            hierarchy="secondary"
            style={{ alignSelf: 'center' }}
          />
        </View>
      )}

      {loadState === 'ready' && group && (
        <View style={styles.content}>
          <CardBase style={[styles.profileCard, viewerIsOwner && styles.profileCardOwner]}>
            <View style={styles.profileRow}>
              <Avatar
                type={group.groupImageUrl ? 'image' : 'icon'}
                imageUri={group.groupImageUrl ?? ''}
                style="neutral"
              />
              <Text style={styles.profileName}>{group.name}</Text>
            </View>
            {viewerIsOwner && (
              <>
                <View style={styles.dividerWrapper}>
                  <Divider />
                </View>
                <MenuRowContent
                  icon={PROFILE_EDIT_ICON}
                  label={GROUP_MANAGE_PROFILE_EDIT_LABEL}
                  onPress={() => navigation.navigate('GroupProfileEdit')}
                  style={styles.profileEditRow}
                />
              </>
            )}
          </CardBase>

          <CardBase onPress={() => navigation.navigate('MemberManage')} style={styles.rowCard}>
            <MenuRowContent
              icon={MEMBER_MANAGE_ICON}
              label={GROUP_MANAGE_MEMBER_MANAGE_LABEL}
            />
          </CardBase>

          <CardBase onPress={handlePressLeave} style={styles.rowCard}>
            <MenuRowContent icon={LEAVE_ICON} label={GROUP_MANAGE_LEAVE_LABEL} />
          </CardBase>

          {viewerIsOwner && (
            <CardBase onPress={handleOpenDelete} style={styles.rowCard}>
              <MenuRowContent
                icon={DELETE_ICON}
                label={GROUP_MANAGE_DELETE_LABEL}
                destructive
              />
            </CardBase>
          )}
        </View>
      )}

      <Dialog
        visible={confirmKind === 'leave'}
        title={LEAVE_GROUP_CONFIRM_TITLE}
        cancelLabel={DIALOG_CANCEL_LABEL}
        confirmLabel={LEAVE_GROUP_CONFIRM_LABEL}
        destructive
        confirmDisabled={isSubmitting}
        onCancel={() => setConfirmKind('none')}
        onConfirm={handleLeave}
      />
      <Dialog
        visible={confirmKind === 'leave-blocked'}
        title={LEAVE_GROUP_BLOCKED_TITLE}
        description={LEAVE_GROUP_BLOCKED_DESCRIPTION}
        confirmLabel={LEAVE_GROUP_BLOCKED_CONFIRM_LABEL}
        singleButton
        onConfirm={() => setConfirmKind('none')}
      />
      <Dialog
        visible={confirmKind === 'delete'}
        title={GROUP_DELETE_CONFIRM_TITLE}
        description={GROUP_DELETE_CONFIRM_DESCRIPTION}
        showTextField
        textFieldValue={deleteInput}
        onChangeTextField={setDeleteInput}
        textFieldPlaceholder={GROUP_DELETE_NAME_PLACEHOLDER}
        textFieldError={
          deleteInput.length > 0 && !isDeleteNameMatched
            ? GROUP_DELETE_NAME_MISMATCH_ERROR
            : undefined
        }
        cancelLabel={GROUP_DELETE_CANCEL_LABEL}
        confirmLabel={GROUP_DELETE_CONFIRM_LABEL}
        destructive
        confirmDisabled={!isDeleteNameMatched || isSubmitting}
        onCancel={() => setConfirmKind('none')}
        onConfirm={handleDelete}
      />
    </ScreenContainer>
  );
}

function MenuRowContent({
  icon,
  label,
  onPress,
  destructive = false,
  style,
}: {
  icon: number;
  label: string;
  onPress?: () => void;
  destructive?: boolean;
  style?: object;
}) {
  const Wrapper = onPress ? Pressable : View;
  return (
    <Wrapper style={[styles.menuRow, style]} onPress={onPress}>
      <GraphicIcon icon={icon} />
      <Text style={[styles.menuLabel, destructive && styles.menuLabelDestructive]}>
        {label}
      </Text>
      <Image source={CHEVRON_RIGHT_ICON} style={styles.menuChevron} />
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  profileCard: {
    padding: 0,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  profileCardOwner: {
    paddingBottom: 8,
  },
  rowCard: {
    paddingVertical: 12,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
  },
  profileName: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
  },
  dividerWrapper: {
    marginHorizontal: 20,
  },
  profileEditRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 0,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuLabel: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
    flex: 1,
  },
  menuLabelDestructive: {
    color: FEEDBACK_NEGATIVE_BOLD,
  },
  menuChevron: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  stateText: {
    ...TYPOGRAPHY.body2,
    color: FOREGROUND_DISABLED,
  },
});

export default GroupManageScreen;

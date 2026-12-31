import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Button from '../../components/Input/Button/Button';
import InfoCard from '../../components/Data Display/Card/InfoCard';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import { getActiveGroup } from '../../types/group';
import type { MemberDetail } from '../../types/member';
import * as memberService from '../../services/memberService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { ApiError } from '../../services/apiClient';
import { formatWon } from '../../utils/currency';
import { formatPhoneNumber } from '../../utils/phone';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  NO_ACTIVE_GROUP_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  MEMBER_DELETE_CONFIRM_DESCRIPTION,
  MEMBER_DELETE_CONFIRM_LABEL,
  MEMBER_DELETE_CONFIRM_TITLE,
  MEMBER_DETAIL_EMPTY_VALUE,
  MEMBER_DETAIL_LOADING,
  MEMBER_DETAIL_NAME_LABEL,
  MEMBER_DETAIL_PHONE_LABEL,
  MEMBER_DETAIL_TAG_LABEL,
  MEMBER_DETAIL_TOTAL_PAID_LABEL,
  MEMBER_DETAIL_TOTAL_PAID_SUFFIX,
  MEMBER_MANAGE_RETRY_LABEL,
  SNACKBAR_MEMBER_DELETED_SUFFIX,
} from '../../constants/memberScreenText';
import {
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const EDIT_ICON = require('../../assets/icons/action/Edit.png');
const DELETE_ICON = require('../../assets/icons/action/Delete.png');
const CHEVRON_RIGHT_ICON = require('../../assets/icons/nav/Chevron Right.png');

type LoadState = 'loading' | 'error' | 'ready';

type MemberDetailNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type MemberDetailRouteProp = RouteProp<RootStackParamList, 'MemberDetail'>;

function MemberDetailScreen() {
  const navigation = useNavigation<MemberDetailNavigationProp>();
  const route = useRoute<MemberDetailRouteProp>();
  const memberId = route.params.memberId;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const { isLocked: isDeleting, run } = useSubmitLock();
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const viewerIsOwner = getActiveGroup()?.myRole === 'OWNER';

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
      const group = getActiveGroup();
      if (!group) {
        setLoadErrorMessage(NO_ACTIVE_GROUP_MESSAGE);
        setLoadState('error');
        return;
      }
      const detail = await memberService.getMemberDetail(group.id, memberId);
      setMember(detail);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, [memberId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (route.params?.snackbarMessage) {
      setSnackbarMessage(route.params.snackbarMessage);
      navigation.setParams({ snackbarMessage: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.snackbarMessage]);

  const handleConfirmDelete = () => {
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    run(async () => {
      try {
        await memberService.deleteMember(group.id, memberId);
        navigation.navigate('MemberManage', {
          snackbarMessage: `1${SNACKBAR_MEMBER_DELETED_SUFFIX}`,
        });
        return true;
      } catch (error) {
        setDeleteDialogVisible(false);
        setSnackbarMessage(toErrorMessage(error));
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  if (loadState === 'loading' || loadState === 'error' || !member) {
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
        <AppBar type="sub" title="" onBackPress={() => navigation.goBack()} />
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>
            {loadState === 'error' ? loadErrorMessage : MEMBER_DETAIL_LOADING}
          </Text>
          {loadState === 'error' && (
            <Button
              label={MEMBER_MANAGE_RETRY_LABEL}
              onPress={load}
              hierarchy="secondary"
              style={{ alignSelf: 'center' }}
            />
          )}
        </View>
      </ScreenContainer>
    );
  }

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
        title={member.name}
        onBackPress={() => navigation.goBack()}
        rightIcons={
          viewerIsOwner
            ? [
                {
                  icon: EDIT_ICON,
                  onPress: () => navigation.navigate('MemberEdit', { memberId }),
                  accessibilityLabel: '수정',
                },
                {
                  icon: DELETE_ICON,
                  onPress: () => setDeleteDialogVisible(true),
                  accessibilityLabel: '삭제',
                },
              ]
            : []
        }
      />

      <ScrollView contentContainerStyle={styles.body}>
        <Pressable
          style={styles.summaryCard}
          onPress={() => navigation.navigate('MemberPaymentHistory', { memberId })}
        >
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{MEMBER_DETAIL_TOTAL_PAID_LABEL}</Text>
            <Text style={styles.summaryAmount}>{formatWon(member.totalPaidAmount)}</Text>
            <Text style={styles.summaryUnit}>{MEMBER_DETAIL_TOTAL_PAID_SUFFIX}</Text>
          </View>
          <Image source={CHEVRON_RIGHT_ICON} style={styles.chevron} />
        </Pressable>

        <InfoCard
          fields={[
            { label: MEMBER_DETAIL_NAME_LABEL, value: member.name, required: true },
            {
              label: MEMBER_DETAIL_PHONE_LABEL,
              value: member.phoneNumber
                ? formatPhoneNumber(member.phoneNumber)
                : MEMBER_DETAIL_EMPTY_VALUE,
            },
            ...(member.tags.length === 0
              ? [{ label: MEMBER_DETAIL_TAG_LABEL, value: MEMBER_DETAIL_EMPTY_VALUE }]
              : []),
          ]}
          tags={member.tags.length > 0 ? member.tags : undefined}
          tagsReadOnly
        />

        <InfoCard fields={[]} memo={member.memo || MEMBER_DETAIL_EMPTY_VALUE} />
      </ScrollView>

      <Dialog
        visible={deleteDialogVisible}
        title={MEMBER_DELETE_CONFIRM_TITLE}
        description={MEMBER_DELETE_CONFIRM_DESCRIPTION}
        confirmLabel={MEMBER_DELETE_CONFIRM_LABEL}
        destructive
        confirmDisabled={isDeleting}
        onCancel={() => setDeleteDialogVisible(false)}
        onConfirm={handleConfirmDelete}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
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
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 69,
    borderRadius: 8,
    paddingHorizontal: 16,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  summaryAmount: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
    marginLeft: 4,
  },
  summaryUnit: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
    marginLeft: 2,
  },
  chevron: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
});

export default MemberDetailScreen;

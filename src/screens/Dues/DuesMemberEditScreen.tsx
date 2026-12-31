import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Button from '../../components/Input/Button/Button';
import SearchField from '../../components/Input/Search/SearchField';
import MemberListItem from '../../components/Data Display/Lists/MemberListItem';
import Divider from '../../components/Data Display/Divider/Divider';
import CheckBox from '../../components/Input/Control/CheckBox';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import type { Member } from '../../types/member';
import * as duesService from '../../services/duesService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import * as memberService from '../../services/memberService';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  DUES_CREATE_LEAVE_CANCEL_LABEL,
  DUES_CREATE_LEAVE_CONFIRM_LABEL,
  DUES_EDIT_LEAVE_DESCRIPTION,
  DUES_DETAIL_RETRY_LABEL,
  DUES_MEMBER_EDIT_LEAVE_TITLE,
  DUES_MEMBER_EDIT_SUBMIT_LABEL,
  DUES_MEMBER_SEARCH_EMPTY,
  DUES_MEMBER_SELECT_ALL_LABEL,
  DUES_MEMBER_SELECT_COUNT_SUFFIX,
  DUES_MEMBER_SELECT_EMPTY,
  DUES_MEMBER_SELECT_LOADING,
  DUES_MEMBER_SELECT_SEARCH_PLACEHOLDER,
  DUES_MEMBER_SELECT_TITLE,
  SNACKBAR_DUES_MEMBERS_UPDATED,
} from '../../constants/duesScreenText';
import { FOREGROUND_NEUTRAL_NORMAL, FOREGROUND_NEUTRAL_SUBTLE } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

type LoadState = 'loading' | 'error' | 'ready';

type DuesMemberEditNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type DuesMemberEditRouteProp = RouteProp<RootStackParamList, 'DuesMemberEdit'>;

function sameIdSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((value, index) => value === sortedB[index]);
}

function DuesMemberEditScreen() {
  const navigation = useNavigation<DuesMemberEditNavigationProp>();
  const route = useRoute<DuesMemberEditRouteProp>();
  const duesId = route.params.duesId;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [initialMemberIds, setInitialMemberIds] = useState<string[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [leaveDialogVisible, setLeaveDialogVisible] = useState(false);
  const { isLocked: isSubmitting, run } = useSubmitLock();
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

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
      const detail = await duesService.getDuesDetail(duesId);
      const [allMembers, targetedMembers] = await Promise.all([
        memberService.getMembers(detail.groupId),
        duesService.getDuesMembers(duesId),
      ]);
      setMembers([...allMembers].sort((a, b) => a.name.localeCompare(b.name, 'ko')));
      const targetedIds = targetedMembers.map(m => m.memberId);
      setInitialMemberIds(targetedIds);
      setSelectedMemberIds(targetedIds);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, [duesId]);

  useEffect(() => {
    load();
  }, [load]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
  };

  const hasChanges = !sameIdSet(selectedMemberIds, initialMemberIds);

  const handleBack = () => {
    if (hasChanges) {
      setLeaveDialogVisible(true);
    } else {
      navigation.goBack();
    }
  };

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (hasChanges) {
          setLeaveDialogVisible(true);
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, [hasChanges]),
  );

  const filteredMembers = searchQuery.trim()
    ? members.filter(member =>
        member.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : members;

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds(current =>
      current.includes(memberId)
        ? current.filter(id => id !== memberId)
        : [...current, memberId],
    );
  };

  const allSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every(member => selectedMemberIds.includes(member.memberId));

  const toggleSelectAll = () => {
    if (allSelected) {
      const filteredIds = new Set(filteredMembers.map(m => m.memberId));
      setSelectedMemberIds(current => current.filter(id => !filteredIds.has(id)));
    } else {
      setSelectedMemberIds(current => [
        ...current,
        ...filteredMembers.filter(m => !current.includes(m.memberId)).map(m => m.memberId),
      ]);
    }
  };

  const handleSubmit = () => {
    if (selectedMemberIds.length === 0) {
      return;
    }
    if (!hasChanges) {
      navigation.goBack();
      return;
    }
    run(async () => {
      try {
        await duesService.updateDues(duesId, {
          targetMemberIds: selectedMemberIds.map(Number),
        });
        navigation.popTo(
          'DuesDetail',
          { duesId, snackbarMessage: SNACKBAR_DUES_MEMBERS_UPDATED },
          { merge: true },
        );
        return true;
      } catch (error) {
        showSnackbar(toErrorMessage(error));
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  if (loadState === 'loading' || loadState === 'error') {
    return (
      <ScreenContainer background="secondary">
        <AppBar
          type="sub"
          title={DUES_MEMBER_SELECT_TITLE}
          onBackPress={() => navigation.goBack()}
        />
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>
            {loadState === 'loading' ? DUES_MEMBER_SELECT_LOADING : loadErrorMessage}
          </Text>
          {loadState === 'error' && (
            <Button
              label={DUES_DETAIL_RETRY_LABEL}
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
      background="secondary"
      snackbar={
        <Snackbar
          visible={snackbarMessage != null}
          title={snackbarMessage ?? ''}
          onClose={() => setSnackbarMessage(null)}
        />
      }
    >
      <AppBar type="sub" title={DUES_MEMBER_SELECT_TITLE} onBackPress={handleBack} />

      <View style={styles.body}>
        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
          placeholder={DUES_MEMBER_SELECT_SEARCH_PLACEHOLDER}
          variant="outline"
        />

        {members.length === 0 ? (
          <View style={styles.stateContainer}>
            <Text style={styles.emptyText}>{DUES_MEMBER_SELECT_EMPTY}</Text>
          </View>
        ) : (
          <ScrollView style={styles.memberScroll} contentContainerStyle={styles.memberListContent}>
            <View style={styles.selectAllRow}>
              <Pressable style={styles.selectAllToggle} onPress={toggleSelectAll}>
                <View style={styles.selectAllCheckBox}>
                  <CheckBox checked={allSelected} onToggle={toggleSelectAll} />
                </View>
                <Text style={styles.selectAllLabel}>{DUES_MEMBER_SELECT_ALL_LABEL}</Text>
              </Pressable>
              <Text style={styles.selectAllCount}>
                {filteredMembers.length}{DUES_MEMBER_SELECT_COUNT_SUFFIX}
              </Text>
            </View>
            <View style={styles.dividerWrapper}>
              <Divider />
            </View>
            {filteredMembers.length === 0 && (
              <View style={styles.searchEmpty}>
                <Text style={styles.searchEmptyText}>{DUES_MEMBER_SEARCH_EMPTY}</Text>
              </View>
            )}
            {filteredMembers.map(member => (
              <MemberListItem
                key={member.memberId}
                name={member.name}
                showAmount={false}
                selected={selectedMemberIds.includes(member.memberId)}
                onPress={() => toggleMember(member.memberId)}
              />
            ))}
          </ScrollView>
        )}

        <View style={styles.footer}>
          <Button
            label={DUES_MEMBER_EDIT_SUBMIT_LABEL}
            onPress={handleSubmit}
            disabled={selectedMemberIds.length === 0 || isSubmitting}
            fullWidth
          />
        </View>
      </View>

      <Dialog
        visible={leaveDialogVisible}
        title={DUES_MEMBER_EDIT_LEAVE_TITLE}
        description={DUES_EDIT_LEAVE_DESCRIPTION}
        cancelLabel={DUES_CREATE_LEAVE_CANCEL_LABEL}
        confirmLabel={DUES_CREATE_LEAVE_CONFIRM_LABEL}
        destructive
        onCancel={() => setLeaveDialogVisible(false)}
        onConfirm={() => {
          setLeaveDialogVisible(false);
          navigation.goBack();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 40,
  },
  stateText: {
    ...TYPOGRAPHY.body2,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  emptyText: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  searchEmpty: {
    height: 117,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchEmptyText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  memberScroll: {
    marginHorizontal: -20,
  },
  memberListContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 40,
  },
  selectAllToggle: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectAllCheckBox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerWrapper: {
    marginTop: 4,
    marginHorizontal: -20,
  },
  selectAllLabel: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  selectAllCount: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  footer: {
    paddingBottom: 16,
    paddingTop: 8,
  },
});

export default DuesMemberEditScreen;

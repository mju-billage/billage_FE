import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import SearchField from '../../components/Input/Search/SearchField';
import Button from '../../components/Input/Button/Button';
import MemberListItem from '../../components/Data Display/Lists/MemberListItem';
import CheckBox from '../../components/Input/Control/CheckBox';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import MemberMoreMenu from './MemberMoreMenu';
import MemberAddSheet from './MemberAddSheet';
import Divider from '../../components/Data Display/Divider/Divider';
import CountRow from '../../components/Data Display/Lists/CountRow';
import { getActiveGroup } from '../../types/group';
import type { Member } from '../../types/member';
import * as memberService from '../../services/memberService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import * as groupService from '../../services/groupService';
import { ApiError } from '../../services/apiClient';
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
  MEMBER_MANAGE_ADD_MENU_LABEL,
  MEMBER_MANAGE_COUNT_SUFFIX,
  MEMBER_MANAGE_DELETE_MENU_LABEL,
  MEMBER_MANAGE_DELETE_SUBMIT_SUFFIX,
  MEMBER_MANAGE_EMPTY,
  MEMBER_MANAGE_LOADING,
  MEMBER_MANAGE_RETRY_LABEL,
  MEMBER_MANAGE_SEARCH_EMPTY,
  MEMBER_MANAGE_SEARCH_PLACEHOLDER,
  MEMBER_MANAGE_SELECT_ALL_LABEL,
  MEMBER_MANAGE_SELECT_COUNT_SUFFIX,
  MEMBER_MANAGE_TITLE,
  SNACKBAR_MEMBER_DELETED_SUFFIX,
} from '../../constants/memberScreenText';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const MENU_ICON = require('../../assets/icons/action/Menu Vertical.png');
const SEARCH_DEBOUNCE_MS = 300;

type MemberManageNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type MemberManageRouteProp = RouteProp<RootStackParamList, 'MemberManage'>;
type LoadState = 'loading' | 'error' | 'ready';
type Mode = 'view' | 'delete';

function MemberManageScreen() {
  const navigation = useNavigation<MemberManageNavigationProp>();
  const route = useRoute<MemberManageRouteProp>();
  const [keyword, setKeyword] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const [addSheetVisible, setAddSheetVisible] = useState(false);
  const [mode, setMode] = useState<Mode>('view');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const { isLocked: isDeleting, run } = useSubmitLock();
  const [snackbar, setSnackbar] = useState<{
    title: string;
    description?: string;
  } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const showSnackbar = (title: string, description?: string) => {
    setSnackbar({ title, description });
  };

  const load = useCallback(async (searchKeyword: string) => {
    setLoadState('loading');
    try {
      let group = getActiveGroup();
      if (!group) {
        await groupService.getMyGroups();
        group = getActiveGroup();
      }
      if (!group) {
        setLoadErrorMessage(NO_ACTIVE_GROUP_MESSAGE);
        setLoadState('error');
        return;
      }
      const result = await memberService.getMembers(
        group.id,
        searchKeyword || undefined,
      );
      setMembers(result);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(keyword);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load]),
  );

  useEffect(() => {
    if (route.params?.snackbarMessage) {
      showSnackbar(route.params.snackbarMessage, route.params.snackbarDescription);
      navigation.setParams({ snackbarMessage: undefined, snackbarDescription: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.snackbarMessage]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      load(keyword);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword]);

  const handleSelectMoreMenu = (key: string) => {
    setMoreMenuVisible(false);
    if (key === 'add') {
      setAddSheetVisible(true);
    } else if (key === 'delete') {
      setMode('delete');
      setSelectedMemberIds([]);
    }
  };

  const handleBack = () => {
    if (mode === 'delete') {
      setMode('view');
      setSelectedMemberIds([]);
    } else {
      navigation.goBack();
    }
  };

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds(current =>
      current.includes(memberId)
        ? current.filter(id => id !== memberId)
        : [...current, memberId],
    );
  };

  const allSelected =
    members.length > 0 && members.every(member => selectedMemberIds.includes(member.memberId));

  const toggleSelectAll = () => {
    setSelectedMemberIds(allSelected ? [] : members.map(member => member.memberId));
  };

  const handleConfirmDelete = () => {
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    run(async () => {
      try {
        await memberService.deleteMembersBulk(group.id, selectedMemberIds);
        const count = selectedMemberIds.length;
        setDeleteDialogVisible(false);
        setMode('view');
        setSelectedMemberIds([]);
        showSnackbar(`${count}${SNACKBAR_MEMBER_DELETED_SUFFIX}`);
        load(keyword);
        return true;
      } catch (error) {
        setDeleteDialogVisible(false);
        showSnackbar(toErrorMessage(error));
        return false;
      }
    });
  };

  return (
    <ScreenContainer
      background="secondary"
      snackbar={
        <Snackbar
          visible={snackbar != null}
          title={snackbar?.title ?? ''}
          description={snackbar?.description}
          onClose={() => setSnackbar(null)}
        />
      }
    >
      <AppBar
        type="sub"
        title={MEMBER_MANAGE_TITLE}
        onBackPress={handleBack}
        rightIcons={
          viewerIsOwner && mode === 'view'
            ? [{ icon: MENU_ICON, onPress: () => setMoreMenuVisible(true) }]
            : []
        }
      />

      <View style={styles.content}>
        <SearchField
          value={keyword}
          onChangeText={setKeyword}
          placeholder={MEMBER_MANAGE_SEARCH_PLACEHOLDER}
          variant="outline"
          onClear={() => setKeyword('')}
        />

        {loadState === 'loading' && (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{MEMBER_MANAGE_LOADING}</Text>
          </View>
        )}

        {loadState === 'error' && (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{loadErrorMessage}</Text>
            <Button
              label={MEMBER_MANAGE_RETRY_LABEL}
              onPress={() => load(keyword)}
              hierarchy="secondary"
              style={{ alignSelf: 'center' }}
            />
          </View>
        )}

        {loadState === 'ready' && (
          <>
            {mode === 'view' && (
              <View style={styles.countSection}>
                <CountRow text={`${members.length}${MEMBER_MANAGE_COUNT_SUFFIX}`} />
                <Divider />
              </View>
            )}

            {members.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  {keyword.trim() ? MEMBER_MANAGE_SEARCH_EMPTY : MEMBER_MANAGE_EMPTY}
                </Text>
              </View>
            ) : mode === 'delete' ? (
              <FlatList
                data={members}
                keyExtractor={item => item.memberId}
                style={styles.deleteList}
                contentContainerStyle={[styles.listContent, styles.deleteListContent]}
                ListHeaderComponent={
                  <>
                    <View style={styles.selectAllRow}>
                      <Pressable style={styles.selectAllToggle} onPress={toggleSelectAll}>
                        <View style={styles.selectAllCheckBox}>
                          <CheckBox checked={allSelected} onToggle={toggleSelectAll} />
                        </View>
                        <Text style={styles.selectAllLabel}>
                          {MEMBER_MANAGE_SELECT_ALL_LABEL}
                        </Text>
                      </Pressable>
                      <Text style={styles.selectAllCount}>
                        {members.length}
                        {MEMBER_MANAGE_SELECT_COUNT_SUFFIX}
                      </Text>
                    </View>
                    <View style={styles.dividerWrapper}>
                      <Divider />
                    </View>
                  </>
                }
                renderItem={({ item }) => (
                  <MemberListItem
                    name={item.name}
                    showAmount={false}
                    selected={selectedMemberIds.includes(item.memberId)}
                    onPress={() => toggleMember(item.memberId)}
                  />
                )}
              />
            ) : (
              <FlatList
                data={members}
                keyExtractor={item => item.memberId}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.row}
                    onPress={() =>
                      navigation.navigate('MemberDetail', { memberId: item.memberId })
                    }
                  >
                    <Text style={styles.rowText}>{item.name}</Text>
                  </Pressable>
                )}
              />
            )}
          </>
        )}
      </View>

      {mode === 'delete' && (
        <View style={styles.footer}>
          <Button
            label={`${selectedMemberIds.length}${MEMBER_MANAGE_DELETE_SUBMIT_SUFFIX}`}
            disabled={selectedMemberIds.length === 0}
            fullWidth
            onPress={() => setDeleteDialogVisible(true)}
          />
        </View>
      )}

      <MemberMoreMenu
        visible={moreMenuVisible}
        onClose={() => setMoreMenuVisible(false)}
        items={[
          { key: 'add', label: MEMBER_MANAGE_ADD_MENU_LABEL },
          { key: 'delete', label: MEMBER_MANAGE_DELETE_MENU_LABEL, destructive: true },
        ]}
        onSelect={handleSelectMoreMenu}
      />

      <MemberAddSheet
        visible={addSheetVisible}
        onClose={() => setAddSheetVisible(false)}
        onPressIndividual={() => {
          setAddSheetVisible(false);
          navigation.navigate('MemberAddIndividual');
        }}
        onPressBulk={() => {
          setAddSheetVisible(false);
          navigation.navigate('MemberAddBulk');
        }}
      />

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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  countSection: {
    marginTop: 16,
    marginHorizontal: -20,
  },
  dividerWrapper: {
    marginTop: 4,
    marginHorizontal: -20,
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
  emptyState: {
    height: 117,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  listContent: {
    paddingBottom: 24,
  },
  deleteList: {
    marginHorizontal: -20,
  },
  deleteListContent: {
    paddingHorizontal: 20,
  },
  row: {
    paddingVertical: 16,
    borderRadius: 8,
  },
  rowText: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
  selectAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 40,
    marginTop: 20,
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
  selectAllLabel: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  selectAllCount: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
});

export default MemberManageScreen;

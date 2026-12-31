import { useCallback, useState, useSyncExternalStore } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { truncateWithEllipsis } from '../../utils/truncateWithEllipsis';
import { formatDateShort } from '../../utils/dueDate';
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import type {
  CompositeNavigationProp,
  RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { FolderTabParamList } from './FolderTabNavigator';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import IconButton from '../../components/Input/Button/IconButton';
import SearchField from '../../components/Input/Search/SearchField';
import FolderItem, {
  FOLDER_GRID_COLUMNS,
  FOLDER_GRID_COLUMN_GAP,
} from '../../components/Data Display/Folder/FolderItem';
import Button from '../../components/Input/Button/Button';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import { setPendingSnackbar, takePendingSnackbar } from '../../utils/pendingSnackbar';
import FolderMoreMenu from './FolderMoreMenu';
import NewItemSheet from './NewItemSheet';
import type { MenuItem } from '../../components/Navigation/Menu/Menu';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { getActiveGroup } from '../../types/group';
import { getChildFolders, mergeFolderListItems } from '../../utils/folderTree';
import {
  getFolderViewMode,
  setFolderViewMode,
  subscribeFolderViewMode,
} from '../../utils/folderViewMode';
import type { FolderListItem } from '../../utils/folderTree';
import * as folderService from '../../services/folderService';
import * as ledgerService from '../../services/ledgerService';
import * as groupService from '../../services/groupService';
import * as archiveService from '../../services/archiveService';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  NO_ACTIVE_GROUP_MESSAGE,
  getApiErrorMessage,
  getKoreanReason,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  BACKUP_CONFIRM_LABEL,
  BACKUP_DIALOG_DESCRIPTION,
  BACKUP_DIALOG_TITLE,
  BACKUP_TITLE_PLACEHOLDER,
  FOLDER_EMPTY_SUBTITLE,
  FOLDER_EMPTY_TITLE,
  FOLDER_LOADING,
  FOLDER_MENU_BACKUP,
  FOLDER_MENU_BUDGET_LIST,
  FOLDER_MENU_RENAME,
  FOLDER_MENU_SELECT_MOVE,
  FOLDER_MENU_UNLINK,
  FOLDER_NAME_MAX_LENGTH,
  FOLDER_RETRY_LABEL,
  FOLDER_SCREEN_TITLE,
  FOLDER_COUNT_SUFFIX,
  FOLDER_SEARCH_EMPTY_SUBTITLE,
  FOLDER_SEARCH_EMPTY_TITLE,
  FOLDER_SEARCH_PLACEHOLDER,
  NEW_FOLDER_CREATE_LABEL,
  NEW_FOLDER_DIALOG_TITLE,
  NEW_FOLDER_NAME_PLACEHOLDER,
  RENAME_CONFIRM_LABEL,
  RENAME_FOLDER_DIALOG_TITLE,
  RENAME_NAME_PLACEHOLDER,
  SNACKBAR_BACKUP_DONE_DESCRIPTION,
  SNACKBAR_BACKUP_DONE_TITLE,
  SNACKBAR_FOLDER_CREATED_SUFFIX,
  SNACKBAR_FOLDER_RENAMED,
  SNACKBAR_FOLDER_UNLINKED_SUFFIX,
  UNLINK_CONFIRM_LABEL,
  UNLINK_FOLDER_DIALOG_DESCRIPTION,
  UNLINK_FOLDER_DIALOG_TITLE,
  VIEW_TOGGLE_GRID_LABEL,
  VIEW_TOGGLE_LIST_LABEL,
} from '../../constants/folderScreenText';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import { BOTTOM_NAVIGATION_HEIGHT } from '../../components/Navigation/Bottom Navigation/BottomNavigation';
import { useSubmitLock } from '../../hooks/useSubmitLock';

const MENU_ICON = require('../../assets/icons/action/Menu Vertical.png');
const STATISTICS_ICON = require('../../assets/icons/content/Graph.png');
const GRID_ICON = require('../../assets/icons/system/Grid.png');
const LIST_ICON = require('../../assets/icons/system/List.png');
const PLUS_ICON = require('../../assets/icons/action/Plus.png');

type FolderScreenNavigationProp = CompositeNavigationProp<
  NativeStackNavigationProp<FolderTabParamList, 'FolderList'>,
  NativeStackNavigationProp<RootStackParamList>
>;
type FolderScreenRouteProp = RouteProp<FolderTabParamList, 'FolderList'>;

type ActiveDialog =
  | 'newFolder'
  | 'rename'
  | 'unlink'
  | 'backup'
  | null;
type LoadState = 'loading' | 'error' | 'ready';

function FolderScreen() {
  const navigation = useNavigation<FolderScreenNavigationProp>();
  const route = useRoute<FolderScreenRouteProp>();
  const folderId = route.params?.folderId ?? null;
  const folderName = route.params?.folderName;
  const isRoot = folderId === null;

  const viewMode = useSyncExternalStore(subscribeFolderViewMode, getFolderViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<FolderListItem[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);
  const [newItemSheetVisible, setNewItemSheetVisible] = useState(false);
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [dialogInputValue, setDialogInputValue] = useState('');
  const [dialogError, setDialogError] = useState<string | undefined>();
  const { isLocked, run } = useSubmitLock();
  const [snackbar, setSnackbar] = useState<{
    title: string;
    description?: string;
  } | null>(null);

  const toErrorMessage = (error: unknown): string => {
    if (isNetworkError(error)) {
      return API_NETWORK_ERROR_MESSAGE;
    }
    if (error instanceof ApiError) {
      return getApiErrorMessage(error.code, error.message);
    }
    return API_ERROR_DEFAULT_MESSAGE;
  };

  const loadItems = useCallback(async () => {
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
      const [nextTree, allLedgers] = await Promise.all([
        folderService.getFolderTree(group.id),
        folderId
          ? ledgerService.getLedgersInFolder(folderId)
          : ledgerService.getAllLedgersInGroup(group.id),
      ]);
      const ledgers = folderId
        ? allLedgers
        : allLedgers.filter(ledger => ledger.folderId === null);
      const childFolders = getChildFolders(nextTree, folderId);
      setItems(mergeFolderListItems(childFolders, ledgers));
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, [folderId]);

  useFocusEffect(
    useCallback(() => {
      loadItems();
      const pending = takePendingSnackbar();
      if (pending) {
        setSnackbar(pending);
      }
    }, [loadItems]),
  );

  const filteredItems = searchQuery.trim()
    ? items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : items;

  const closeMoreMenu = () => {
    setMoreMenuVisible(false);
  };

  const closeDialog = () => {
    setActiveDialog(null);
    setDialogInputValue('');
    setDialogError(undefined);
  };

  const showSnackbar = (title: string, description?: string) => {
    setSnackbar({ title, description });
  };

  const handlePressItem = (item: FolderListItem) => {
    if (item.kind === 'folder') {
      navigation.push('FolderList', { folderId: item.id, folderName: item.name });
    } else {
      navigation.navigate('LedgerDetail', { ledgerId: item.id });
    }
  };

  const gridListItems: MenuItem[] = [
    { key: 'grid', label: VIEW_TOGGLE_GRID_LABEL, icon: GRID_ICON },
    { key: 'list', label: VIEW_TOGGLE_LIST_LABEL, icon: LIST_ICON },
  ];

  const menuSections: MenuItem[][] = isRoot
    ? [
        [
          { key: 'selectMove', label: FOLDER_MENU_SELECT_MOVE },
          { key: 'budgetList', label: FOLDER_MENU_BUDGET_LIST },
        ],
        gridListItems,
        [{ key: 'backup', label: FOLDER_MENU_BACKUP }],
      ]
    : [
        [
          { key: 'selectMove', label: FOLDER_MENU_SELECT_MOVE },
          { key: 'rename', label: FOLDER_MENU_RENAME },
        ],
        gridListItems,
        [{ key: 'unlink', label: FOLDER_MENU_UNLINK }],
      ];

  const handleSelectMenu = (key: string) => {
    switch (key) {
      case 'selectMove':
        closeMoreMenu();
        navigation.navigate('FolderSelectMove', { folderId });
        break;
      case 'rename':
        closeMoreMenu();
        setDialogInputValue(folderName ?? '');
        setActiveDialog('rename');
        break;
      case 'grid':
        setFolderViewMode('grid');
        closeMoreMenu();
        break;
      case 'list':
        setFolderViewMode('list');
        closeMoreMenu();
        break;
      case 'unlink':
        closeMoreMenu();
        setActiveDialog('unlink');
        break;
      case 'budgetList':
        closeMoreMenu();
        navigation.navigate('FolderBudgetList');
        break;
      case 'backup':
        closeMoreMenu();
        setDialogInputValue('');
        setActiveDialog('backup');
        break;
      default:
        break;
    }
  };

  const handleConfirmDialog = () => {
    const group = getActiveGroup();

    if (activeDialog === 'newFolder') {
      const trimmed = dialogInputValue.trim();
      if (!trimmed || !group) {
        return;
      }
      run(async () => {
        try {
          await folderService.createFolder(group.id, trimmed, folderId);
          closeDialog();
          showSnackbar(`'${trimmed}'${SNACKBAR_FOLDER_CREATED_SUFFIX}`);
          loadItems();
          return true;
        } catch (error) {
          setDialogError(fieldOrGeneralError(error, 'name'));
          return false;
        }
      });
    } else if (activeDialog === 'rename') {
      const trimmed = dialogInputValue.trim();
      if (!trimmed || !folderId) {
        return;
      }
      run(async () => {
        try {
          await folderService.updateFolder(folderId, { name: trimmed });
          closeDialog();
          showSnackbar(SNACKBAR_FOLDER_RENAMED);
          navigation.setParams({ folderId, folderName: trimmed });
          loadItems();
          return true;
        } catch (error) {
          setDialogError(fieldOrGeneralError(error, 'name'));
          return false;
        }
      });
    } else if (activeDialog === 'unlink') {
      if (!folderId) {
        return;
      }
      const name = folderName ?? '';
      run(async () => {
        try {
          await folderService.deleteFolder(folderId);
          closeDialog();
          setPendingSnackbar(`'${name}'${SNACKBAR_FOLDER_UNLINKED_SUFFIX}`);
          navigation.goBack();
          return true;
        } catch (error) {
          closeDialog();
          showSnackbar(toErrorMessage(error));
          return false;
        }
      }, { keepLockedOnSuccess: true });
    } else if (activeDialog === 'backup') {
      const trimmed = dialogInputValue.trim();
      if (!trimmed || !group) {
        return;
      }
      run(async () => {
        try {
          await archiveService.createArchive(group.id, trimmed);
          closeDialog();
          showSnackbar(SNACKBAR_BACKUP_DONE_TITLE, SNACKBAR_BACKUP_DONE_DESCRIPTION);
          loadItems();
          return true;
        } catch (error) {
          setDialogError(fieldOrGeneralError(error, 'title'));
          if (!(error instanceof ApiError)) {
            showSnackbar(toErrorMessage(error));
          }
          return false;
        }
      });
    }
  };

  const fieldOrGeneralError = (error: unknown, field: string): string => {
    if (error instanceof ApiError) {
      const fieldError = error.fieldErrors.find(fe => fe.field === field);
      return getKoreanReason(fieldError?.reason) ?? getApiErrorMessage(error.code, error.message);
    }
    return toErrorMessage(error);
  };

  const dialogConfig = getDialogConfig(activeDialog);

  return (
    <ScreenContainer
      background="primary"
      avoidKeyboard={false}
      aboveTabBar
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
        type={isRoot ? 'titleOnly' : 'sub'}
        title={isRoot ? FOLDER_SCREEN_TITLE : truncateWithEllipsis(folderName ?? '')}
        onBackPress={() => navigation.goBack()}
        rightIcons={[
          { icon: STATISTICS_ICON, onPress: () => navigation.navigate('Statistics') },
          { icon: MENU_ICON, onPress: () => setMoreMenuVisible(true) },
        ]}
      />

      <View style={styles.body}>
        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClear={() => setSearchQuery('')}
          placeholder={FOLDER_SEARCH_PLACEHOLDER}
        />

        {loadState === 'loading' && (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{FOLDER_LOADING}</Text>
          </View>
        )}

        {loadState === 'error' && (
          <View style={styles.stateContainer}>
            <Text style={styles.stateText}>{loadErrorMessage}</Text>
            <Button label={FOLDER_RETRY_LABEL} onPress={loadItems} hierarchy="secondary" style={{ alignSelf: 'center' }} />
          </View>
        )}

        {loadState === 'ready' && (
          <>
            <View style={styles.countRow}>
              <Text style={styles.countText}>{filteredItems.length} {FOLDER_COUNT_SUFFIX}</Text>
              <View style={styles.addButton}>
                <IconButton
                  icon={PLUS_ICON}
                  iconSize={20}
                  iconColor={FOREGROUND_NEUTRAL_NORMAL}
                  onPress={() => setNewItemSheetVisible(true)}
                />
              </View>
            </View>

            {filteredItems.length === 0 ? (
              !isRoot && !searchQuery.trim() ? null : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {searchQuery.trim()
                      ? FOLDER_SEARCH_EMPTY_TITLE
                      : FOLDER_EMPTY_TITLE}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {searchQuery.trim()
                      ? FOLDER_SEARCH_EMPTY_SUBTITLE
                      : FOLDER_EMPTY_SUBTITLE}
                  </Text>
                </View>
              )
            ) : (
              <FlatList
                key={viewMode}
                style={viewMode === 'list' ? styles.listFullWidth : undefined}
                data={filteredItems}
                keyExtractor={item => item.id}
                numColumns={viewMode === 'grid' ? FOLDER_GRID_COLUMNS : 1}
                columnWrapperStyle={
                  viewMode === 'grid' ? styles.gridRow : undefined
                }
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                  <FolderItem
                    kind={item.kind}
                    name={item.name}
                    subtitle={getItemSubtitle(item)}
                    layout={viewMode}
                    hasItems={
                      item.kind === 'folder' ? item.itemCount > 0 : undefined
                    }
                    onPress={() => handlePressItem(item)}
                  />
                )}
              />
            )}
          </>
        )}
      </View>

      <NewItemSheet
        visible={newItemSheetVisible}
        onClose={() => setNewItemSheetVisible(false)}
        onPressNewLedger={() => {
          setNewItemSheetVisible(false);
          navigation.navigate('LedgerCreate', { parentId: folderId });
        }}
        onPressNewFolder={() => {
          setNewItemSheetVisible(false);
          setDialogInputValue('');
          setActiveDialog('newFolder');
        }}
      />

      <FolderMoreMenu
        visible={moreMenuVisible}
        onClose={closeMoreMenu}
        sections={menuSections}
        showIcon
        onSelect={handleSelectMenu}
      />

      <Dialog
        visible={activeDialog !== null}
        title={dialogConfig.title}
        description={dialogConfig.description}
        showTextField={dialogConfig.showTextField}
        textFieldValue={dialogInputValue}
        onChangeTextField={text => {
          setDialogInputValue(text);
          setDialogError(undefined);
        }}
        textFieldPlaceholder={dialogConfig.placeholder}
        textFieldMaxLength={dialogConfig.showTextField ? FOLDER_NAME_MAX_LENGTH : undefined}
        textFieldError={dialogError}
        confirmLabel={dialogConfig.confirmLabel}
        destructive={activeDialog === 'unlink'}
        confirmDisabled={isLocked}
        onCancel={closeDialog}
        onConfirm={handleConfirmDialog}
      />
    </ScreenContainer>
  );
}

function getItemSubtitle(item: FolderListItem): string {
  if (item.kind === 'folder') {
    return `${item.itemCount}개의 항목`;
  }
  return formatDateShort(item.createdAt);
}

function getDialogConfig(activeDialog: ActiveDialog) {
  switch (activeDialog) {
    case 'newFolder':
      return {
        title: NEW_FOLDER_DIALOG_TITLE,
        description: undefined,
        showTextField: true,
        placeholder: NEW_FOLDER_NAME_PLACEHOLDER,
        confirmLabel: NEW_FOLDER_CREATE_LABEL,
      };
    case 'rename':
      return {
        title: RENAME_FOLDER_DIALOG_TITLE,
        description: undefined,
        showTextField: true,
        placeholder: RENAME_NAME_PLACEHOLDER,
        confirmLabel: RENAME_CONFIRM_LABEL,
      };
    case 'unlink':
      return {
        title: UNLINK_FOLDER_DIALOG_TITLE,
        description: UNLINK_FOLDER_DIALOG_DESCRIPTION,
        showTextField: false,
        placeholder: undefined,
        confirmLabel: UNLINK_CONFIRM_LABEL,
      };
    case 'backup':
      return {
        title: BACKUP_DIALOG_TITLE,
        description: BACKUP_DIALOG_DESCRIPTION,
        showTextField: true,
        placeholder: BACKUP_TITLE_PLACEHOLDER,
        confirmLabel: BACKUP_CONFIRM_LABEL,
      };
    default:
      return {
        title: '',
        description: undefined,
        showTextField: false,
        placeholder: undefined,
        confirmLabel: undefined,
      };
  }
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingTop: 8,
    paddingHorizontal: 20,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 39,
    marginTop: 2,
    marginBottom: 3,
  },
  addButton: {
    marginRight: -8,
  },
  countText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  listFullWidth: {
    marginHorizontal: -20,
  },
  listContent: {
    paddingBottom: BOTTOM_NAVIGATION_HEIGHT + 24,
  },
  gridRow: {
    justifyContent: 'flex-start',
    gap: FOLDER_GRID_COLUMN_GAP,
    marginBottom: 4,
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
    flex: 1,
    alignItems: 'center',
    paddingTop: 56,
  },
  emptyTitle: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  emptySubtitle: {
    marginTop: 8,
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default FolderScreen;

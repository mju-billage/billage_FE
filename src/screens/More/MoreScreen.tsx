import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { MainTabParamList } from '../../navigation/MainTabNavigator';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import IconButton from '../../components/Input/Button/IconButton';
import CardBase from '../../components/Data Display/Card/CardBase';
import AvatarList from '../../components/Data Display/Avatar/AvatarList';
import ToolsMenu from '../../components/Navigation/Menu/ToolsMenu';
import Button from '../../components/Input/Button/Button';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import GroupSwitcherMenu from '../GroupManager/GroupSwitcherMenu';
import { getActiveGroup, setActiveGroup } from '../../types/group';
import type { GroupMembership } from '../../types/groupMembership';
import * as groupService from '../../services/groupService';
import * as groupMembershipService from '../../services/groupMembershipService';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
  toUserErrorMessage,
} from '../../constants/apiErrorMessages';
import { ApiError } from '../../services/apiClient';
import {
  MORE_EMPTY_ADD_LABEL,
  MORE_EMPTY_MESSAGE,
  MORE_LOADING,
  MORE_MEMBER_CARD_TITLE,
  MORE_MEMBER_CARD_VIEW_ALL,
  MORE_MENU_ARCHIVE,
  MORE_MENU_GROUP_MANAGE,
  MORE_MENU_RECEIPT_ALBUM,
  MORE_MENU_REPORT,
  MORE_MENU_STATISTICS,
  MORE_RETRY_LABEL,
  SNACKBAR_GROUP_SWITCHED_PREFIX,
  SNACKBAR_GROUP_SWITCHED_SUFFIX,
  MORE_ADMINS_LOAD_FAILED,
} from '../../constants/groupManagerScreenText';
import { SETTINGS_TITLE } from '../../constants/settingsScreenText';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import { BOTTOM_NAVIGATION_HEIGHT } from '../../components/Navigation/Bottom Navigation/BottomNavigation';

type LoadState = 'loading' | 'error' | 'ready';
type MoreRouteProp = RouteProp<MainTabParamList, 'More'>;

const CHEVRON_DOWN_ICON = require('../../assets/icons/nav/Chevron Down.png');
const CHEVRON_RIGHT_ICON = require('../../assets/icons/nav/Chevron Right.png');
const GROUP_ICON = require('../../assets/icons/user/Group.png');
const REPORT_ICON = require('../../assets/icons/content/Report.png');
const ALBUM_ICON = require('../../assets/icons/content/Image.png');
const STATISTICS_ICON = require('../../assets/icons/content/Graph.png');
const ARCHIVE_ICON = require('../../assets/icons/action/Backup.png');
const SETTING_ICON = require('../../assets/icons/system/Setting.png');

type MoreScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

function MoreScreen() {
  const navigation = useNavigation<MoreScreenNavigationProp>();
  const route = useRoute<MoreRouteProp>();
  const [group, setGroup] = useState(getActiveGroup());
  const [admins, setAdmins] = useState<GroupMembership[]>([]);
  const [switcherVisible, setSwitcherVisible] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [switchSnackbarMessage, setSwitchSnackbarMessage] = useState<
    string | null
  >(null);

  const loadGroups = useCallback(async () => {
    setLoadState('loading');
    try {
      await groupService.getMyGroups();
      const activeGroup = getActiveGroup();
      setGroup(activeGroup);
      try {
        setAdmins(
          activeGroup ? await groupMembershipService.getMemberships(activeGroup.id) : [],
        );
      } catch (adminError) {
        setAdmins([]);
        setSwitchSnackbarMessage(
          toUserErrorMessage(adminError, MORE_ADMINS_LOAD_FAILED),
        );
      }
      setLoadState('ready');
    } catch (error) {
      setErrorMessage(
        isNetworkError(error)
          ? API_NETWORK_ERROR_MESSAGE
          : error instanceof ApiError
          ? getApiErrorMessage(error.code, error.message)
          : API_ERROR_DEFAULT_MESSAGE,
      );
      setLoadState('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGroups();
    }, [loadGroups]),
  );

  useEffect(() => {
    if (route.params?.snackbarMessage) {
      setSwitchSnackbarMessage(route.params.snackbarMessage);
      navigation.setParams({ snackbarMessage: undefined });
    }
  }, [route.params?.snackbarMessage, navigation]);

  if (loadState === 'loading') {
    return (
      <ScreenContainer background="primary" edges={['top']} avoidKeyboard={false}>
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{MORE_LOADING}</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (loadState === 'error') {
    return (
      <ScreenContainer background="primary" edges={['top']} avoidKeyboard={false}>
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{errorMessage}</Text>
          <Button label={MORE_RETRY_LABEL} onPress={loadGroups} hierarchy="secondary" style={{ alignSelf: 'center' }} />
        </View>
      </ScreenContainer>
    );
  }

  if (!group) {
    return (
      <ScreenContainer background="primary" edges={['top']} avoidKeyboard={false}>
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{MORE_EMPTY_MESSAGE}</Text>
          <Button
            label={MORE_EMPTY_ADD_LABEL}
            onPress={() => navigation.navigate('AllGroups')}
            style={styles.stateButton}
          />
        </View>
      </ScreenContainer>
    );
  }

  const adminAvatars = [...admins]
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    .map(item => ({
      id: item.membershipId,
      name: item.name,
      imageUri: item.profileImageUrl ?? undefined,
    }));

  return (
    <ScreenContainer
      background="primary"
      edges={['top']}
      avoidKeyboard={false}
      aboveTabBar
      snackbar={
        <Snackbar
          visible={switchSnackbarMessage != null}
          title={switchSnackbarMessage ?? ''}
          onClose={() => setSwitchSnackbarMessage(null)}
        />
      }
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerRow}>
          <Pressable
            style={styles.groupNameRow}
            onPress={() => setSwitcherVisible(true)}
          >
            <Text style={styles.groupName}>{group.name}</Text>
            <Image
              source={CHEVRON_DOWN_ICON}
              style={[styles.chevronIcon, switcherVisible && styles.chevronIconFlipped]}
            />
          </Pressable>
          <IconButton
            icon={SETTING_ICON}
            onPress={() => navigation.navigate('Settings')}
            accessibilityLabel={SETTINGS_TITLE}
          />
        </View>

        <CardBase style={styles.memberCard}>
          <View style={styles.memberCardHeader}>
            <Text style={styles.memberCardTitle}>{MORE_MEMBER_CARD_TITLE}</Text>
            <Pressable
              style={styles.viewAllRow}
              onPress={() => navigation.navigate('GroupManager')}
            >
              <Text style={styles.viewAllText}>{MORE_MEMBER_CARD_VIEW_ALL}</Text>
              <Image source={CHEVRON_RIGHT_ICON} style={styles.viewAllChevron} />
            </Pressable>
          </View>
          <AvatarList members={adminAvatars} maxVisible={4} />
        </CardBase>

        <CardBase style={[styles.menuCard, styles.singleRowCard]}>
          <ToolsMenu
            showTitle={false}
            flush
            sections={[
              {
                items: [
                  {
                    key: 'groupManage',
                    icon: GROUP_ICON,
                    label: MORE_MENU_GROUP_MANAGE,
                    onPress: () => navigation.navigate('GroupManage'),
                  },
                ],
              },
            ]}
          />
        </CardBase>

        <CardBase style={styles.menuCard}>
          <ToolsMenu
            showTitle={false}
            flush
            sections={[
              {
                items: [
                  {
                    key: 'report',
                    icon: REPORT_ICON,
                    label: MORE_MENU_REPORT,
                    onPress: () => navigation.navigate('ReportMain'),
                  },
                  {
                    key: 'album',
                    icon: ALBUM_ICON,
                    label: MORE_MENU_RECEIPT_ALBUM,
                    onPress: () => navigation.navigate('ReceiptAlbum'),
                  },
                  {
                    key: 'statistics',
                    icon: STATISTICS_ICON,
                    label: MORE_MENU_STATISTICS,
                    onPress: () => navigation.navigate('Statistics'),
                  },
                  {
                    key: 'archive',
                    icon: ARCHIVE_ICON,
                    label: MORE_MENU_ARCHIVE,
                    onPress: () => navigation.navigate('Archive'),
                  },
                ],
              },
            ]}
          />
        </CardBase>
      </ScrollView>

      <GroupSwitcherMenu
        visible={switcherVisible}
        onClose={() => setSwitcherVisible(false)}
        onSelectGroup={async groupId => {
          setActiveGroup(groupId);
          const nextGroup = getActiveGroup();
          setSwitcherVisible(false);
          // 관리자 정보가 다 받아진 뒤에 이동한다 — 먼저 이동하고 백그라운드에서 갱신하면
          // 화면 전환 중 포커스가 빠지면서 갱신이 적용 안 된 채로 남는 경우가 있었다.
          await loadGroups();
          if (nextGroup) {
            setSwitchSnackbarMessage(
              `${SNACKBAR_GROUP_SWITCHED_PREFIX}${nextGroup.name}${SNACKBAR_GROUP_SWITCHED_SUFFIX}`,
            );
          }
          navigation.navigate('Main', { screen: 'Home' });
        }}
        onPressAllGroups={() => {
          setSwitcherVisible(false);
          navigation.navigate('AllGroups');
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: BOTTOM_NAVIGATION_HEIGHT + 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    marginBottom: 16,
  },
  groupNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  groupName: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
  },
  chevronIcon: {
    width: 24,
    height: 24,
    tintColor: FOREGROUND_PRIMARY,
  },
  chevronIconFlipped: {
    transform: [{ rotate: '180deg' }],
  },
  memberCard: {
    gap: 12,
  },
  memberCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberCardTitle: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  viewAllRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewAllText: {
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  viewAllChevron: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  menuCard: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 0,
  },
  singleRowCard: {
    paddingVertical: 0,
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
  stateButton: {
    alignSelf: 'center',
  },
});

export default MoreScreen;

import { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Config from 'react-native-config';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import CardBase from '../../components/Data Display/Card/CardBase';
import Avatar from '../../components/Data Display/Avatar/Avatar';
import GraphicIcon from '../../components/Data Display/Graphic Icon/GraphicIcon';
import Button from '../../components/Input/Button/Button';
import ToolsMenu from '../../components/Navigation/Menu/ToolsMenu';
import * as authService from '../../services/authService';
import type { AuthUserResponse } from '../../services/authService';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  SETTINGS_APP_VERSION_LABEL,
  SETTINGS_INQUIRY_LABEL,
  SETTINGS_LOADING,
  SETTINGS_NOTICE_LABEL,
  SETTINGS_NOTIFICATION_LABEL,
  SETTINGS_RETRY_LABEL,
  SETTINGS_SUPPORT_SECTION_TITLE,
  SETTINGS_TERMS_LABEL,
  SETTINGS_TITLE,
} from '../../constants/settingsScreenText';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
const { version: PACKAGE_VERSION } = require('../../../package.json');
// 안드로이드는 빌드의 versionName 을 그대로 보여준다. 값이 없을 때만 package.json 으로 대신한다.
const APP_VERSION: string = Config.VERSION_NAME || PACKAGE_VERSION;

const BELL_ICON = require('../../assets/icons/communication/Bell.png');
const CHEVRON_RIGHT_ICON = require('../../assets/icons/nav/Chevron Right.png');
const NOTICE_ICON = require('../../assets/icons/communication/Notice.png');
const INQUIRY_ICON = require('../../assets/icons/communication/Contact.png');
const TERMS_ICON = require('../../assets/icons/user/Privacy Policy.png');
const VERSION_ICON = require('../../assets/icons/system/Version.png');

type SettingsNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Settings'
>;

type LoadState = 'loading' | 'error' | 'ready';

function SettingsScreen() {
  const navigation = useNavigation<SettingsNavigationProp>();
  const [profile, setProfile] = useState<AuthUserResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      const result = await authService.getCurrentUser();
      setProfile(result);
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
      load();
    }, [load]),
  );

  return (
    <ScreenContainer background="primary">
      <AppBar
        type="sub"
        title={SETTINGS_TITLE}
        onBackPress={() => navigation.goBack()}
      />

      {loadState === 'loading' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{SETTINGS_LOADING}</Text>
        </View>
      )}

      {loadState === 'error' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{errorMessage}</Text>
          <Button
            label={SETTINGS_RETRY_LABEL}
            onPress={load}
            hierarchy="secondary"
            style={{ alignSelf: 'center' }}
          />
        </View>
      )}

      {loadState === 'ready' && profile && (
        <View style={styles.content}>
          <CardBase
            onPress={() => navigation.navigate('MyProfile')}
            style={styles.profileRow}
          >
            {profile.profileImageUrl ? (
              <Avatar type="image" imageUri={profile.profileImageUrl} size="lg" />
            ) : (
              <Avatar type="icon" style="neutral" size="lg" />
            )}
            <View style={styles.profileTextColumn}>
              <Text style={styles.profileName}>{profile.name}</Text>
              {profile.email ? (
                <Text style={styles.profileEmail}>{profile.email}</Text>
              ) : null}
            </View>
          </CardBase>

          <CardBase
            onPress={() => navigation.navigate('NotificationSettings')}
            style={styles.notificationCard}
          >
            <View style={styles.menuRow}>
              <GraphicIcon icon={BELL_ICON} />
              <Text style={styles.menuLabel}>{SETTINGS_NOTIFICATION_LABEL}</Text>
              <Image source={CHEVRON_RIGHT_ICON} style={styles.menuChevron} />
            </View>
          </CardBase>

          <CardBase style={styles.supportCard}>
            <ToolsMenu
              flush
              sections={[
                {
                  title: SETTINGS_SUPPORT_SECTION_TITLE,
                  items: [
                    {
                      key: 'notice',
                      icon: NOTICE_ICON,
                      label: SETTINGS_NOTICE_LABEL,
                      onPress: () => navigation.navigate('NoticeList'),
                    },
                    {
                      key: 'inquiry',
                      icon: INQUIRY_ICON,
                      label: SETTINGS_INQUIRY_LABEL,
                      onPress: () => navigation.navigate('Inquiry'),
                    },
                    {
                      key: 'terms',
                      icon: TERMS_ICON,
                      label: SETTINGS_TERMS_LABEL,
                      onPress: () => navigation.navigate('Terms'),
                    },
                    {
                      key: 'version',
                      icon: VERSION_ICON,
                      label: SETTINGS_APP_VERSION_LABEL,
                      tag: `v${APP_VERSION}`,
                      showChevron: false,
                      onPress: () => {},
                    },
                  ],
                },
              ]}
            />
          </CardBase>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileTextColumn: {
    gap: 6,
  },
  profileName: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
  },
  profileEmail: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  notificationCard: {
    paddingVertical: 12,
  },
  supportCard: {
    paddingVertical: 10,
    paddingHorizontal: 0,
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

export default SettingsScreen;

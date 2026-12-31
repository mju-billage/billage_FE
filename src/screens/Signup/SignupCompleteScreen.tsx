import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import BackButton from '../../components/Navigation/App bar/BackButton';
import Button from '../../components/Input/Button/Button';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import JoinGroupSheet from '../GroupManager/JoinGroupSheet';
import * as authService from '../../services/authService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { FOREGROUND_NEUTRAL_SUBTLE, FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import {
  SIGNUP_COMPLETE_TITLE,
  SIGNUP_COMPLETE_SUBTITLE,
  SIGNUP_COMPLETE_CREATE_GROUP_LABEL,
  SIGNUP_COMPLETE_JOIN_WITH_CODE_LABEL,
} from '../../constants/signupCompleteScreenText';
import {
  GROUP_ONBOARDING_SUBTITLE,
  GROUP_ONBOARDING_TITLE,
} from '../../constants/postLoginScreenText';

type SignupCompleteNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'SignupComplete' | 'GroupOnboarding'
>;
type SignupCompleteRouteProp = RouteProp<
  RootStackParamList,
  'SignupComplete' | 'GroupOnboarding'
>;

function SignupCompleteScreen() {
  const navigation = useNavigation<SignupCompleteNavigationProp>();
  const route = useRoute<SignupCompleteRouteProp>();
  const isOnboarding = route.name === 'GroupOnboarding';
  const [joinSheetVisible, setJoinSheetVisible] = useState(false);
  const { run: runLogout } = useSubmitLock();

  const handleLogout = useCallback(() => {
    runLogout(async () => {
      await authService.logout().catch(() => undefined);
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      return true;
    }, { keepLockedOnSuccess: true });
  }, [navigation, runLogout]);

  useFocusEffect(
    useCallback(() => {
      if (isOnboarding) {
        return undefined;
      }
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleLogout();
          return true;
        },
      );
      return () => subscription.remove();
    }, [isOnboarding, handleLogout]),
  );

  const handleCreateGroup = () => {
    navigation.navigate('GroupCreate');
  };

  const handleJoinWithCode = () => {
    setJoinSheetVisible(true);
  };

  return (
    <ScreenContainer background="secondary" edges={['top', 'bottom']} style={styles.container}>
      <View style={styles.backRow}>
        <BackButton onPress={handleLogout} />
      </View>
      <Text style={styles.title}>
        {isOnboarding ? GROUP_ONBOARDING_TITLE : SIGNUP_COMPLETE_TITLE}
      </Text>
      <Text style={styles.subtitle}>
        {isOnboarding ? GROUP_ONBOARDING_SUBTITLE : SIGNUP_COMPLETE_SUBTITLE}
      </Text>

      <View style={styles.footer}>
        <Button
          label={SIGNUP_COMPLETE_CREATE_GROUP_LABEL}
          onPress={handleCreateGroup}
          fullWidth
        />
        <View style={styles.buttonGap} />
        <Button
          label={SIGNUP_COMPLETE_JOIN_WITH_CODE_LABEL}
          onPress={handleJoinWithCode}
          hierarchy="tertiary"
          fullWidth
        />
      </View>

      <JoinGroupSheet
        visible={joinSheetVisible}
        onClose={() => setJoinSheetVisible(false)}
        onJoined={() => {
          setJoinSheetVisible(false);
          navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  backRow: {
    marginBottom: 48,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: FOREGROUND_PRIMARY,
    marginBottom: 8,
  },
  subtitle: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_NEUTRAL_SUBTLE,
    marginBottom: 32,
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: 24,
  },
  buttonGap: {
    height: 8,
  },
});

export default SignupCompleteScreen;

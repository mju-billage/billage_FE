import { useCallback, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/RootNavigator';
import TextField from '../components/Input/Text Field/TextField';
import Button from '../components/Input/Button/Button';
import TextButton from '../components/Input/Button/TextButton';
import Snackbar from '../components/Feedback/Snackbar/Snackbar';
import ScreenContainer from '../components/Layout/ScreenContainer';
import { FOREGROUND_NEUTRAL_NORMAL } from '../constants/colors';
import { SocialProfile, SocialType } from '../types/social';
import { ApiError } from '../services/apiClient';
import * as authService from '../services/authService';
import { SocialAuthParseError } from '../services/authService';
import { useSubmitLock } from '../hooks/useSubmitLock';
import * as socialAuthService from '../services/socialAuthService';
import {
  getApiErrorMessage,
  isNetworkError,
  toUserErrorMessage,
} from '../constants/apiErrorMessages';
import {
  LOGIN_EMAIL_PLACEHOLDER,
  LOGIN_PASSWORD_PLACEHOLDER,
  LOGIN_SUBMIT_LABEL,
  LOGIN_FIND_PASSWORD_LABEL,
  LOGIN_GO_TO_SIGNUP_LABEL,
  LOGIN_INVALID_CREDENTIALS_ERROR,
  LOGIN_EMAIL_FORMAT_ERROR,
  LOGIN_USER_NOT_FOUND_ERROR,
  LOGIN_INVALID_PASSWORD_ERROR,
  LOGIN_GENERIC_ERROR,
  LOGIN_SOCIAL_SDK_ERROR,
  LOGIN_SOCIAL_NETWORK_ERROR,
  LOGIN_SOCIAL_PARSE_ERROR,
} from '../constants/loginScreenText';
import { isValidEmail } from '../utils/validators';

type LoginNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Login'
>;
type LoginRouteProp = RouteProp<RootStackParamList, 'Login'>;

const LOGO_SYMBOL = require('../assets/images/Billage_simbol_big.png');
const LOGO_WORDMARK = require('../assets/images/Billage_logo.png');

const SOCIAL_CIRCLE_SIZE = 40;

const SOCIAL_ICON_BY_TYPE: Record<SocialType, ImageSourcePropType> = {
  Kakao: require('../assets/images/KaKao.png'),
  Naver: require('../assets/images/Naver.png'),
  Google: require('../assets/images/Google.png'),
};

const SOCIAL_ACCESSIBILITY_LABEL_BY_TYPE: Record<SocialType, string> = {
  Kakao: '카카오로 로그인',
  Naver: '네이버로 로그인',
  Google: '구글로 로그인',
};

function SocialLoginBadge({
  type,
  onPress,
  disabled = false,
}: {
  type: SocialType;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        socialBadgeStyles.circle,
        pressed && !disabled && socialBadgeStyles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={SOCIAL_ACCESSIBILITY_LABEL_BY_TYPE[type]}
    >
      <Image
        source={SOCIAL_ICON_BY_TYPE[type]}
        style={socialBadgeStyles.icon}
        resizeMode="contain"
      />
    </Pressable>
  );
}

const socialBadgeStyles = StyleSheet.create({
  circle: {
    width: SOCIAL_CIRCLE_SIZE,
    height: SOCIAL_CIRCLE_SIZE,
  },
  icon: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.5,
  },
});

function LoginScreen() {
  const navigation = useNavigation<LoginNavigationProp>();
  const route = useRoute<LoginRouteProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | undefined>();
  const [emailError, setEmailError] = useState<string | undefined>();
  const { isLocked: isSubmitting, run } = useSubmitLock();
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (route.params?.snackbarMessage) {
        const message = route.params.snackbarMessage;
        setSnackbarMessage(message);
        navigation.setParams({ snackbarMessage: undefined });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route.params?.snackbarMessage]),
  );

  const goToMain = () => {
    navigation.reset({ index: 0, routes: [{ name: 'PostLogin' }] });
  };

  const performLogin = (credentials: authService.LoginRequest) => {
    setLoginError(undefined);
    setEmailError(undefined);
    run(async () => {
      try {
        await authService.login(credentials);
        goToMain();
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.code === 'USER_NOT_FOUND') {
          setEmailError(LOGIN_USER_NOT_FOUND_ERROR);
        } else if (error instanceof ApiError && error.code === 'INVALID_PASSWORD') {
          setLoginError(LOGIN_INVALID_PASSWORD_ERROR);
        } else if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
          setLoginError(LOGIN_INVALID_CREDENTIALS_ERROR);
        } else {
          setLoginError(toUserErrorMessage(error, LOGIN_GENERIC_ERROR));
        }
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  const handleLogin = () => {
    if (!isValidEmail(email)) {
      setLoginError(undefined);
      setEmailError(LOGIN_EMAIL_FORMAT_ERROR);
      return;
    }
    performLogin({ email, password });
  };

  const handleSocialLogin = (provider: SocialType) => {
    setLoginError(undefined);
    setEmailError(undefined);
    run(async () => {
      let profile: SocialProfile | null;
      try {
        profile = await getSocialProfile(provider);
      } catch (error) {
        console.warn('[SocialLogin][SDK] getSocialProfile 실패', provider, error);
        setLoginError(LOGIN_SOCIAL_SDK_ERROR);
        return false;
      }
      if (!profile) {
        return false;
      }

      try {
        await authService.socialLogin({
          provider: profile.provider,
          providerToken: profile.providerToken,
        });
        goToMain();
        return true;
      } catch (error) {
        console.warn('[SocialLogin][API] socialLogin 실패', provider, error);
        if (error instanceof ApiError && error.code === 'SOCIAL_MEMBER_NOT_FOUND') {
          navigation.navigate('TermsAgreement', { socialProfile: profile });
          return true;
        } else if (error instanceof SocialAuthParseError) {
          setLoginError(LOGIN_SOCIAL_PARSE_ERROR);
        } else if (error instanceof ApiError) {
          setLoginError(getApiErrorMessage(error.code, error.message));
        } else if (isNetworkError(error)) {
          setLoginError(LOGIN_SOCIAL_NETWORK_ERROR);
        } else {
          setLoginError(LOGIN_GENERIC_ERROR);
        }
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  const getSocialProfile = (
    provider: SocialType,
  ): Promise<SocialProfile | null> => {
    if (provider === 'Kakao') {
      return socialAuthService.loginWithKakao();
    }
    if (provider === 'Naver') {
      return socialAuthService.loginWithNaver();
    }
    return socialAuthService.loginWithGoogle();
  };

  const handleFindPassword = () => {
    navigation.navigate('PasswordReset');
  };

  const handleGoToSignup = () => {
    navigation.navigate('TermsAgreement');
  };

  return (
    <ScreenContainer
      background="secondary"
      edges={['top', 'bottom']}
      style={styles.container}
      snackbar={
        <Snackbar
          visible={snackbarMessage != null}
          title={snackbarMessage ?? ''}
          onClose={() => setSnackbarMessage(null)}
        />
      }
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoRow}>
          <Image source={LOGO_SYMBOL} style={styles.logoSymbol} resizeMode="contain" />
          <Image source={LOGO_WORDMARK} style={styles.logoWordmark} resizeMode="contain" />
        </View>

        <View style={styles.form}>
          <TextField
            value={email}
            onChangeText={text => {
              setEmail(text);
              setEmailError(undefined);
            }}
            onClear={() => {
              setEmail('');
              setEmailError(undefined);
            }}
            placeholder={LOGIN_EMAIL_PLACEHOLDER}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            error={emailError}
            containerStyle={styles.emailField}
          />
          <TextField
            value={password}
            onChangeText={text => {
              setPassword(text);
              setLoginError(undefined);
            }}
            onClear={() => {
              setPassword('');
              setLoginError(undefined);
            }}
            placeholder={LOGIN_PASSWORD_PLACEHOLDER}
            autoCorrect={false}
            secureToggle
            error={loginError}
            containerStyle={styles.passwordField}
          />
        </View>
        <Button
          label={LOGIN_SUBMIT_LABEL}
          onPress={handleLogin}
          disabled={isSubmitting || !email.trim() || !password.trim()}
          fullWidth
        />
        <View style={styles.linkRow}>
          <TextButton
            label={LOGIN_FIND_PASSWORD_LABEL}
            onPress={handleFindPassword}
            hierarchy="tertiary"
            size="caption"
            color={FOREGROUND_NEUTRAL_NORMAL}
            underline
          />
          <TextButton
            label={LOGIN_GO_TO_SIGNUP_LABEL}
            onPress={handleGoToSignup}
            hierarchy="tertiary"
            size="caption"
            color={FOREGROUND_NEUTRAL_NORMAL}
            underline
          />
        </View>

        <View style={styles.socialRow}>
          <SocialLoginBadge
            type="Kakao"
            onPress={() => handleSocialLogin('Kakao')}
            disabled={isSubmitting}
          />
          {/* 네이버 로그인: Play 스토어 미등록 상태라 네이버 쪽에서 동작 안 함 — 등록 후 복구 */}
          <SocialLoginBadge
            type="Google"
            onPress={() => handleSocialLogin('Google')}
            disabled={isSubmitting}
          />
        </View>

      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 88,
    paddingHorizontal: 20,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    height: 34,
    marginBottom: 32,
  },
  logoSymbol: {
    width: 29,
    height: 28,
  },
  logoWordmark: {
    width: 92,
    height: 27,
  },
  form: {
    width: '100%',
    marginBottom: 32,
  },
  // 입력칸 48 + 16 = 다음 칸까지 64
  emailField: {
    marginBottom: 16,
  },
  passwordField: {
    marginBottom: 0,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 28,
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 28,
  },
});

export default LoginScreen;

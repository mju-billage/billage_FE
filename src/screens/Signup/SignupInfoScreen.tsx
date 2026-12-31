import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import BackButton from '../../components/Navigation/App bar/BackButton';
import TextField from '../../components/Input/Text Field/TextField';
import Button from '../../components/Input/Button/Button';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import * as authService from '../../services/authService';
import { ApiError } from '../../services/apiClient';
import {
  getApiErrorMessage,
  getKoreanReason,
  toUserErrorMessage,
} from '../../constants/apiErrorMessages';
import { EMAIL_VERIFICATION_SEND_FAILED_ERROR } from '../../constants/emailVerificationScreenText';
import { isValidEmail, isValidPassword } from '../../utils/validators';
import { FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import {
  SIGNUP_INFO_TITLE,
  SIGNUP_NAME_LABEL,
  SIGNUP_NAME_PLACEHOLDER,
  SIGNUP_NAME_HELPER,
  SIGNUP_NAME_MAX_LENGTH,
  SIGNUP_NAME_TOO_LONG_ERROR,
  SIGNUP_EMAIL_LABEL,
  SIGNUP_EMAIL_PLACEHOLDER,
  SIGNUP_EMAIL_FORMAT_ERROR,
  SIGNUP_EMAIL_ALREADY_EXISTS_ERROR,
  SIGNUP_PASSWORD_LABEL,
  SIGNUP_PASSWORD_PLACEHOLDER,
  SIGNUP_PASSWORD_HELPER,
  SIGNUP_PASSWORD_CONFIRM_LABEL,
  SIGNUP_PASSWORD_MISMATCH_ERROR,
} from '../../constants/signupInfoText';
import { NEXT_BUTTON_LABEL } from '../../constants/commonText';

type SignupInfoNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'SignupInfo'
>;
type SignupInfoRouteProp = RouteProp<RootStackParamList, 'SignupInfo'>;

// 포커스된 입력칸 아래의 밑줄·도움말 한 줄까지 키보드 위로 올라오게 하는 여백
const KEYBOARD_BOTTOM_OFFSET = 44;

function SignupInfoScreen() {
  const navigation = useNavigation<SignupInfoNavigationProp>();
  const route = useRoute<SignupInfoRouteProp>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false });
  const touch = (field: keyof typeof touched) => setTouched(prev => ({ ...prev, [field]: true }));
  const [emailServerError, setEmailServerError] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const sendingRef = useRef(false);

  const showSnackbar = (message: string) => {
    // 키보드가 화면을 줄이지 않아서, 열려 있으면 스낵바가 가려진다
    Keyboard.dismiss();
    setSnackbarMessage(message);
  };

  const emailError =
    touched.email && email.length > 0 && !isValidEmail(email)
      ? SIGNUP_EMAIL_FORMAT_ERROR
      : emailServerError;
  const passwordError =
    touched.password && password.length > 0 && !isValidPassword(password)
      ? SIGNUP_PASSWORD_HELPER
      : undefined;
  const confirmError =
    touched.confirm && password.length > 0 && passwordConfirm.length > 0 && passwordConfirm !== password
      ? SIGNUP_PASSWORD_MISMATCH_ERROR
      : undefined;

  const isNameTooLong = name.length > SIGNUP_NAME_MAX_LENGTH;

  const canProceed =
    name.length > 0 &&
    !isNameTooLong &&
    isValidEmail(email) &&
    isValidPassword(password) &&
    passwordConfirm === password &&
    !emailServerError;

  const handleNext = async () => {
    if (sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    setIsSending(true);
    try {
      await authService.sendEmailVerification(email);
      navigation.navigate('EmailVerification', {
        email,
        name,
        password,
        agreements: route.params.agreements,
      });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS') {
        setEmailServerError(SIGNUP_EMAIL_ALREADY_EXISTS_ERROR);
      } else if (error instanceof ApiError && error.fieldErrors.some(fe => fe.field === 'email')) {
        setEmailServerError(
          getKoreanReason(error.fieldErrors.find(fe => fe.field === 'email')?.reason) ??
            getApiErrorMessage(error.code, error.message),
        );
      } else {
        showSnackbar(toUserErrorMessage(error, EMAIL_VERIFICATION_SEND_FAILED_ERROR));
      }
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <ScreenContainer
      background="secondary"
      edges={['top', 'bottom']}
      style={styles.container}
      avoidKeyboard={false}
      snackbar={
        <Snackbar
          visible={snackbarMessage != null}
          title={snackbarMessage ?? ''}
          onClose={() => setSnackbarMessage(null)}
        />
      }
      // 푸터 아래 24 + 버튼 48 → 스낵바는 버튼 윗변보다 20 위
      snackbarOffset={72}
    >
      <Pressable style={styles.body} onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.backRow}>
          <BackButton onPress={() => navigation.goBack()} />
        </View>
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={KEYBOARD_BOTTOM_OFFSET}
        >
          <Text style={styles.title}>{SIGNUP_INFO_TITLE}</Text>

          <View style={styles.form}>
            <TextField
              label={SIGNUP_NAME_LABEL}
              required
              value={name}
              onChangeText={setName}
              onClear={() => setName('')}
              placeholder={SIGNUP_NAME_PLACEHOLDER}
              helperText={SIGNUP_NAME_HELPER}
              maxLength={SIGNUP_NAME_MAX_LENGTH}
              error={isNameTooLong ? SIGNUP_NAME_TOO_LONG_ERROR : undefined}
            />
            <TextField
              label={SIGNUP_EMAIL_LABEL}
              required
              value={email}
              onChangeText={text => {
                setEmail(text);
                setEmailServerError(undefined);
              }}
              onClear={() => {
                setEmail('');
                setEmailServerError(undefined);
              }}
              placeholder={SIGNUP_EMAIL_PLACEHOLDER}
              error={emailError}
              onBlur={() => touch('email')}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label={SIGNUP_PASSWORD_LABEL}
              required
              value={password}
              onChangeText={setPassword}
              onClear={() => setPassword('')}
              placeholder={SIGNUP_PASSWORD_PLACEHOLDER}
              helperText={SIGNUP_PASSWORD_HELPER}
              error={passwordError}
              onBlur={() => touch('password')}
              secureToggle
            />
            <TextField
              label={SIGNUP_PASSWORD_CONFIRM_LABEL}
              required
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
              onClear={() => setPasswordConfirm('')}
              placeholder={SIGNUP_PASSWORD_PLACEHOLDER}
              error={confirmError}
              onBlur={() => touch('confirm')}
              secureToggle
            />
          </View>
        </KeyboardAwareScrollView>
      </Pressable>

      <View style={styles.footer}>
        <Button
          label={NEXT_BUTTON_LABEL}
          onPress={handleNext}
          fullWidth
          disabled={!canProceed || isSending}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 20,
  },
  body: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  backRow: {
    marginBottom: 48,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: FOREGROUND_PRIMARY,
    marginBottom: 32,
  },
  // TextField 자체 아래 여백 20 + 4 = 입력칸 사이 24
  form: {
    flex: 1,
    gap: 4,
  },
  footer: {
    paddingBottom: 24,
  },
});

export default SignupInfoScreen;

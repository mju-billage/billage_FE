import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import BackButton from '../../components/Navigation/App bar/BackButton';
import TextField from '../../components/Input/Text Field/TextField';
import Button from '../../components/Input/Button/Button';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { ApiError } from '../../services/apiClient';
import * as authService from '../../services/authService';
import * as groupService from '../../services/groupService';
import { toUserErrorMessage } from '../../constants/apiErrorMessages';
import { FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import {
  SIGNUP_INFO_TITLE,
  SIGNUP_NAME_LABEL,
  SIGNUP_NAME_PLACEHOLDER,
  SIGNUP_EMAIL_LABEL,
  SIGNUP_EMAIL_PLACEHOLDER,
  SIGNUP_EMAIL_ALREADY_EXISTS_ERROR,
  SOCIAL_SIGNUP_GENERIC_ERROR,
  SOCIAL_SIGNUP_NAME_MAX_LENGTH,
  SOCIAL_SIGNUP_NAME_TOO_LONG_ERROR,
  SOCIAL_SIGNUP_SUBMIT_LABEL,
} from '../../constants/signupInfoText';

type SocialSignupInfoNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'SocialSignupInfo'
>;

type SocialSignupInfoRouteProp = RouteProp<
  RootStackParamList,
  'SocialSignupInfo'
>;

function SocialSignupInfoScreen() {
  const navigation = useNavigation<SocialSignupInfoNavigationProp>();
  const { profile, agreements } = useRoute<SocialSignupInfoRouteProp>().params;
  const [name, setName] = useState(profile.name.slice(0, SOCIAL_SIGNUP_NAME_MAX_LENGTH));
  const email = profile.email;
  const [signupError, setSignupError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const isNameTooLong = name.length > SOCIAL_SIGNUP_NAME_MAX_LENGTH;
  const canProceed = name.trim().length > 0 && !isNameTooLong;

  const handleNext = async () => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;
    setSignupError(undefined);
    setIsSubmitting(true);
    try {
      await authService.socialSignup({
        provider: profile.provider,
        providerToken: profile.providerToken,
        name,
        agreements,
      });
      const groups = await groupService.getMyGroups().catch(() => null);
      if (groups && groups.length > 0) {
        navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        return;
      }
      navigation.reset({ index: 0, routes: [{ name: 'SignupComplete' }] });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_ALREADY_EXISTS') {
        setSignupError(SIGNUP_EMAIL_ALREADY_EXISTS_ERROR);
      } else if (error instanceof ApiError && error.fieldErrors.length > 0) {
        setSignupError(error.fieldErrors[0].reason);
      } else {
        setSignupError(toUserErrorMessage(error, SOCIAL_SIGNUP_GENERIC_ERROR));
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer background="secondary" edges={['top', 'bottom']} style={styles.container}>
      <View style={styles.backRow}>
        <BackButton onPress={() => navigation.goBack()} />
      </View>
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{SIGNUP_INFO_TITLE}</Text>
        <View style={styles.header}>
          <TextField
            label={SIGNUP_NAME_LABEL}
            required
            value={name}
            onChangeText={setName}
            placeholder={SIGNUP_NAME_PLACEHOLDER}
            error={isNameTooLong ? SOCIAL_SIGNUP_NAME_TOO_LONG_ERROR : undefined}
          />
          <TextField
            label={SIGNUP_EMAIL_LABEL}
            required
            value={email}
            onChangeText={() => {}}
            placeholder={SIGNUP_EMAIL_PLACEHOLDER}
            error={signupError}
            disabled
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={SOCIAL_SIGNUP_SUBMIT_LABEL}
          onPress={handleNext}
          fullWidth
          disabled={!canProceed || isSubmitting}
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
  scroll: {
    flex: 1,
  },
  backRow: {
    marginBottom: 48,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: FOREGROUND_PRIMARY,
    marginBottom: 8,
  },
  header: {
    marginTop: 24,
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: 24,
  },
});

export default SocialSignupInfoScreen;

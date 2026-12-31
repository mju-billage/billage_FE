import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Button from '../../components/Input/Button/Button';
import TextField from '../../components/Input/Text Field/TextField';
import FilterPill from '../../components/Input/Filter/FilterPill';
import DateRangeField from '../../components/Input/Date Field/DateRangeField';
import Dialog from '../../components/Feedback/Dialogs/Dialog';
import DuesDateRangeSheet from '../Dues/DuesDateRangeSheet';
import { getActiveGroup } from '../../types/group';
import type { ReportEntryType } from '../../types/report';
import * as reportService from '../../services/reportService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  getKoreanReason,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  FILTER_TYPE_ALL,
  FILTER_TYPE_EXPENSE,
  FILTER_TYPE_INCOME,
} from '../../constants/ledgerScreenText';
import { DATE_SHEET_CONFIRM_LABEL } from '../../constants/transactionScreenText';
import {
  REPORT_BY_PERIOD_TITLE,
  REPORT_LEAVE_CANCEL_LABEL,
  REPORT_LEAVE_CONFIRM_LABEL,
  REPORT_LEAVE_DESCRIPTION,
  REPORT_LEAVE_TITLE,
  REPORT_PERIOD_FIELD_LABEL,
  REPORT_SUBMIT_LABEL,
  REPORT_TITLE_FIELD_LABEL,
  REPORT_TITLE_MAX_LENGTH,
  REPORT_TITLE_PLACEHOLDER,
  REPORT_TYPE_FIELD_LABEL,
  SNACKBAR_REPORT_CREATED,
} from '../../constants/reportScreenText';
import { FEEDBACK_NEGATIVE_BOLD, FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

type ReportCreateByPeriodNavigationProp = NativeStackNavigationProp<RootStackParamList>;

function toIsoDate(dotDate: string): string {
  return dotDate.replace(/\./g, '-');
}

function toShortDate(dotDate: string): string {
  const [year, month, day] = dotDate.split('.');
  return `${year.slice(2)}.${month}.${day}`;
}

function ReportCreateByPeriodScreen() {
  const navigation = useNavigation<ReportCreateByPeriodNavigationProp>();

  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entryType, setEntryType] = useState<ReportEntryType | undefined>(undefined);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [periodSheetVisible, setPeriodSheetVisible] = useState(false);
  const [leaveDialogVisible, setLeaveDialogVisible] = useState(false);
  const { isLocked: isSubmitting, run } = useSubmitLock();

  const toErrorMessage = (error: unknown): string => {
    if (isNetworkError(error)) {
      return API_NETWORK_ERROR_MESSAGE;
    }
    if (error instanceof ApiError) {
      return getApiErrorMessage(error.code, error.message);
    }
    return API_ERROR_DEFAULT_MESSAGE;
  };

  const hasInput =
    title.trim().length > 0 || startDate.length > 0 || endDate.length > 0 || entryType !== undefined;

  const handleBack = () => {
    if (hasInput) {
      setLeaveDialogVisible(true);
    } else {
      navigation.goBack();
    }
  };

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (hasInput) {
          setLeaveDialogVisible(true);
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, [hasInput]),
  );

  const canSubmit = title.trim().length > 0 && startDate.length > 0 && endDate.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) {
      return;
    }
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    setTitleError(undefined);
    setFormError(undefined);
    run(async () => {
      try {
        await reportService.createReportByPeriod(group.id, {
          title: title.trim(),
          startDate: toIsoDate(startDate),
          endDate: toIsoDate(endDate),
          entryType,
        });
        navigation.reset({
          index: 1,
          routes: [
            { name: 'Main', params: { screen: 'More' } },
            {
              name: 'ReportMain',
              params: { reportType: 'BY_PERIOD', snackbarMessage: SNACKBAR_REPORT_CREATED },
            },
          ],
        });
        return true;
      } catch (error) {
        if (error instanceof ApiError) {
          const titleFieldError = error.fieldErrors.find(fe => fe.field === 'title');
          if (titleFieldError) {
            setTitleError(
              getKoreanReason(titleFieldError.reason) ??
                getApiErrorMessage(error.code, error.message),
            );
          } else {
            setFormError(getApiErrorMessage(error.code, error.message));
          }
        } else {
          setFormError(toErrorMessage(error));
        }
        return false;
      }
    }, { keepLockedOnSuccess: true });
  };

  return (
    <ScreenContainer background="secondary">
      <AppBar type="sub" title={REPORT_BY_PERIOD_TITLE} onBackPress={handleBack} />

      <ScrollView contentContainerStyle={styles.body}>
        <TextField
          label={REPORT_TITLE_FIELD_LABEL}
          required
          value={title}
          onChangeText={text => {
            setTitle(text.slice(0, REPORT_TITLE_MAX_LENGTH));
            setTitleError(undefined);
          }}
          placeholder={REPORT_TITLE_PLACEHOLDER}
          maxLength={REPORT_TITLE_MAX_LENGTH}
          error={titleError}
        />

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{REPORT_PERIOD_FIELD_LABEL}</Text>
          <DateRangeField
            startDate={startDate ? toShortDate(startDate) : undefined}
            endDate={endDate ? toShortDate(endDate) : undefined}
            onPress={() => setPeriodSheetVisible(true)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>{REPORT_TYPE_FIELD_LABEL}</Text>
          <View style={styles.pillRow}>
            <FilterPill
              label={FILTER_TYPE_ALL}
              style={styles.pillFill}
              active={entryType === undefined}
              onPress={() => setEntryType(undefined)}
            />
            <FilterPill
              label={FILTER_TYPE_INCOME}
              style={styles.pillFill}
              active={entryType === 'INCOME'}
              onPress={() => setEntryType('INCOME')}
            />
            <FilterPill
              label={FILTER_TYPE_EXPENSE}
              style={styles.pillFill}
              active={entryType === 'EXPENSE'}
              onPress={() => setEntryType('EXPENSE')}
            />
          </View>
        </View>

        {formError && <Text style={styles.formError}>{formError}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={REPORT_SUBMIT_LABEL}
          onPress={handleSubmit}
          disabled={!canSubmit || isSubmitting}
          fullWidth
        />
      </View>

      <DuesDateRangeSheet
        visible={periodSheetVisible}
        confirmLabel={DATE_SHEET_CONFIRM_LABEL}
        startDate={startDate || undefined}
        endDate={endDate || undefined}
        onClose={() => setPeriodSheetVisible(false)}
        onSave={(nextStart, nextEnd) => {
          setStartDate(nextStart);
          setEndDate(nextEnd);
        }}
      />

      <Dialog
        visible={leaveDialogVisible}
        title={REPORT_LEAVE_TITLE}
        description={REPORT_LEAVE_DESCRIPTION}
        cancelLabel={REPORT_LEAVE_CANCEL_LABEL}
        confirmLabel={REPORT_LEAVE_CONFIRM_LABEL}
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
    gap: 8,
  },
  fieldGroup: {
    gap: 12,
    marginBottom: 20,
  },
  fieldLabel: {
    ...TYPOGRAPHY.subtitle2,
    color: FOREGROUND_PRIMARY,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillFill: {
    flex: 1,
    height: 44,
    paddingVertical: 0,
  },
  formError: {
    ...TYPOGRAPHY.body3,
    color: FEEDBACK_NEGATIVE_BOLD,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
});

export default ReportCreateByPeriodScreen;

import { StyleSheet, Text, View } from 'react-native';
import BottomSheet from './BottomSheet';
import TextField from '../../Input/Text Field/TextField';
import Button from '../../Input/Button/Button';
import { capDigits, formatWon } from '../../../utils/currency';
import { TEXT_FIELD_MAX_LENGTH_ERROR } from '../../../constants/commonText';
import {
  BUDGET_SAVE_LABEL,
  BUDGET_SHEET_CANCEL_LABEL,
  BUDGET_SHEET_PLACEHOLDER,
  BUDGET_SHEET_TITLE,
} from '../../../constants/folderScreenText';
import { LEDGER_BUDGET_MAX } from '../../../constants/ledgerScreenText';
import { FOREGROUND_PRIMARY } from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const LEDGER_BUDGET_MAX_DIGITS = String(LEDGER_BUDGET_MAX).length;

type LedgerBudgetSheetProps = {
  visible: boolean;
  ledgerName: string;
  value: string;
  /** 시트를 열 때의 값 — 바뀌기 전에는 저장할 수 없다. */
  initialValue: string;
  error?: string;
  isSaving?: boolean;
  onChangeValue: (value: string, error: string | undefined) => void;
  onSave: () => void;
  onClose: () => void;
};

function LedgerBudgetSheet({
  visible,
  ledgerName,
  value,
  initialValue,
  error,
  isSaving = false,
  onChangeValue,
  onSave,
  onClose,
}: LedgerBudgetSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={styles.title} numberOfLines={1}>
        {BUDGET_SHEET_TITLE(ledgerName)}
      </Text>
      <TextField
        value={value ? formatWon(Number(value)) : ''}
        onChangeText={text => {
          const { value: next, overflow } = capDigits(
            text.replace(/[^0-9]/g, ''),
            LEDGER_BUDGET_MAX_DIGITS,
          );
          onChangeValue(
            next,
            overflow ? TEXT_FIELD_MAX_LENGTH_ERROR(LEDGER_BUDGET_MAX_DIGITS) : undefined,
          );
        }}
        placeholder={BUDGET_SHEET_PLACEHOLDER}
        keyboardType="number-pad"
        error={error}
        suffix="원"
      />
      <View style={styles.buttonRow}>
        <View style={styles.cancelButton}>
          <Button
            label={BUDGET_SHEET_CANCEL_LABEL}
            hierarchy="tertiary"
            onPress={onClose}
            fullWidth
          />
        </View>
        <View style={styles.saveButton}>
          <Button
            label={BUDGET_SAVE_LABEL}
            disabled={!value.trim() || value === initialValue || isSaving}
            onPress={onSave}
            fullWidth
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  cancelButton: {
    width: 75,
  },
  saveButton: {
    flex: 1,
  },
});

export default LedgerBudgetSheet;

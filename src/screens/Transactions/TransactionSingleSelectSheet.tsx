import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import Button from '../../components/Input/Button/Button';
import CheckListItem from '../../components/Data Display/Lists/CheckListItem';
import {
  LEDGER_SELECT_CANCEL_LABEL,
  LEDGER_SELECT_CONFIRM_LABEL,
  LEDGER_SELECT_CREATE_NEW_LABEL,
  LEDGER_SELECT_EMPTY_GUIDE,
} from '../../constants/transactionScreenText';
import { FOREGROUND_NEUTRAL_SUBTLE, FOREGROUND_SECONDARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

export type SelectOption = { key: string; label: string };

type TransactionSingleSelectSheetProps = {
  visible: boolean;
  title: string;
  options: SelectOption[];
  selectedKey?: string;
  onClose: () => void;
  onSelect: (key: string) => void;
  emptyStateCreateLabel?: string;
  onPressEmptyStateCreate?: () => void;
  cancelLabel?: string;
  confirmLabel?: string;
};

function TransactionSingleSelectSheet({
  visible,
  title,
  options,
  selectedKey,
  onClose,
  onSelect,
  emptyStateCreateLabel,
  onPressEmptyStateCreate,
  cancelLabel = LEDGER_SELECT_CANCEL_LABEL,
  confirmLabel = LEDGER_SELECT_CONFIRM_LABEL,
}: TransactionSingleSelectSheetProps) {
  const [draftKey, setDraftKey] = useState(selectedKey);

  const handleConfirm = () => {
    if (draftKey) {
      onSelect(draftKey);
    }
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>

      {options.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyGuide}>{LEDGER_SELECT_EMPTY_GUIDE}</Text>
          {onPressEmptyStateCreate && (
            <Pressable
              onPress={onPressEmptyStateCreate}
              hitSlop={8}
              style={styles.emptyCreateLink}
            >
              <Text style={styles.emptyCreateLabel}>
                {emptyStateCreateLabel ?? LEDGER_SELECT_CREATE_NEW_LABEL}
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.list}>
          {options.map(option => (
            <CheckListItem
              key={option.key}
              label={option.label}
              selected={draftKey === option.key}
              onPress={() => setDraftKey(option.key)}
            />
          ))}
        </View>
      )}

      <View style={styles.footerRow}>
        <View style={styles.cancelButton}>
          <Button
            label={cancelLabel}
            hierarchy="tertiary"
            onPress={onClose}
            fullWidth
          />
        </View>
        <View style={styles.footerButton}>
          <Button
            label={confirmLabel}
            onPress={handleConfirm}
            disabled={options.length > 0 && !draftKey}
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
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 60,
  },
  emptyGuide: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
    textAlign: 'center',
  },
  emptyCreateLink: {
    marginTop: 12,
  },
  emptyCreateLabel: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_SECONDARY,
    textDecorationLine: 'underline',
  },
  list: {
    marginHorizontal: -20,
    gap: 4,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  cancelButton: {
    width: 75,
  },
  footerButton: {
    flex: 1,
  },
});

export default TransactionSingleSelectSheet;

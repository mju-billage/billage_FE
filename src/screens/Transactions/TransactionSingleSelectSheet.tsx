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
import {
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

export type SelectOption = { key: string; label: string };

type TransactionSingleSelectSheetProps = {
  visible: boolean;
  title: string;
  options: SelectOption[];
  selectedKey?: string;
  onClose: () => void;
  onSelect: (key: string) => void;
  /** 목록이 비었을 때 문구(기본은 장부용). 장부가 아닌 시트나 아직 불러오는 중일 수 있는 곳은 null. */
  emptyGuide?: string | null;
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
  emptyGuide = LEDGER_SELECT_EMPTY_GUIDE,
  emptyStateCreateLabel,
  onPressEmptyStateCreate,
  cancelLabel = LEDGER_SELECT_CANCEL_LABEL,
  confirmLabel = LEDGER_SELECT_CONFIRM_LABEL,
}: TransactionSingleSelectSheetProps) {
  const [draftKey, setDraftKey] = useState(selectedKey);

  // 열 때마다 지금 적용된 값에서 시작한다(취소한 선택은 버린다). 렌더 중에 맞춰야 이전 선택이 한 프레임도 안 보인다.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraftKey(selectedKey);
    }
  }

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
          {emptyGuide != null && <Text style={styles.emptyGuide}>{emptyGuide}</Text>}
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
            disabled={!options.some(option => option.key === draftKey)}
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
    marginBottom: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 56,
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
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
    marginBottom: 4, // 시안은 버튼 아래 20 (BottomSheet 는 16)
  },
  cancelButton: {
    width: 75,
  },
  footerButton: {
    flex: 1,
  },
});

export default TransactionSingleSelectSheet;

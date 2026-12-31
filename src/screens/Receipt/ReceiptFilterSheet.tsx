import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import Button from '../../components/Input/Button/Button';
import FilterPill from '../../components/Input/Filter/FilterPill';
import FilterChip from '../../components/Input/Filter/FilterChip';
import DateRangeField from '../../components/Input/Date Field/DateRangeField';
import Chip from '../../components/Data Display/Chips/Chip';
import Calendar from '../../components/Data Display/Calendar/Calendar';
import TransactionLedgerMultiSelectSheet from '../Transactions/TransactionLedgerMultiSelectSheet';
import {
  DEFAULT_ENTRY_LIST_FILTER,
  type EntryListFilterValue,
} from '../../types/entry';
import {
  FILTER_APPLY_LABEL,
  FILTER_PERIOD_1MONTH,
  FILTER_PERIOD_3MONTH,
  FILTER_PERIOD_6MONTH,
  FILTER_PERIOD_CUSTOM,
  FILTER_PERIOD_LABEL,
  FILTER_RESET_LABEL,
  FILTER_SHEET_TITLE,
  FILTER_SORT_LABEL,
  FILTER_SORT_LATEST,
  FILTER_SORT_OLDEST,
} from '../../constants/ledgerScreenText';
import {
  FILTER_LEDGER_ADD_LABEL,
  FILTER_LEDGER_LABEL,
  LEDGER_SELECT_CONFIRM_LABEL,
  LEDGER_SELECT_PREVIOUS_LABEL,
} from '../../constants/transactionScreenText';
import { FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import { nextRangeSelection } from '../../utils/calendarGrid';

type LedgerOption = { id: string; name: string };

type ReceiptFilterSheetProps = {
  visible: boolean;
  value: EntryListFilterValue;
  ledgerOptions: LedgerOption[];
  onClose: () => void;
  onApply: (value: EntryListFilterValue) => void;
  onPressCreateNewLedger: () => void;
};

function toShortDate(dateKey?: string): string | undefined {
  return dateKey ? dateKey.slice(2) : undefined;
}

function ReceiptFilterSheet({
  visible,
  value,
  ledgerOptions,
  onClose,
  onApply,
  onPressCreateNewLedger,
}: ReceiptFilterSheetProps) {
  const [draft, setDraft] = useState<EntryListFilterValue>(value);
  const [ledgerSheetVisible, setLedgerSheetVisible] = useState(false);
  const [calendarSheetVisible, setCalendarSheetVisible] = useState(false);
  const [calendarYear, setCalendarYear] = useState(() => new Date().getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().getMonth() + 1);

  const handleSelectDate = (date: string) => {
    const next = nextRangeSelection(
      { start: draft.customStart, end: draft.customEnd },
      date,
    );
    setDraft({ ...draft, customStart: next.start, customEnd: next.end });
  };

  const handleChangeMonth = (delta: number) => {
    const next = new Date(calendarYear, calendarMonth - 1 + delta, 1);
    setCalendarYear(next.getFullYear());
    setCalendarMonth(next.getMonth() + 1);
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_ENTRY_LIST_FILTER, period: 'all' });
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const removeLedger = (id: string) => {
    setDraft({ ...draft, ledgerIds: draft.ledgerIds.filter(l => l !== id) });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>{FILTER_SHEET_TITLE}</Text>

      <Text style={styles.sectionLabel}>{FILTER_PERIOD_LABEL}</Text>
      <View style={styles.chipRow}>
        <FilterPill
          label={FILTER_PERIOD_1MONTH}
          style={styles.periodPill}
          active={draft.period === '1month'}
          onPress={() => setDraft({ ...draft, period: '1month' })}
        />
        <FilterPill
          label={FILTER_PERIOD_3MONTH}
          style={styles.periodPill}
          active={draft.period === '3month'}
          onPress={() => setDraft({ ...draft, period: '3month' })}
        />
        <FilterPill
          label={FILTER_PERIOD_6MONTH}
          style={styles.periodPill}
          active={draft.period === '6month'}
          onPress={() => setDraft({ ...draft, period: '6month' })}
        />
        <FilterPill
          label={FILTER_PERIOD_CUSTOM}
          style={styles.periodPill}
          active={draft.period === 'custom'}
          onPress={() => setDraft({ ...draft, period: 'custom' })}
        />
      </View>

      {draft.period === 'custom' && (
        <View style={styles.dateRangeFieldWrapper}>
          <DateRangeField
            startDate={toShortDate(draft.customStart)}
            endDate={toShortDate(draft.customEnd)}
            onPress={() => setCalendarSheetVisible(true)}
          />
        </View>
      )}

      <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>{FILTER_LEDGER_LABEL}</Text>
      {draft.ledgerIds.length > 0 && (
        <View style={styles.ledgerChipRow}>
          {draft.ledgerIds.map(id => {
            const option = ledgerOptions.find(item => item.id === id);
            return option ? (
              <Chip key={id} label={option.name} onRemove={() => removeLedger(id)} />
            ) : null;
          })}
        </View>
      )}
      <FilterChip
        label={FILTER_LEDGER_ADD_LABEL}
        active={draft.ledgerIds.length > 0}
        style={styles.ledgerAddChip}
        onPress={() => setLedgerSheetVisible(true)}
      />

      <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>{FILTER_SORT_LABEL}</Text>
      <View style={styles.chipRow}>
        <FilterPill
          label={FILTER_SORT_LATEST}
          style={styles.pillFill}
          active={draft.sort === 'latest'}
          onPress={() => setDraft({ ...draft, sort: 'latest' })}
        />
        <FilterPill
          label={FILTER_SORT_OLDEST}
          style={styles.pillFill}
          active={draft.sort === 'oldest'}
          onPress={() => setDraft({ ...draft, sort: 'oldest' })}
        />
      </View>

      <View style={styles.footer}>
        <View style={styles.resetButton}>
          <Button label={FILTER_RESET_LABEL} hierarchy="tertiary" onPress={handleReset} fullWidth />
        </View>
        <View style={styles.applyButton}>
          <Button label={FILTER_APPLY_LABEL} onPress={handleApply} fullWidth />
        </View>
      </View>

      <TransactionLedgerMultiSelectSheet
        visible={ledgerSheetVisible}
        options={ledgerOptions}
        selectedIds={draft.ledgerIds}
        onClose={() => setLedgerSheetVisible(false)}
        onApply={ledgerIds => setDraft({ ...draft, ledgerIds })}
        onPressCreateNewLedger={() => {
          onClose();
          onPressCreateNewLedger();
        }}
      />

      <BottomSheet visible={calendarSheetVisible} onClose={() => setCalendarSheetVisible(false)}>
        <Calendar
          year={calendarYear}
          month={calendarMonth}
          selectedStartDate={draft.customStart}
          selectedEndDate={draft.customEnd}
          showDateFields={!!draft.customStart}
          onSelectDate={handleSelectDate}
          onChangeMonth={handleChangeMonth}
        />
        <View style={styles.footer}>
          <View style={styles.resetButton}>
            <Button
              label={LEDGER_SELECT_PREVIOUS_LABEL}
              hierarchy="tertiary"
              onPress={() => setCalendarSheetVisible(false)}
              fullWidth
            />
          </View>
          <View style={styles.applyButton}>
            <Button
              label={LEDGER_SELECT_CONFIRM_LABEL}
              onPress={() => setCalendarSheetVisible(false)}
              disabled={!draft.customStart || !draft.customEnd}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    ...TYPOGRAPHY.h3,
    marginBottom: 16,
  },
  sectionLabel: {
    ...TYPOGRAPHY.subtitle2,
    lineHeight: 19,
    color: FOREGROUND_PRIMARY,
    marginBottom: 12,
  },
  sectionLabelSpaced: {
    marginTop: 24,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ledgerChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  ledgerAddChip: {
    alignSelf: 'stretch',
    height: 44,
    paddingVertical: 0,
  },
  periodPill: {
    flex: 1,
    height: 44,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  pillFill: {
    flex: 1,
    height: 44,
    paddingVertical: 0,
  },
  dateRangeFieldWrapper: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 36,
  },
  resetButton: {
    width: 75,
  },
  applyButton: {
    flex: 1,
  },
});

export default ReceiptFilterSheet;

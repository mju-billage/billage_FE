import { useCallback, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Button from '../../components/Input/Button/Button';
import LedgerBudgetSheet from '../../components/Feedback/Dialogs/LedgerBudgetSheet';
import Snackbar from '../../components/Feedback/Snackbar/Snackbar';
import CardBase from '../../components/Data Display/Card/CardBase';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import type { LedgerSummary } from '../../types/ledger';
import { getActiveGroup } from '../../types/group';
import * as ledgerService from '../../services/ledgerService';
import { useSubmitLock } from '../../hooks/useSubmitLock';
import * as groupService from '../../services/groupService';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  NO_ACTIVE_GROUP_MESSAGE,
  getApiErrorMessage,
  getKoreanReason,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  BUDGET_LIST_EMPTY_SUBTITLE,
  BUDGET_LIST_EMPTY_TITLE,
  BUDGET_LIST_LOADING,
  BUDGET_LIST_RETRY_LABEL,
  BUDGET_LIST_TITLE,
  SNACKBAR_BUDGET_SAVED,
} from '../../constants/folderScreenText';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../assets/icons/nav/Chevron Right.png');

type FolderBudgetListNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'FolderBudgetList'
>;
type LoadState = 'loading' | 'error' | 'ready';

function getBudgetValue(ledger: LedgerSummary): string {
  return `${(ledger.budget ?? 0).toLocaleString()}원`;
}

function FolderBudgetListScreen() {
  const navigation = useNavigation<FolderBudgetListNavigationProp>();

  const [ledgers, setLedgers] = useState<LedgerSummary[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [editingLedger, setEditingLedger] = useState<LedgerSummary | null>(null);
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetError, setBudgetError] = useState<string | undefined>(undefined);
  const { isLocked: isSaving, run } = useSubmitLock();
  const [snackbarVisible, setSnackbarVisible] = useState(false);

  const toErrorMessage = (error: unknown): string => {
    if (isNetworkError(error)) {
      return API_NETWORK_ERROR_MESSAGE;
    }
    if (error instanceof ApiError) {
      return getApiErrorMessage(error.code, error.message);
    }
    return API_ERROR_DEFAULT_MESSAGE;
  };

  const load = useCallback(async () => {
    setLoadState('loading');
    try {
      let group = getActiveGroup();
      if (!group) {
        await groupService.getMyGroups();
        group = getActiveGroup();
      }
      if (!group) {
        setLoadErrorMessage(NO_ACTIVE_GROUP_MESSAGE);
        setLoadState('error');
        return;
      }
      const result = await ledgerService.getAllLedgersInGroup(group.id);
      const sorted = [...result].sort((a, b) =>
        (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
      );
      setLedgers(sorted);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handlePressLedger = (ledger: LedgerSummary) => {
    setEditingLedger(ledger);
    setBudgetInput(ledger.budget != null ? String(ledger.budget) : '');
    setBudgetError(undefined);
  };

  const handleSave = () => {
    if (!editingLedger || !budgetInput.trim()) {
      return;
    }
    run(async () => {
      try {
        await ledgerService.updateLedgerBudget(editingLedger.id, Number(budgetInput.trim()));
        setEditingLedger(null);
        load();
        setSnackbarVisible(true);
        return true;
      } catch (error) {
        if (error instanceof ApiError) {
          const fieldError = error.fieldErrors.find(fe => fe.field === 'budget');
          setBudgetError(getKoreanReason(fieldError?.reason) ?? getApiErrorMessage(error.code, error.message));
        } else {
          setBudgetError(toErrorMessage(error));
        }
        return false;
      }
    });
  };

  return (
    <ScreenContainer
      background="primary"
      snackbar={
        <Snackbar
          visible={snackbarVisible}
          title={SNACKBAR_BUDGET_SAVED}
          onClose={() => setSnackbarVisible(false)}
        />
      }
    >
      <AppBar title={BUDGET_LIST_TITLE} onBackPress={() => navigation.goBack()} />

      {loadState === 'loading' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{BUDGET_LIST_LOADING}</Text>
        </View>
      )}

      {loadState === 'error' && (
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>{loadErrorMessage}</Text>
          <Button label={BUDGET_LIST_RETRY_LABEL} onPress={load} hierarchy="secondary" style={{ alignSelf: 'center' }} />
        </View>
      )}

      {loadState === 'ready' && (
        <>
          {ledgers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{BUDGET_LIST_EMPTY_TITLE}</Text>
              <Text style={styles.emptySubtitle}>{BUDGET_LIST_EMPTY_SUBTITLE}</Text>
            </View>
          ) : (
            <FlatList
              data={ledgers}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <CardBase style={styles.card} onPress={() => handlePressLedger(item)}>
                  <View style={styles.cardRow}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={styles.cardValueRow}>
                      <Text style={styles.cardValue}>{getBudgetValue(item)}</Text>
                      <Image source={CHEVRON_RIGHT_ICON} style={styles.cardChevron} />
                    </View>
                  </View>
                </CardBase>
              )}
            />
          )}
        </>
      )}

      <LedgerBudgetSheet
        visible={editingLedger !== null}
        ledgerName={editingLedger?.name ?? ''}
        value={budgetInput}
        initialValue={editingLedger?.budget != null ? String(editingLedger.budget) : ''}
        error={budgetError}
        isSaving={isSaving}
        onChangeValue={(next, error) => {
          setBudgetInput(next);
          setBudgetError(error);
        }}
        onSave={handleSave}
        onClose={() => setEditingLedger(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 8,
  },
  card: {
    padding: 16,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardName: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
    flexShrink: 1,
  },
  cardValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardValue: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
  cardChevron: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 72,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  emptySubtitle: {
    marginTop: 8,
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default FolderBudgetListScreen;

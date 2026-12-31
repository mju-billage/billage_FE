import { useCallback, useState } from 'react';
import { BackHandler, Image, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import Button from '../../components/Input/Button/Button';
import SearchField from '../../components/Input/Search/SearchField';
import TransactionListItem from '../../components/Data Display/Lists/TransactionListItem';
import CountRow from '../../components/Data Display/Lists/CountRow';
import Divider from '../../components/Data Display/Divider/Divider';
import MemberPaymentFilterSheet, {
  DEFAULT_MEMBER_PAYMENT_FILTER,
  getMemberPaymentFilterDateRange,
  type MemberPaymentFilterValue,
} from './MemberPaymentFilterSheet';
import { getActiveGroup } from '../../types/group';
import type { MemberPayment } from '../../types/member';
import * as memberService from '../../services/memberService';
import * as ledgerService from '../../services/ledgerService';
import { ApiError } from '../../services/apiClient';
import { formatWon } from '../../utils/currency';
import { formatDateHeader } from '../../utils/dateHeader';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  NO_ACTIVE_GROUP_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  MEMBER_DETAIL_TOTAL_PAID_LABEL,
  MEMBER_DETAIL_TOTAL_PAID_SUFFIX,
  MEMBER_MANAGE_RETRY_LABEL,
  MEMBER_MANAGE_SEARCH_EMPTY,
  MEMBER_PAYMENT_COUNT_SUFFIX,
  MEMBER_PAYMENT_EMPTY,
  MEMBER_PAYMENT_HISTORY_TITLE,
  MEMBER_PAYMENT_LOADING,
  MEMBER_PAYMENT_SEARCH_PLACEHOLDER,
} from '../../constants/memberScreenText';
import {
  FILTER_PERIOD_1MONTH,
  FILTER_PERIOD_3MONTH,
  FILTER_PERIOD_6MONTH,
  FILTER_PERIOD_CUSTOM,
  FILTER_SORT_LATEST,
  FILTER_SORT_OLDEST,
} from '../../constants/ledgerScreenText';
import {
  FILL_NEUTRAL_NORMAL,
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const FILTER_ICON = require('../../assets/icons/system/Filter.png');
const SEARCH_ICON = require('../../assets/icons/system/Search.png');

type LoadState = 'loading' | 'error' | 'ready';
type MemberPaymentHistoryRouteProp = RouteProp<RootStackParamList, 'MemberPaymentHistory'>;
type MemberPaymentHistoryNavigationProp = NativeStackNavigationProp<RootStackParamList>;

function groupPaymentsByDate(
  list: MemberPayment[],
): { date: string; items: MemberPayment[] }[] {
  const groups: { date: string; items: MemberPayment[] }[] = [];
  for (const payment of list) {
    const date = payment.paidAt.slice(0, 10);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.date === date) {
      lastGroup.items.push(payment);
    } else {
      groups.push({ date, items: [payment] });
    }
  }
  return groups;
}

const FILTER_PERIOD_LABEL_BY_VALUE: Partial<Record<MemberPaymentFilterValue['period'], string>> = {
  '1month': FILTER_PERIOD_1MONTH,
  '3month': FILTER_PERIOD_3MONTH,
  '6month': FILTER_PERIOD_6MONTH,
  custom: FILTER_PERIOD_CUSTOM,
};

function getFilterSummary(
  filter: MemberPaymentFilterValue,
  ledgerOptions: { id: string; name: string }[],
): string {
  const parts: string[] = [];
  const periodLabel = FILTER_PERIOD_LABEL_BY_VALUE[filter.period];
  if (periodLabel) {
    parts.push(periodLabel);
  }
  if (filter.ledgerIds.length > 0) {
    const names = filter.ledgerIds
      .map(id => ledgerOptions.find(option => option.id === id)?.name)
      .filter((name): name is string => !!name);
    if (names.length > 0) {
      parts.push(names.join(', '));
    }
  }
  parts.push(filter.sort === 'oldest' ? FILTER_SORT_OLDEST : FILTER_SORT_LATEST);
  return parts.join(' · ');
}

function MemberPaymentHistoryScreen() {
  const navigation = useNavigation<MemberPaymentHistoryNavigationProp>();
  const route = useRoute<MemberPaymentHistoryRouteProp>();
  const insets = useSafeAreaInsets();
  const memberId = route.params.memberId;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState('');
  const [totalPaidAmount, setTotalPaidAmount] = useState(0);
  const [payments, setPayments] = useState<MemberPayment[]>([]);
  const [filter, setFilter] = useState<MemberPaymentFilterValue>(DEFAULT_MEMBER_PAYMENT_FILTER);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [ledgerOptions, setLedgerOptions] = useState<{ id: string; name: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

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
      const group = getActiveGroup();
      if (!group) {
        setLoadErrorMessage(NO_ACTIVE_GROUP_MESSAGE);
        setLoadState('error');
        return;
      }
      const { from, to } = getMemberPaymentFilterDateRange(filter);
      const result = await memberService.getMemberPayments(group.id, memberId, { from, to });
      const filtered =
        filter.ledgerIds.length > 0
          ? result.items.filter(item => filter.ledgerIds.includes(item.ledgerId))
          : result.items;
      const sorted = [...filtered].sort((a, b) =>
        filter.sort === 'oldest'
          ? a.paidAt.localeCompare(b.paidAt)
          : b.paidAt.localeCompare(a.paidAt),
      );
      setTotalPaidAmount(sorted.reduce((sum, item) => sum + item.amount, 0));
      setPayments(sorted);
      setLoadState('ready');
    } catch (error) {
      setLoadErrorMessage(toErrorMessage(error));
      setLoadState('error');
    }
  }, [memberId, filter]);

  const loadLedgerOptions = useCallback(async () => {
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    try {
      const ledgers = await ledgerService.getAllLedgersInGroup(group.id);
      setLedgerOptions(ledgers.map(l => ({ id: l.id, name: l.name })));
    } catch {
      setLedgerOptions([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useFocusEffect(
    useCallback(() => {
      loadLedgerOptions();
    }, [loadLedgerOptions]),
  );

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (searchOpen) {
          closeSearch();
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, [searchOpen, closeSearch]),
  );

  if (loadState === 'loading' || loadState === 'error') {
    return (
      <ScreenContainer background="primary">
        <AppBar
          type="sub"
          title={MEMBER_PAYMENT_HISTORY_TITLE}
          onBackPress={() => navigation.goBack()}
        />
        <View style={styles.stateContainer}>
          <Text style={styles.stateText}>
            {loadState === 'loading' ? MEMBER_PAYMENT_LOADING : loadErrorMessage}
          </Text>
          {loadState === 'error' && (
            <Button
              label={MEMBER_MANAGE_RETRY_LABEL}
              onPress={load}
              hierarchy="secondary"
              style={{ alignSelf: 'center' }}
            />
          )}
        </View>
      </ScreenContainer>
    );
  }

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const filteredPayments = trimmedQuery
    ? payments.filter(
        item =>
          item.duesTitle.toLowerCase().includes(trimmedQuery) ||
          item.ledgerName.toLowerCase().includes(trimmedQuery),
      )
    : payments;
  const isFilterActive =
    filter.period !== DEFAULT_MEMBER_PAYMENT_FILTER.period ||
    filter.ledgerIds.length > 0 ||
    filter.sort !== DEFAULT_MEMBER_PAYMENT_FILTER.sort;
  const filterSummary = getFilterSummary(filter, ledgerOptions);

  const sections = groupPaymentsByDate(filteredPayments).map(group => ({
    title: formatDateHeader(group.date),
    data: group.items,
  }));

  return (
    <ScreenContainer background={searchOpen ? 'secondary' : 'primary'} edges={['top']}>
      <AppBar
        type="sub"
        title={MEMBER_PAYMENT_HISTORY_TITLE}
        onBackPress={searchOpen ? closeSearch : () => navigation.goBack()}
      />

      {searchOpen ? (
        <View style={styles.searchWrapper}>
          <SearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            placeholder={MEMBER_PAYMENT_SEARCH_PLACEHOLDER}
            variant="outline"
            autoFocus
          />
        </View>
      ) : (
        <View style={styles.header}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>{MEMBER_DETAIL_TOTAL_PAID_LABEL}</Text>
            <Text style={styles.summaryAmount}>{formatWon(totalPaidAmount)}</Text>
            <Text style={styles.summaryUnit}>{MEMBER_DETAIL_TOTAL_PAID_SUFFIX}</Text>
          </View>
        </View>
      )}

      <View style={styles.listSection}>
        {!searchOpen && (
          <>
            <View style={styles.filterBar}>
              <View style={styles.filterGroup}>
                {isFilterActive && (
                  <Pressable
                    style={styles.filterSummary}
                    onPress={() => setFilterSheetVisible(true)}
                  >
                    <Text style={styles.filterSummaryText} numberOfLines={1}>
                      {filterSummary}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => setFilterSheetVisible(true)}
                  hitSlop={8}
                  accessibilityLabel="필터"
                >
                  <Image source={FILTER_ICON} style={styles.toolIcon} />
                </Pressable>
              </View>
              <Pressable onPress={() => setSearchOpen(true)} hitSlop={8} accessibilityLabel="검색">
                <Image source={SEARCH_ICON} style={styles.toolIcon} />
              </Pressable>
            </View>
            <CountRow text={`${filteredPayments.length}${MEMBER_PAYMENT_COUNT_SUFFIX}`} />
            <Divider color={FILL_NEUTRAL_NORMAL} />
          </>
        )}

        {filteredPayments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {trimmedQuery ? MEMBER_MANAGE_SEARCH_EMPTY : MEMBER_PAYMENT_EMPTY}
            </Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item, index) => `${item.duesId}-${index}`}
            contentContainerStyle={[styles.listContent, { paddingBottom: 24 + insets.bottom }]}
            renderSectionHeader={({ section }) => (
              <Text style={styles.sectionHeader}>{section.title}</Text>
            )}
            renderItem={({ item }) => (
              <TransactionListItem
                label={item.ledgerName}
                itemName={item.duesTitle}
                amount={item.amount}
              />
            )}
          />
        )}
      </View>

      <MemberPaymentFilterSheet
        visible={filterSheetVisible}
        value={filter}
        ledgerOptions={ledgerOptions}
        onClose={() => setFilterSheetVisible(false)}
        onApply={setFilter}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  listSection: {
    flex: 1,
    marginTop: 16,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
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
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 69,
    borderRadius: 8,
    paddingHorizontal: 16,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
  },
  summaryLabel: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  summaryAmount: {
    ...TYPOGRAPHY.h3,
    color: FOREGROUND_PRIMARY,
    marginLeft: 4,
  },
  summaryUnit: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
    marginLeft: 2,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    height: 44,
    paddingHorizontal: 20,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  filterSummary: {
    flexShrink: 1,
  },
  filterSummaryText: {
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  toolIcon: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
  searchWrapper: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
    marginTop: 16,
    marginBottom: 10,
  },
});

export default MemberPaymentHistoryScreen;

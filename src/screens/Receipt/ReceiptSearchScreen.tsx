import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import SearchField from '../../components/Input/Search/SearchField';
import Button from '../../components/Input/Button/Button';
import CountRow from '../../components/Data Display/Lists/CountRow';
import ReceiptGrid from './ReceiptGrid';
import { getActiveGroup } from '../../types/group';
import type { Receipt } from '../../types/receipt';
import * as receiptService from '../../services/receiptService';
import { ApiError } from '../../services/apiClient';
import {
  API_ERROR_DEFAULT_MESSAGE,
  API_NETWORK_ERROR_MESSAGE,
  getApiErrorMessage,
  isNetworkError,
} from '../../constants/apiErrorMessages';
import {
  RECEIPT_ALBUM_COUNT_SUFFIX,
  RECEIPT_ALBUM_RETRY_LABEL,
  RECEIPT_ALBUM_TITLE,
  RECEIPT_SEARCH_EMPTY,
  RECEIPT_SEARCH_PLACEHOLDER,
} from '../../constants/receiptScreenText';
import { FOREGROUND_NEUTRAL_SUBTLE } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const SEARCH_DEBOUNCE_MS = 300;

type ReceiptSearchNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type SearchState = 'loading' | 'error' | 'ready';

function ReceiptSearchScreen() {
  const navigation = useNavigation<ReceiptSearchNavigationProp>();
  const [keyword, setKeyword] = useState('');
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [searchState, setSearchState] = useState<SearchState>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const loadMoreFailedRef = useRef(false);

  const toErrorMessage = (error: unknown): string => {
    if (isNetworkError(error)) {
      return API_NETWORK_ERROR_MESSAGE;
    }
    if (error instanceof ApiError) {
      return getApiErrorMessage(error.code, error.message);
    }
    return API_ERROR_DEFAULT_MESSAGE;
  };

  const search = useCallback(async (searchKeyword: string) => {
    const trimmed = searchKeyword.trim();
    const requestId = ++requestIdRef.current;
    setSearchState('loading');
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    try {
      const result = await receiptService.getReceipts(group.id, {
        keyword: trimmed || undefined,
        page: 0,
      });
      if (requestId !== requestIdRef.current) {
        return;
      }
      setReceipts(result.items);
      setPage(result.page);
      setHasMore(!result.last);
      loadMoreFailedRef.current = false;
      setSearchState('ready');
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setErrorMessage(toErrorMessage(error));
      setSearchState('error');
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    if (!keyword.trim()) {
      search(keyword);
      return;
    }
    debounceRef.current = setTimeout(() => {
      search(keyword);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword]);

  const loadMore = async () => {
    if (loadMoreFailedRef.current || isLoadingMore || !hasMore) {
      return;
    }
    const group = getActiveGroup();
    if (!group) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const nextPage = await receiptService.getReceipts(group.id, {
        keyword: keyword.trim() || undefined,
        page: page + 1,
      });
      setReceipts(current => [...current, ...nextPage.items]);
      setPage(nextPage.page);
      setHasMore(!nextPage.last);
    } catch {
      loadMoreFailedRef.current = true;
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handlePressReceipt = (item: Receipt) => {
    navigation.navigate('ReceiptDetail', {
      fileId: item.fileId,
      fileUrl: item.fileUrl,
      entryId: item.entryId,
      entryTitle: item.entryTitle,
      occurredOn: item.occurredOn,
    });
  };

  return (
    <ScreenContainer background="secondary">
      <AppBar type="sub" title={RECEIPT_ALBUM_TITLE} onBackPress={() => navigation.goBack()} />

      <View style={styles.body}>
        <SearchField
          value={keyword}
          onChangeText={setKeyword}
          placeholder={RECEIPT_SEARCH_PLACEHOLDER}
          variant="outline"
        />

        {searchState === 'loading' ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="small" />
          </View>
        ) : searchState === 'error' ? (
          <View style={styles.errorState}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <Button
              label={RECEIPT_ALBUM_RETRY_LABEL}
              onPress={() => search(keyword)}
              hierarchy="secondary"
              style={styles.retryButton}
            />
          </View>
        ) : (
          <>
            <View style={styles.countSection}>
              <CountRow text={`${receipts.length}${RECEIPT_ALBUM_COUNT_SUFFIX}`} />
            </View>
            <ReceiptGrid
              items={receipts}
              emptyText={RECEIPT_SEARCH_EMPTY}
              onEndReached={loadMore}
              onPressItem={handlePressReceipt}
            />
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 8,
  },
  countSection: {
    marginHorizontal: -20,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorState: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
    gap: 12,
  },
  errorText: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  retryButton: {
    marginTop: 4,
  },
});

export default ReceiptSearchScreen;

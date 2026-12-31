import { Pressable, ScrollView, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import DetailFieldRow from '../../components/Data Display/Lists/DetailFieldRow';
import Divider from '../../components/Data Display/Divider/Divider';
import Thumbnail from '../../components/Data Display/Image Placeholder/Thumbnail';
import { ATTACHMENT_SIZE } from '../../components/Input/Button/AttachmentAddButton';
import { transactionDetailLayoutStyles as layoutStyles } from '../Transactions/transactionDetailLayout';
import { formatWon } from '../../utils/currency';
import { formatFullDate } from '../../utils/dateHeader';
import {
  TRANSACTION_DATE_LABEL_EXPENSE,
  TRANSACTION_DATE_LABEL_INCOME,
} from '../../constants/ledgerScreenText';
import { TRANSACTION_REGISTER_RECEIPT_MAX } from '../../constants/transactionScreenText';
import {
  REPORT_ENTRY_DETAIL_LEDGER_LABEL,
  REPORT_ENTRY_DETAIL_MEMO_EMPTY_PLACEHOLDER,
  REPORT_ENTRY_DETAIL_MEMO_LABEL,
  REPORT_ENTRY_DETAIL_RECEIPT_LABEL,
  REPORT_ENTRY_DETAIL_TITLE,
  REPORT_ENTRY_DETAIL_TITLE_LABEL,
} from '../../constants/reportScreenText';

type ReportEntryDetailNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ReportEntryDetailRouteProp = RouteProp<RootStackParamList, 'ReportEntryDetail'>;

function ReportEntryDetailScreen() {
  const navigation = useNavigation<ReportEntryDetailNavigationProp>();
  const route = useRoute<ReportEntryDetailRouteProp>();
  const { ledgerName, entry } = route.params;
  const isIncome = entry.type === 'INCOME';

  return (
    <ScreenContainer background="secondary">
      <AppBar
        type="sub"
        title={REPORT_ENTRY_DETAIL_TITLE}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={layoutStyles.content}>
        <Text style={[layoutStyles.amountText, layoutStyles.amountSpacing]}>
          {isIncome ? '' : '-'}
          {formatWon(entry.amount)}원
        </Text>

        <DetailFieldRow
          label={isIncome ? TRANSACTION_DATE_LABEL_INCOME : TRANSACTION_DATE_LABEL_EXPENSE}
          value={formatFullDate(entry.occurredOn)}
        />
        <DetailFieldRow label={REPORT_ENTRY_DETAIL_TITLE_LABEL} value={entry.title} />
        <DetailFieldRow label={REPORT_ENTRY_DETAIL_LEDGER_LABEL} value={ledgerName} />
        <DetailFieldRow
          label={REPORT_ENTRY_DETAIL_MEMO_LABEL}
          value={entry.memo ?? ''}
          valuePlaceholder={REPORT_ENTRY_DETAIL_MEMO_EMPTY_PLACEHOLDER}
        />
        <View style={layoutStyles.dividerWrapper}>
          <Divider />
        </View>

        <View style={layoutStyles.section}>
          <View style={layoutStyles.sectionLabelRow}>
            <Text style={layoutStyles.receiptSectionLabel}>{REPORT_ENTRY_DETAIL_RECEIPT_LABEL}</Text>
            <Text style={layoutStyles.receiptCount}>
              <Text style={layoutStyles.receiptCountCurrent}>{entry.receiptFiles.length}</Text>
              /{TRANSACTION_REGISTER_RECEIPT_MAX}
            </Text>
          </View>
          <View style={layoutStyles.thumbnailRow}>
            {entry.receiptFiles.map(file => (
              <Pressable
                key={file.fileId}
                onPress={() =>
                  navigation.navigate('TransactionReceiptDetail', { fileUrl: file.fileUrl })
                }
              >
                <Thumbnail size={ATTACHMENT_SIZE} imageUrl={file.fileUrl} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

export default ReportEntryDetailScreen;

import { StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/Layout/ScreenContainer';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import AppBar from '../../components/Navigation/App bar/AppBar';
import AmountCard from '../../components/Data Display/Card/AmountCard';
import Divider from '../../components/Data Display/Divider/Divider';
import ReportEntryList from './ReportEntryList';
import { formatDateDot } from '../../utils/dueDate';
import { REPORT_DETAIL_PERIOD_LABEL } from '../../constants/reportScreenText';
import { FOREGROUND_NEUTRAL_SUBTLE } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

type ReportLedgerEntriesNavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ReportLedgerEntriesRouteProp = RouteProp<RootStackParamList, 'ReportLedgerEntries'>;

function ReportLedgerEntriesScreen() {
  const navigation = useNavigation<ReportLedgerEntriesNavigationProp>();
  const route = useRoute<ReportLedgerEntriesRouteProp>();
  const { ledgerName, startDate, endDate, totalIncome, totalExpense, entries } = route.params;

  return (
    <ScreenContainer
      background="primary"
      edges={['top']}
    >
      <AppBar type="sub" title={ledgerName} onBackPress={() => navigation.goBack()} />

      <View style={styles.header}>
        <Text style={styles.periodText}>
          {REPORT_DETAIL_PERIOD_LABEL} {formatDateDot(startDate)} - {formatDateDot(endDate)}
        </Text>

        <AmountCard type="incomeExpense" income={totalIncome} expense={totalExpense} />
      </View>

      <Divider />

      <ReportEntryList
        sheet
        showLedgerName={false}
        entries={entries.map(entry => ({ ...entry, ledgerName }))}
        onPressEntry={entry =>
          navigation.navigate('ReportEntryDetail', { ledgerName, entry })
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  periodText: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default ReportLedgerEntriesScreen;

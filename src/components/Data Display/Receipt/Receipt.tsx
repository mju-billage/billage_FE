import { StyleSheet, Text, View } from 'react-native';
import { formatWon } from '../../../utils/currency';
import {
  BORDER_NEUTRAL_NORMAL,
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type ReceiptItem = {
  name: string;
  quantity: number | null;
  amount: number | null;
};

type ReceiptProps = {
  items: ReceiptItem[];
  total: number;
};

function Receipt({ items, total }: ReceiptProps) {
  return (
    <View>
      <View style={styles.headerBox}>
        <Text style={[styles.headerCell, styles.nameCell]}>상품명</Text>
        <Text style={[styles.headerCell, styles.quantityCell]}>수량</Text>
        <Text style={[styles.headerCell, styles.amountCell]}>금액</Text>
      </View>
      <View style={styles.dividerWrap}>
        <View style={styles.divider} />
      </View>
      <View style={styles.itemsBox}>
        {items.map((item, index) => (
          <View key={`${item.name}-${index}`} style={styles.row}>
            <Text style={[styles.cell, styles.nameCell]}>{item.name}</Text>
            <Text style={[styles.cell, styles.quantityCell]}>
              {item.quantity ?? ''}
            </Text>
            <Text style={[styles.cell, styles.amountCell]}>
              {item.amount != null ? formatWon(item.amount) : ''}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.dividerWrap}>
        <View style={styles.divider} />
      </View>
      <View style={styles.footerBox}>
        <Text style={styles.totalLabel}>합계</Text>
        <Text style={styles.totalValue}>{formatWon(total)}</Text>
      </View>
    </View>
  );
}

const RADIUS = 8;

const styles = StyleSheet.create({
  headerBox: {
    flexDirection: 'row',
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderRadius: RADIUS,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerCell: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  dividerWrap: {
    marginHorizontal: 16,
  },
  divider: {
    height: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: BORDER_NEUTRAL_NORMAL,
  },
  itemsBox: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderRadius: RADIUS,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    ...TYPOGRAPHY.body2,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  nameCell: {
    flex: 2,
  },
  quantityCell: {
    flex: 1,
    textAlign: 'center',
  },
  amountCell: {
    flex: 1,
    textAlign: 'right',
  },
  footerBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: FILL_NEUTRAL_NORMAL,
    borderRadius: RADIUS,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  totalLabel: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_SECONDARY,
  },
  totalValue: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
});

export default Receipt;

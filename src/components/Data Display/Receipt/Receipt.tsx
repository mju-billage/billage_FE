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
      <View style={styles.itemsBox}>
        <DashedDivider />
        {items.map((item, index) => (
          <View key={`${item.name}-${index}`} style={styles.row}>
            <Text style={[styles.cell, styles.nameCell]}>{item.name}</Text>
            <Text style={[styles.cell, styles.quantityCell]}>
              {item.quantity ?? ''}
            </Text>
            <Text style={[styles.cell, styles.amountCell]}>
              {item.amount != null ? `${formatWon(item.amount)}원` : ''}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.footerBox}>
        <DashedDivider />
        <Text style={styles.totalLabel}>합계</Text>
        <Text style={styles.totalValue}>{formatWon(total)}원</Text>
      </View>
    </View>
  );
}

// 세로 공간을 차지하지 않도록 아래 박스 윗변에 겹쳐 그린다. 안드로이드에서 점선이 확실히 나오게
// 네 변 테두리를 가진 자식을 1px 창으로 잘라 윗변만 보여준다.
function DashedDivider() {
  return (
    <View style={styles.dividerClip}>
      <View style={styles.divider} />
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
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  dividerClip: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    overflow: 'hidden',
  },
  divider: {
    height: 2,
    borderWidth: 1,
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
    flex: 1,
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

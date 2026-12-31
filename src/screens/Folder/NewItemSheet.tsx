import { StyleSheet } from 'react-native';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import Menu from '../../components/Navigation/Menu/Menu';
import type { MenuItem } from '../../components/Navigation/Menu/Menu';
import {
  NEW_ITEM_SHEET_LEDGER_LABEL,
  NEW_ITEM_SHEET_FOLDER_LABEL,
} from '../../constants/folderScreenText';
import { FOREGROUND_PRIMARY } from '../../constants/colors';

const LEDGER_ICON = require('../../assets/icons/content/DocumentAdd.png');
const FOLDER_ICON = require('../../assets/icons/content/Folder Add.png');

const NEW_ITEM_MENU_ITEMS: MenuItem[] = [
  { key: 'ledger', label: NEW_ITEM_SHEET_LEDGER_LABEL, icon: LEDGER_ICON },
  { key: 'folder', label: NEW_ITEM_SHEET_FOLDER_LABEL, icon: FOLDER_ICON },
];

type NewItemSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPressNewLedger: () => void;
  onPressNewFolder: () => void;
};

function NewItemSheet({
  visible,
  onClose,
  onPressNewLedger,
  onPressNewFolder,
}: NewItemSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Menu
        sections={[NEW_ITEM_MENU_ITEMS]}
        onSelect={key => (key === 'ledger' ? onPressNewLedger() : onPressNewFolder())}
        itemStyle={styles.menuItem}
        iconStyle={styles.menuIcon}
        labelStyle={styles.menuLabel}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  // BottomSheet 가 이미 좌우 20 패딩을 주므로, Menu 항목 자체의 20 패딩과 겹치지
  // 않게 마진으로 상쇄한다 — 실제 여백은 BottomSheet 쪽 20만 남는다.
  menuItem: {
    marginHorizontal: -20,
    paddingVertical: 12,
    gap: 8,
  },
  menuIcon: {
    width: 24,
    height: 24,
    tintColor: FOREGROUND_PRIMARY,
  },
  menuLabel: {
    color: FOREGROUND_PRIMARY,
  },
});

export default NewItemSheet;

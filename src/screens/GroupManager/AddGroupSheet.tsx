import { StyleSheet, Text } from 'react-native';
import BottomSheet from '../../components/Feedback/Dialogs/BottomSheet';
import Menu from '../../components/Navigation/Menu/Menu';
import { FOREGROUND_PRIMARY } from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';
import {
  ADD_GROUP_CREATE_LABEL,
  ADD_GROUP_JOIN_LABEL,
  ADD_GROUP_SHEET_TITLE,
} from '../../constants/groupManagerScreenText';

const GROUP_ICON = require('../../assets/icons/user/Group.png');
const LOCK_ICON = require('../../assets/icons/system/Lock.png');

type AddGroupSheetKey = 'create' | 'join';

type AddGroupSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (key: AddGroupSheetKey) => void;
};

function AddGroupSheet({ visible, onClose, onSelect }: AddGroupSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={styles.sheetTitle}>{ADD_GROUP_SHEET_TITLE}</Text>
      <Menu
        sections={[
          [
            { key: 'create', label: ADD_GROUP_CREATE_LABEL, icon: GROUP_ICON },
            { key: 'join', label: ADD_GROUP_JOIN_LABEL, icon: LOCK_ICON },
          ],
        ]}
        onSelect={key => onSelect(key as AddGroupSheetKey)}
        itemStyle={styles.menuItem}
        iconStyle={styles.menuIcon}
        labelStyle={styles.menuLabel}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetTitle: {
    ...TYPOGRAPHY.subtitle1,
    color: FOREGROUND_PRIMARY,
    marginBottom: 12,
  },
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

export default AddGroupSheet;

import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Menu from '../../components/Navigation/Menu/Menu';
import { getActiveGroup, getCachedGroups } from '../../types/group';
import { GROUP_SWITCHER_ADD_ALL } from '../../constants/groupManagerScreenText';
import {
  BORDER_NEUTRAL_NORMAL,
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  OVERLAY_MENU_BACKDROP,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const ALL_GROUPS_KEY = '__all_groups__';
const PLUS_ICON = require('../../assets/icons/action/Plus.png');

type GroupSwitcherMenuProps = {
  visible: boolean;
  onClose: () => void;
  onSelectGroup: (groupId: string) => void;
  onPressAllGroups: () => void;
};

function GroupSwitcherMenu({
  visible,
  onClose,
  onSelectGroup,
  onPressAllGroups,
}: GroupSwitcherMenuProps) {
  if (!visible) {
    return null;
  }

  const groups = [...getCachedGroups()].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const activeGroupId = getActiveGroup()?.id;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.menuWrapper}>
          <Menu
            selectedKey={activeGroupId}
            labelStyle={styles.label}
            selectedLabelStyle={styles.selectedLabel}
            iconStyle={styles.icon}
            sections={[
              groups.map(group => ({ key: group.id, label: group.name })),
              [{ key: ALL_GROUPS_KEY, label: GROUP_SWITCHER_ADD_ALL, icon: PLUS_ICON }],
            ]}
            onSelect={key => {
              if (key === ALL_GROUPS_KEY) {
                onPressAllGroups();
              } else {
                onSelectGroup(key);
              }
            }}
          />
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: OVERLAY_MENU_BACKDROP,
  },
  label: {
    color: FOREGROUND_PRIMARY,
  },
  // 선택 색(FOREGROUND_SECONDARY)은 Menu 기본값을 두고, 덧붙는 bold 만 subtitle4 굵기로 되돌린다.
  selectedLabel: {
    ...TYPOGRAPHY.subtitle4,
  },
  icon: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_PRIMARY,
  },
  menuWrapper: {
    position: 'absolute',
    top: 48,
    left: 24,
    width: 200,
    paddingVertical: 8,
    paddingHorizontal: 0,
    backgroundColor: FILL_NEUTRAL_SUBTLE,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: BORDER_NEUTRAL_NORMAL,
  },
});

export default GroupSwitcherMenu;

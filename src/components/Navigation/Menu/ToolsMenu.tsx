import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Avatar from '../../Data Display/Avatar/Avatar';
import Chip from '../../Data Display/Chips/Chip';
import Divider from '../../Data Display/Divider/Divider';
import GraphicIcon from '../../Data Display/Graphic Icon/GraphicIcon';
import {
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_SECONDARY,
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../../assets/icons/nav/Chevron Right.png');
const CHECK_ICON = require('../../../assets/icons/action/Check.png');

export type ToolsMenuItemType = 'icon' | 'avatar';

export type ToolsMenuItem = {
  key: string;
  itemType?: ToolsMenuItemType;
  icon?: ImageSourcePropType;
  avatarUri?: string | null;
  label: string;
  tag?: string;
  tagVariant?: 'default' | 'badge';
  /** 뎁스 없는 항목(예: 앱 버전 정보)은 false 로 꺾쇠(`>`)를 뺀다. 기본 true. */
  showChevron?: boolean;
  onPress: () => void;
};

export type ToolsMenuSection = {
  title?: string;
  items: ToolsMenuItem[];
};

type ToolsMenuProps = {
  sections: ToolsMenuSection[];
  showTitle?: boolean;
  selectedKey?: string;
  flush?: boolean;
};

function ToolsMenu({
  sections,
  showTitle = true,
  selectedKey,
  flush = false,
}: ToolsMenuProps) {
  return (
    <View>
      {sections.map((section, sectionIndex) => (
        <View
          key={sectionIndex}
          style={[
            styles.section,
            flush && sectionIndex === sections.length - 1 && styles.sectionFlush,
          ]}
        >
          {sectionIndex > 0 && (
            <View style={styles.dividerWrapper}>
              <Divider />
            </View>
          )}
          {showTitle && section.title && (
            <Text style={styles.sectionTitle}>{section.title}</Text>
          )}
          {section.items.map(item => {
            const isAvatar = item.itemType === 'avatar';
            const selected = item.key === selectedKey;
            return (
              <Pressable
                key={item.key}
                style={({ pressed }) => [
                  styles.item,
                  pressed && styles.itemPressed,
                ]}
                onPress={item.onPress}
              >
                {isAvatar ? (
                  item.avatarUri ? (
                    <Avatar type="image" imageUri={item.avatarUri} size="sm" />
                  ) : (
                    <Avatar type="icon" size="sm" style="neutral" />
                  )
                ) : (
                  item.icon && <GraphicIcon icon={item.icon} />
                )}
                <View style={styles.itemTextRow}>
                  <Text style={styles.itemLabel}>{item.label}</Text>
                  {item.tag && (
                    <Chip label={item.tag} removable={false} variant={item.tagVariant} />
                  )}
                </View>
                <View style={styles.rightIcons}>
                  {item.showChevron !== false && (
                    <Image source={CHEVRON_RIGHT_ICON} style={styles.chevron} />
                  )}
                  {selected && (
                    <Image source={CHECK_ICON} style={styles.check} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 20,
  },
  sectionFlush: {
    marginBottom: 0,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_NEUTRAL_NORMAL,
    paddingHorizontal: 16,
    marginTop: 6,
    marginBottom: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  dividerWrapper: {
    marginBottom: 12,
  },
  itemPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  itemTextRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemLabel: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
  },
  chevron: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
  rightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  check: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_SECONDARY,
  },
});

export default ToolsMenu;

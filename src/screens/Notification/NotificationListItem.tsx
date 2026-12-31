import { ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import GraphicIcon from '../../components/Data Display/Graphic Icon/GraphicIcon';
import type {
  NotificationCategory,
  NotificationItem,
} from '../../services/supportService';
import { formatRelativeTime } from '../../utils/relativeTime';
import {
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  NAVY_800,
} from '../../constants/colors';
import { TYPOGRAPHY } from '../../constants/typography';

const CATEGORY_ICONS: Record<NotificationCategory, ImageSourcePropType> = {
  APPROVAL: require('../../assets/icons/action/Check.png'),
  DUES: require('../../assets/icons/action/Dues.png'),
  GROUP_ACTIVITY: require('../../assets/icons/user/Member Add.png'),
  NOTICE: require('../../assets/icons/system/Version.png'),
  MARKETING: require('../../assets/icons/system/Version.png'),
};
const BRACKET_PATTERN = /(\[[^\]]+\])/g;

type NotificationListItemProps = {
  item: NotificationItem;
  onPress: () => void;
};

function NotificationListItem({ item, onPress }: NotificationListItemProps) {
  const lines = item.body.split('\n');

  return (
    <Pressable style={styles.container} onPress={onPress}>
      <GraphicIcon icon={CATEGORY_ICONS[item.category]} variant="secondary" size={32} />
      <View style={styles.content}>
        <View style={styles.textColumn}>
          <Text style={[styles.title, !item.readAt && styles.titleUnread]}>
            {item.title}
          </Text>
          <View>
            {lines.map((line, index) => (
              <Text key={index} style={styles.description}>
                {renderHighlightedLine(line)}
              </Text>
            ))}
          </View>
        </View>
        <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
      </View>
    </Pressable>
  );
}

function renderHighlightedLine(line: string) {
  return line.split(BRACKET_PATTERN).map((part, index) => {
    const isHighlighted = part.startsWith('[') && part.endsWith(']');
    return (
      <Text key={index} style={[isHighlighted && styles.highlightedText]}>
        {part}
      </Text>
    );
  });
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 12,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 2,
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  titleUnread: {
    fontWeight: 'bold',
  },
  time: {
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  description: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  highlightedText: {
    fontWeight: 'bold',
    color: NAVY_800,
  },
});

export default NotificationListItem;

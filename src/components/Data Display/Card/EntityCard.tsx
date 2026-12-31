import { StyleSheet, Text, View } from 'react-native';
import Avatar from '../Avatar/Avatar';
import GraphicIcon from '../Graphic Icon/GraphicIcon';
import Chip from '../Chips/Chip';
import CardBase from './CardBase';
import {
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

const PLUS_ICON = require('../../../assets/icons/action/Plus.png');

type EntityCardProps =
  | {
      type: 'profile';
      name: string;
      roleLabel?: string;
      email?: string;
      avatarUri?: string;
    }
  | {
      type: 'profileEdit';
      name: string;
      roleLabel?: string;
      avatarUri?: string;
    }
  | {
      type: 'group';
      groupName: string;
      label?: string;
      memberCount: number;
      onPress?: () => void;
    }
  | { type: 'newGroup'; onPress: () => void };

function EntityCard(props: EntityCardProps) {
  if (props.type === 'newGroup') {
    return (
      <CardBase
        onPress={props.onPress}
        style={styles.newGroupCard}
      >
        <GraphicIcon icon={PLUS_ICON} variant="secondary" />
        <Text style={styles.newGroupLabel}>새로운 모임 추가하기</Text>
      </CardBase>
    );
  }

  if (props.type === 'group') {
    return (
      <CardBase
        onPress={props.onPress}
        style={styles.groupCard}
      >
        <View>
          <Text style={styles.groupName}>{props.groupName}</Text>
          <Text style={styles.memberCount}>모임원 {props.memberCount}명</Text>
        </View>
        {props.label && (
          <View>
            <Chip label={props.label} removable={false} />
          </View>
        )}
      </CardBase>
    );
  }

  return (
    <CardBase>
      <View style={styles.profileRow}>
        {props.avatarUri ? (
          <Avatar type="image" imageUri={props.avatarUri} />
        ) : (
          <Avatar type="initial" initial={props.name.slice(0, 1)} />
        )}
        <View style={styles.profileTextColumn}>
          <View style={styles.groupHeader}>
            <Text style={styles.groupName}>{props.name}</Text>
            {props.roleLabel && (
              <Chip label={props.roleLabel} removable={false} />
            )}
          </View>
          {props.type === 'profile' && props.email && (
            <Text style={styles.email}>{props.email}</Text>
          )}
        </View>
      </View>
    </CardBase>
  );
}

const styles = StyleSheet.create({
  newGroupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 70,
  },
  newGroupLabel: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupName: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
  },
  memberCount: {
    ...TYPOGRAPHY.body3,
    marginTop: 2,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileTextColumn: {
    gap: 4,
  },
  email: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default EntityCard;

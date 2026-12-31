import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import CheckBox from './CheckBox';
import {
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_SECONDARY,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import {
  AGREEMENT_TAG_REQUIRED,
  AGREEMENT_TAG_OPTIONAL,
} from '../../../constants/commonText';
import { TYPOGRAPHY } from '../../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../../assets/icons/nav/Chevron Right.png');

type AgreementCheckboxRowProps = {
  label: string;
  checked: boolean;
  onToggle: () => void;
  tag?: typeof AGREEMENT_TAG_REQUIRED | typeof AGREEMENT_TAG_OPTIONAL;
  onPressDetail?: () => void;
  emphasized?: boolean;
};

function AgreementCheckboxRow({
  label,
  checked,
  onToggle,
  tag,
  onPressDetail,
  emphasized = false,
}: AgreementCheckboxRowProps) {
  return (
    <View style={styles.row}>
      <Pressable style={styles.tapArea} onPress={onToggle}>
        <View style={styles.checkboxSlot}>
          <CheckBox checked={checked} onToggle={onToggle} />
        </View>
        <Text style={[styles.label, emphasized && styles.labelEmphasized]}>
          {label}
          {tag && (
            <Text style={tag === AGREEMENT_TAG_REQUIRED ? styles.tagRequired : undefined}> ({tag})</Text>
          )}
        </Text>
      </Pressable>
      {onPressDetail && (
        <Pressable onPress={onPressDetail} hitSlop={8}>
          <Image source={CHEVRON_RIGHT_ICON} style={styles.chevron} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  tapArea: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkboxSlot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  label: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_PRIMARY,
  },
  labelEmphasized: {
    ...TYPOGRAPHY.subtitle3,
    color: FOREGROUND_PRIMARY,
  },
  tagRequired: {
    color: FOREGROUND_SECONDARY,
  },
  chevron: {
    width: 20,
    height: 20,
    tintColor: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default AgreementCheckboxRow;

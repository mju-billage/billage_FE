import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Chip from '../Chips/Chip';
import CardBase from './CardBase';
import {
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';
import { FONT_WEIGHT, TYPOGRAPHY } from '../../../constants/typography';

const CHEVRON_RIGHT_ICON = require('../../../assets/icons/nav/Chevron Right.png');

type InfoCardField = {
  label: string;
  value?: string;
  required?: boolean;
};

type InfoCardProps = {
  fields: InfoCardField[];
  tags?: string[];
  tagsReadOnly?: boolean;
  onRemoveTag?: (index: number) => void;
  onAddTag?: () => void;
  memo?: string;
  memoPlaceholder?: string;
};

function InfoCard({
  fields,
  tags,
  tagsReadOnly = false,
  onRemoveTag,
  onAddTag,
  memo,
  memoPlaceholder = '메모를 입력해주세요.',
}: InfoCardProps) {
  return (
    <CardBase>
      {fields.map(field => (
        <View key={field.label} style={styles.fieldColumn}>
          <Text style={styles.fieldLabel}>
            {field.label}
            {field.required && <Text style={styles.required}>*</Text>}
          </Text>
          <Text
            style={[styles.fieldValue, !field.value && styles.fieldValueEmpty]}
          >
            {field.value}
          </Text>
        </View>
      ))}

      {tags && (
        <View style={styles.tagSection}>
          <View style={styles.tagHeaderRow}>
            <Text style={styles.fieldLabel}>
              태그
              {!tagsReadOnly && <Text style={styles.required}>*</Text>}
            </Text>
            {onAddTag && !tagsReadOnly && (
              <Pressable style={styles.addTagRow} onPress={onAddTag}>
                <Text style={styles.addTagText}>추가하기</Text>
                <Image source={CHEVRON_RIGHT_ICON} style={styles.chevron} />
              </Pressable>
            )}
          </View>
          <View style={styles.tagList}>
            {tags.map((tag, index) => (
              <Chip
                key={`${tag}-${index}`}
                label={tag}
                removable={!tagsReadOnly}
                onRemove={() => onRemoveTag?.(index)}
              />
            ))}
          </View>
        </View>
      )}

      {memo !== undefined && (
        <View style={styles.memoSection}>
          <Text style={styles.fieldLabel}>메모</Text>
          <Text style={memo ? styles.memoText : styles.memoPlaceholder}>
            {memo || memoPlaceholder}
          </Text>
        </View>
      )}
    </CardBase>
  );
}

const styles = StyleSheet.create({
  fieldColumn: {
    gap: 4,
    paddingVertical: 6,
  },
  fieldLabel: {
    ...TYPOGRAPHY.caption,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  required: {
    color: FOREGROUND_SECONDARY,
  },
  fieldValue: {
    ...TYPOGRAPHY.subtitle4,
  },
  fieldValueEmpty: {
    ...TYPOGRAPHY.body2,
    color: FOREGROUND_DISABLED,
  },
  tagSection: {
    marginTop: 8,
  },
  tagHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  addTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addTagText: {
    fontFamily: TYPOGRAPHY.body3.fontFamily,
    fontSize: 12,
    fontWeight: FONT_WEIGHT.medium,
    lineHeight: 16,
    letterSpacing: 0,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  chevron: {
    width: 14,
    height: 14,
    marginTop: 1,
    tintColor: FOREGROUND_SECONDARY,
  },
  memoSection: {
    marginTop: 12,
  },
  memoText: {
    ...TYPOGRAPHY.body3,
    marginTop: 4,
  },
  memoPlaceholder: {
    ...TYPOGRAPHY.body3,
    marginTop: 4,
    color: FOREGROUND_DISABLED,
  },
});

export default InfoCard;

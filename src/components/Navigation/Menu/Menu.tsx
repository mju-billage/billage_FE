import {
  Image,
  ImageSourcePropType,
  ImageStyle,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Divider from '../../Data Display/Divider/Divider';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_PRIMARY,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

export type MenuItem = {
  key: string;
  label: string;
  icon?: ImageSourcePropType;
  destructive?: boolean;
};

type MenuProps = {
  sections: MenuItem[][];
  selectedKey?: string;
  onSelect: (key: string) => void;
  showIcon?: boolean;
  /** 항목 하나의 레이아웃(패딩·마진)을 덮어쓴다 — 바텀시트처럼 바깥에서 이미 좌우 여백을 준 경우용(옵트인). */
  itemStyle?: StyleProp<ViewStyle>;
  /** 아이콘/텍스트 색상·크기를 덮어쓴다(옵트인) — 기본은 neutral-normal 텍스트 + 18px 아이콘. */
  iconStyle?: StyleProp<ImageStyle>;
  labelStyle?: StyleProp<TextStyle>;
  /** 선택된 항목의 글자에만 마지막에 덧씌운다 — 기본 선택 스타일(굵게)을 바꿔야 하는 경우용(옵트인). */
  selectedLabelStyle?: StyleProp<TextStyle>;
};

function Menu({
  sections,
  selectedKey,
  onSelect,
  showIcon = true,
  itemStyle,
  iconStyle,
  labelStyle,
  selectedLabelStyle,
}: MenuProps) {
  return (
    <View >
      {sections.map((section, sectionIndex) => (
        <View key={sectionIndex}>
          {sectionIndex > 0 && (
            <View style={styles.dividerWrapper}>
              <Divider />
            </View>
          )}
          {section.map(item => {
            const selected = item.key === selectedKey;
            return (
              <Pressable
                key={item.key}
                style={({ pressed }) => [
                  styles.item,
                  itemStyle,
                  pressed && styles.itemPressed,
                ]}
                onPress={() => onSelect(item.key)}
              >
                {showIcon && item.icon && (
                  <Image
                    source={item.icon}
                    style={[styles.icon, iconStyle, selected && styles.iconSelected]}
                  />
                )}
                <Text
                  style={[
                    styles.label,
                    labelStyle,
                    selected && styles.labelSelected,
                    selected && selectedLabelStyle,
                    item.destructive && styles.labelDestructive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 32,
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 8,
  },
  itemPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  dividerWrapper: {
    marginHorizontal: 20,
    marginVertical: 8,
  },
  icon: {
    width: 18,
    height: 18,
    tintColor: FOREGROUND_NEUTRAL_NORMAL,
  },
  iconSelected: {
    tintColor: FOREGROUND_SECONDARY,
  },
  label: {
    ...TYPOGRAPHY.subtitle4,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  labelSelected: {
    color: FOREGROUND_SECONDARY,
    fontWeight: 'bold',
  },
  labelDestructive: {
    color: FOREGROUND_PRIMARY,
  },
});

export default Menu;

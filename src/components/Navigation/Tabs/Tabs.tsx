import { Image, ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  FILL_NEUTRAL_NORMAL,
  FOREGROUND_DISABLED,
  FOREGROUND_SECONDARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

export type TabItem<T extends string> = {
  label: string;
  value: T;
  icon?: ImageSourcePropType;
};

type TabsProps<T extends string> = {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  showIcon?: boolean;
  fullWidth?: boolean;
};

function Tabs<T extends string>({
  items,
  value,
  onChange,
  showIcon = true,
  fullWidth = false,
}: TabsProps<T>) {
  return (
    <View style={styles.row}>
      {items.map(item => {
        const selected = item.value === value;
        return (
          <Pressable
            key={item.value}
            style={({ pressed }) => [
              styles.tab,
              fullWidth && styles.tabFullWidth,
              pressed && styles.tabPressed,
            ]}
            onPress={() => onChange(item.value)}
          >
            <View style={[styles.tabContent, selected && styles.tabContentSelected]}>
              {showIcon && item.icon && (
                <Image
                  source={item.icon}
                  style={[styles.icon, selected && styles.iconSelected]}
                />
              )}
              <Text style={[styles.label, selected && styles.labelSelected]}>
                {item.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
  },
  tabFullWidth: {
    paddingHorizontal: 0,
  },
  tabPressed: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  tabContentSelected: {
    borderBottomWidth: 2,
    borderBottomColor: FOREGROUND_SECONDARY,
  },
  icon: {
    width: 16,
    height: 16,
    tintColor: FOREGROUND_DISABLED,
  },
  iconSelected: {
    tintColor: FOREGROUND_SECONDARY,
  },
  label: {
    ...TYPOGRAPHY.button,
    color: FOREGROUND_DISABLED,
  },
  labelSelected: {
    color: FOREGROUND_SECONDARY,
    fontWeight: 'bold',
  },
});

export default Tabs;

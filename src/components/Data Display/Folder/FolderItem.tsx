import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import {
  BACKGROUND_PRIMARY,
  BASIC_0,
  BORDER_NEUTRAL_NORMAL,
  FILL_NEUTRAL_SUBTLE,
  FILL_NEUTRAL_NORMAL,
  FILL_SECONDARY_BOLD,
  FOLDER_BACKGROUND,
  FOLDER_FRONT,
  FOREGROUND_DISABLED,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';
import Svg, { Path } from 'react-native-svg';

export const FOLDER_GRID_COLUMNS = 3;
export const FOLDER_GRID_COLUMN_GAP = 8;
const GRID_SCREEN_HORIZONTAL_PADDING = 20;
function getGridItemWidth(windowWidth: number): number {
  return (
    (windowWidth -
      GRID_SCREEN_HORIZONTAL_PADDING * 2 -
      FOLDER_GRID_COLUMN_GAP * (FOLDER_GRID_COLUMNS - 1)) /
    FOLDER_GRID_COLUMNS
  );
}

type FolderItemKind = 'folder' | 'ledger';
type FolderItemLayout = 'grid' | 'list';
type FolderItemIconVariant = 'default' | 'folder';

type FolderItemProps = {
  kind: FolderItemKind;
  name: string;
  subtitle: string;
  layout?: FolderItemLayout;
  selected?: boolean;
  disabled?: boolean;
  hasItems?: boolean;
  onPress?: () => void;
  /** 'folder' 면 kind가 'ledger' 여도 폴더+장부 조합 아이콘을 그린다(FE-39, 통계 화면 전용). 폴더 탭은 영향 없음. */
  iconVariant?: FolderItemIconVariant;
};

/** list 레이아웃에서 쓰는 축소 아이콘 비율(Figma Folder 컴포넌트 .Item Size=Sm 기준: 폴더 40×32, 장부 38×32). */
const FOLDER_LIST_SCALE = 40 / 65;
const LEDGER_LIST_SCALE = 38 / 60;

const TabShape = ({ fill, scale }: { fill: string; scale: number }) => (
  <Svg
    width={65 * scale}
    height={51 * scale}
    viewBox="0 0 65 51"
    style={graphicStyles.tabSvg}
  >
    <Path
      d="M0,4 C0,1.79 1.79,0 4,0 L22.5,0 C26.5,0 25.87,5 28.87,5 L61,5 C63.21,5 65,6.79 65,9 V47 C65,49.21 63.21,51 61,51 H4 C1.79,51 0,49.21 0,47 Z"
      fill={fill}
    />
  </Svg>
);

export function FolderGraphic({ hasItems, scale = 1 }: { hasItems: boolean; scale?: number }) {
  return (
    <View style={{ width: 65 * scale, height: 51 * scale, position: 'relative' }}>
      <TabShape fill={FOLDER_BACKGROUND} scale={scale} />
      {hasItems && (
        <View
          style={[
            graphicStyles.ledgerPeek,
            {
              top: 8 * scale,
              width: 62 * scale,
              left: 1.5 * scale,
              height: 5 * scale,
              borderRadius: 1 * scale,
            },
          ]}
        />
      )}
      <View
        style={[
          graphicStyles.folderBody,
          { top: 10 * scale, height: 41 * scale, width: 65 * scale, borderRadius: 3 * scale },
        ]}
      />
    </View>
  );
}

function LedgerGraphic({ scale = 1 }: { scale?: number }) {
  return (
    <View
      style={[
        graphicStyles.ledger,
        {
          width: 60 * scale,
          height: 50 * scale,
          gap: 12 * scale,
          borderRadius: 4 * scale,
          paddingHorizontal: 6 * scale,
        },
      ]}
    >
      <View style={graphicStyles.ledgerLine} />
      <View style={graphicStyles.ledgerLine} />
      <View style={graphicStyles.ledgerLine} />
    </View>
  );
}

function FolderItem({
  kind,
  name,
  subtitle,
  layout = 'grid',
  selected = false,
  disabled = false,
  hasItems = true,
  onPress,
  iconVariant = 'default',
}: FolderItemProps) {
  const { width: windowWidth } = useWindowDimensions();
  const gridItemWidth = useMemo(() => getGridItemWidth(windowWidth), [windowWidth]);
  const showFolderGraphic = kind === 'folder' || iconVariant === 'folder';

  return (
    <Pressable
      style={[
        styles.container,
        layout === 'list' ? styles.listLayout : [styles.gridLayout, { width: gridItemWidth }],
        selected && styles.selected,
        layout === 'list' && (selected || disabled) && styles.selectedList,
        disabled && styles.disabled,
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      {layout === 'list' ? (
        <View style={styles.iconSlot}>
          {showFolderGraphic ? (
            <FolderGraphic hasItems={hasItems} scale={FOLDER_LIST_SCALE} />
          ) : (
            <LedgerGraphic scale={LEDGER_LIST_SCALE} />
          )}
        </View>
      ) : showFolderGraphic ? (
        <FolderGraphic hasItems={hasItems} />
      ) : (
        <LedgerGraphic />
      )}
      <View
        style={
          layout === 'list' ? styles.listTextColumn : styles.gridTextColumn
        }
      >
        <Text style={[styles.name, disabled && styles.textDisabled]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.subtitle, disabled && styles.textDisabled]}>{subtitle}</Text>
      </View>
    </Pressable>
  );
}

const graphicStyles = StyleSheet.create({
  tabSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },

  folderBodyBackGround: {
    position: 'absolute',
    top: 3,
    left: 10,
    right: 0,
    height: 12,
    backgroundColor: FILL_SECONDARY_BOLD,
    borderTopRightRadius: 3,
  },
  ledgerPeek: {
    position: 'absolute',
    backgroundColor: FILL_NEUTRAL_SUBTLE,
  },
  folderBody: {
    position: 'absolute',
    left: 0,
    backgroundColor: FOLDER_FRONT,
  },
  ledger: {
    justifyContent: 'center',
    backgroundColor: BASIC_0,
    borderWidth: 1,
    borderColor: BORDER_NEUTRAL_NORMAL,
  },
  ledgerLine: {
    height: 1,
    borderRadius: 1,
    backgroundColor: BORDER_NEUTRAL_NORMAL,
  },
  ledgerLineShort: {
    width: '70%',
  },
});

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  gridLayout: {
    alignItems: 'center',
  },
  listLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  iconSlot: {
    width: 40,
    alignItems: 'center',
  },
  selected: {
    backgroundColor: BACKGROUND_PRIMARY,
  },
  selectedList: {
    borderRadius: 0,
  },
  disabled: {
    backgroundColor: FILL_NEUTRAL_NORMAL,
  },
  textDisabled: {
    color: FOREGROUND_DISABLED,
  },
  gridTextColumn: {
    alignItems: 'center',
    marginTop: 8,
  },
  listTextColumn: {
    flex: 1,
  },
  name: {
    ...TYPOGRAPHY.body2,
    color: FOREGROUND_PRIMARY,
  },
  subtitle: {
    ...TYPOGRAPHY.overline,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
});

export default FolderItem;

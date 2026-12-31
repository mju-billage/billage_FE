import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type FolderTabShapeProps = {
  fill: string;
  /** 카드 위로 튀어나오는 높이(옵트인, 기본 20). 탭 높이는 그 두 배라 기울기가 끝나는 자리는 같다. */
  overhang?: number;
};

function FolderTabShape({ fill, overhang }: FolderTabShapeProps) {
  return (
    <View
      style={[
        styles.wrapper,
        overhang != null && { top: -overhang, height: overhang * 2 },
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 36"
        preserveAspectRatio="none"
      >
        <Path
          d="M0,36 L0,10 C0,4.5 4.5,0 10,0 L45,0 L100,36 Z"
          fill={fill}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: -20,
    left: 0,
    width: '56.25%',
    height: 40,
  },
});

export default FolderTabShape;

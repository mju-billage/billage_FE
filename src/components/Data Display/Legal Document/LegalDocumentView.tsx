import { ScrollView, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../Layout/ScreenContainer';
import AppBar from '../../Navigation/App bar/AppBar';
import { FOREGROUND_PRIMARY } from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type LegalDocumentViewProps = {
  title: string;
  bodyText: string;
  onPressBack: () => void;
};

function LegalDocumentView({
  title,
  bodyText,
  onPressBack,
}: LegalDocumentViewProps) {
  return (
    <ScreenContainer background="secondary">
      <View style={styles.appBarClip}>
        <AppBar type="sub" title={title} onBackPress={onPressBack} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.body}>{bodyText}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  appBarClip: {
    height: 48,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  body: {
    ...TYPOGRAPHY.body3,
    color: FOREGROUND_PRIMARY,
  },
});

export default LegalDocumentView;

import {
  KeyboardTypeOptions,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardStickyView, useKeyboardState } from 'react-native-keyboard-controller';
import TextButton from '../../Input/Button/TextButton';
import TextField from '../../Input/Text Field/TextField';
import {
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
  OVERLAY_SCRIM,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type DialogProps = {
  visible: boolean;
  title: string;
  description?: string;
  showTextField?: boolean;
  textFieldValue?: string;
  onChangeTextField?: (text: string) => void;
  textFieldPlaceholder?: string;
  textFieldKeyboardType?: KeyboardTypeOptions;
  textFieldMaxLength?: number;
  textFieldError?: string;
  textFieldHelperText?: string;
  textFieldSuffix?: string;
  autoFocusTextField?: boolean;
  cancelLabel?: string;
  confirmLabel?: string;
  onCancel?: () => void;
  onConfirm: () => void;
  singleButton?: boolean;
  destructive?: boolean;
  confirmDisabled?: boolean;
};

function Dialog({
  visible,
  title,
  description,
  showTextField = false,
  textFieldValue = '',
  onChangeTextField,
  textFieldPlaceholder,
  textFieldKeyboardType,
  textFieldMaxLength,
  textFieldError,
  textFieldHelperText,
  textFieldSuffix,
  autoFocusTextField = false,
  cancelLabel = '취소',
  confirmLabel = '확인',
  onCancel,
  onConfirm,
  singleButton = false,
  destructive = false,
  confirmDisabled = false,
}: DialogProps) {
  const isKeyboardVisible = useKeyboardState(state => state.isVisible);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel ?? onConfirm}
    >
      <View style={[styles.overlay, isKeyboardVisible && styles.overlayDocked]}>
        <KeyboardStickyView style={styles.stickyWrapper}>
          <View style={styles.card}>
            <View style={styles.content}>
              <Text style={styles.title}>{title}</Text>
              {description && <Text style={styles.description}>{description}</Text>}
              {showTextField && (
                <View style={styles.textFieldWrapper}>
                  <TextField
                    value={textFieldValue}
                    onChangeText={onChangeTextField ?? (() => {})}
                    placeholder={textFieldPlaceholder ?? '텍스트'}
                    keyboardType={textFieldKeyboardType}
                    maxLength={textFieldMaxLength}
                    error={textFieldError}
                    helperText={textFieldHelperText}
                    suffix={textFieldSuffix}
                    autoFocus={autoFocusTextField}
                    onClear={onChangeTextField ? () => onChangeTextField('') : undefined}
                    containerStyle={styles.textField}
                  />
                </View>
              )}
            </View>
            <View style={styles.footer}>
              {!singleButton && (
                <TextButton
                  label={cancelLabel}
                  hierarchy="tertiary"
                  onPress={onCancel ?? onConfirm}
                  style={styles.action}
                />
              )}
              <TextButton
                label={confirmLabel}
                hierarchy={destructive ? 'negative' : 'secondary'}
                onPress={onConfirm}
                disabled={confirmDisabled}
                style={styles.action}
              />
            </View>
          </View>
        </KeyboardStickyView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: OVERLAY_SCRIM,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  overlayDocked: {
    justifyContent: 'flex-end',
    paddingBottom: 16,
  },
  stickyWrapper: {
    width: '100%',
  },
  card: {
    width: '100%',
    backgroundColor: FILL_NEUTRAL_SUBTLE,
    borderRadius: 4,
  },
  content: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  title: {
    ...TYPOGRAPHY.subtitle2,
    color: FOREGROUND_PRIMARY,
  },
  description: {
    ...TYPOGRAPHY.subtitle4,
    marginTop: 4,
    color: FOREGROUND_NEUTRAL_SUBTLE,
  },
  textFieldWrapper: {
    marginTop: 8,
  },
  textField: {
    marginBottom: 0,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  action: {
    height: 40,
    paddingHorizontal: 12,
    paddingVertical: 0,
  },
});

export default Dialog;

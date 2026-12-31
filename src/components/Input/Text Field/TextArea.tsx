import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  BORDER_NEUTRAL_NORMAL,
  FEEDBACK_NEGATIVE_BOLD,
  FILL_NEUTRAL_SUBTLE,
  FOREGROUND_NEUTRAL_NORMAL,
  FOREGROUND_NEUTRAL_SUBTLE,
  FOREGROUND_PRIMARY,
} from '../../../constants/colors';
import { TYPOGRAPHY } from '../../../constants/typography';

type TextAreaProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  rows?: number;
  maxLength?: number;
  autoFocus?: boolean;
  filled?: boolean;
};

function TextArea({
  value,
  onChangeText,
  placeholder,
  helperText,
  error,
  rows = 4,
  maxLength,
  autoFocus,
  filled = false,
}: TextAreaProps) {
  const [isFocused, setIsFocused] = useState(false);
  const borderColor = error ? FEEDBACK_NEGATIVE_BOLD : BORDER_NEUTRAL_NORMAL;

  return (
    <View style={styles.container}>
      <TextInput
        style={[
          styles.input,
          isFocused && styles.inputFocused,
          filled && styles.inputFilled,
          { borderColor },
          { height: rows * 24 },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={FOREGROUND_NEUTRAL_SUBTLE}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        maxLength={maxLength}
        multiline
        textAlignVertical="top"
        autoFocus={autoFocus}
      />
      {(error || helperText) && (
        <Text style={error ? styles.errorText : styles.helperText}>
          {error ?? helperText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  input: {
    ...TYPOGRAPHY.body3,
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    color: FOREGROUND_PRIMARY,
    outlineWidth: 0,
    ...({ outlineStyle: 'none' } as any),
  },
  inputFocused: {
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  inputFilled: {
    backgroundColor: FILL_NEUTRAL_SUBTLE,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    marginTop: 6,
    color: FOREGROUND_NEUTRAL_NORMAL,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    marginTop: 6,
    color: FEEDBACK_NEGATIVE_BOLD,
  },
});

export default TextArea;

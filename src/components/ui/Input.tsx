/**
 * NutriScan — Input Component
 *
 * Styled text input with label, error state, and validation feedback.
 */
import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type KeyboardTypeOptions,
} from 'react-native';
import { colors, semantic } from '../../theme/colors';
import { typography as typo, fontFamily } from '../../theme/typography';
import { spacing, borderRadius } from '../../theme/spacing';

interface InputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  error?: string | null;
  maxLength?: number;
  autoFocus?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  error,
  maxLength,
  autoFocus = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: InputProps): React.JSX.Element {
  const hasError = Boolean(error);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          hasError && styles.inputError,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.neutral[400]}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        testID={testID}
      />
      {hasError && (
        <Text style={styles.errorText} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    ...typo.labelMd,
    color: semantic.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    width: '100%',
    minHeight: 52,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.neutral[200],
    borderRadius: borderRadius.md,
    backgroundColor: semantic.background,
    fontFamily: fontFamily.regular,
    fontSize: 18,
    color: semantic.textPrimary,
    letterSpacing: 1.5,
  },
  inputError: {
    borderColor: colors.error.main,
    backgroundColor: colors.error.light,
  },
  errorText: {
    ...typo.bodySm,
    color: colors.error.dark,
    marginTop: spacing.sm,
  },
});

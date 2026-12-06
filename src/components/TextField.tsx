import { useState, type RefObject } from 'react';
import { StyleSheet, Text, TextInput, View, type KeyboardTypeOptions, type StyleProp, type ViewStyle, type TextInputInstance } from 'react-native';
import { alpha, colors, fonts, radius, type } from '../theme';

export function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <Text style={styles.label}>
      {label}
      {required ? <Text style={{ color: colors.red }}> *</Text> : null}
    </Text>
  );
}

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  keyboardType?: KeyboardTypeOptions;
  capitalize?: 'none' | 'characters';
  /** "next" shows a Next key and calls onSubmit so the screen can move focus along. */
  returnKey?: 'next' | 'done' | 'go';
  onSubmit?: () => void;
  inputRef?: RefObject<TextInputInstance | null>;
  mono?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Hide the on-screen keyboard (scanner-gun mode). */
  hideKeyboard?: boolean;
}

/** Standard labelled text input. */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  required,
  keyboardType,
  capitalize = 'none',
  returnKey = 'next',
  onSubmit,
  inputRef,
  mono,
  style,
  hideKeyboard,
}: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.wrap, style]}>
      <FieldLabel label={label} required={required} />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={alpha(colors.textMuted, 0.5)}
        cursorColor={colors.amber}
        selectionColor={alpha(colors.amber, 0.4)}
        keyboardType={keyboardType}
        autoCapitalize={capitalize}
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        importantForAutofill="no"
        returnKeyType={returnKey}
        submitBehavior={returnKey === 'next' ? 'submit' : 'blurAndSubmit'}
        onSubmitEditing={onSubmit}
        showSoftInputOnFocus={!hideKeyboard}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, mono && styles.mono, focused && styles.focused]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minWidth: 0 },
  label: { ...type.label, marginBottom: 7 },
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceInset,
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  mono: { fontFamily: fonts.mono },
  focused: { borderColor: colors.amber, backgroundColor: alpha(colors.amber, 0.04) },
});

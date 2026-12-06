import { LinearGradient } from 'expo-linear-gradient';
import { ScanBarcode } from 'lucide-react-native';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Animated, Easing, StyleSheet, TextInput, View, type LayoutChangeEvent, type TextInputInstance } from 'react-native';
import type { Flash } from '../state/types';
import { alpha, colors, fonts, radius } from '../theme';
import { FieldLabel } from './TextField';

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onSubmit: () => void;
  inputRef: RefObject<TextInputInstance | null>;
  flash: Flash | null;
  placeholder?: string;
  /** Scanner-gun mode: don't pop the on-screen keyboard. */
  hideKeyboard?: boolean;
}

const BEAM_FRACTION = 0.35;

/**
 * The barcode field.
 *
 * Works with handheld / keyboard-wedge scanners: they type the code and send Enter, which submits.
 * Also submits on the on-screen keyboard's Done key. Shows an amber laser sweep while focused and
 * flashes green / red after a scan.
 */
export function ScanInput({ label, value, onChangeText, onSubmit, inputRef, flash, placeholder = 'Scan barcode…', hideKeyboard }: Props) {
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);

  const sweep = useRef(new Animated.Value(0)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;

  // laser sweep while focused
  useEffect(() => {
    if (!focused || width === 0) return;
    sweep.setValue(0);
    const loop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [focused, width, sweep]);

  // success / error pulse
  useEffect(() => {
    if (!flash) return;
    flashOpacity.setValue(1);
    Animated.timing(flashOpacity, { toValue: 0, duration: 650, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [flash, flashOpacity]);

  const beamWidth = width * BEAM_FRACTION;
  const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-beamWidth, width] });

  const tint = flash?.kind === 'success' ? colors.green : flash?.kind === 'error' ? colors.red : null;
  const borderColor = tint ?? (focused ? colors.amber : colors.line);

  return (
    <View>
      <FieldLabel label={label} />
      <View
        style={[styles.box, { borderColor, borderWidth: tint ? 2 : 1 }]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      >
        {tint && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: alpha(tint, 0.18), opacity: flashOpacity }]} />}

        {focused && width > 0 && (
          <Animated.View pointerEvents="none" style={[styles.beam, { width: beamWidth, transform: [{ translateX }] }]}>
            <LinearGradient
              colors={['transparent', alpha(colors.amber, 0.38), 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}

        <ScanBarcode size={22} color={focused ? colors.amber : colors.textMuted} strokeWidth={2} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          // Keep focus after Enter so the next barcode lands in the field (hardware scanners send Enter).
          submitBehavior="submit"
          returnKeyType="done"
          placeholder={placeholder}
          placeholderTextColor={alpha(colors.textMuted, 0.6)}
          cursorColor={colors.amber}
          selectionColor={alpha(colors.amber, 0.4)}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
          showSoftInputOnFocus={!hideKeyboard}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 62,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceInset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    overflow: 'hidden',
  },
  beam: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  input: { flex: 1, height: '100%', color: colors.text, fontFamily: fonts.mono, fontSize: 17, padding: 0 },
});

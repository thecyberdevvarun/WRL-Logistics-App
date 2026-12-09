import { LinearGradient } from 'expo-linear-gradient';
import { ScanBarcode } from 'lucide-react-native';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, TextInput, View, type LayoutChangeEvent, type TextInputInstance } from 'react-native';
import { SCAN_IDLE_MS, SCAN_MIN_LENGTH, SCAN_PARTIAL_WAIT_MS } from '../config';
import type { Flash } from '../state/types';
import { alpha, colors, fonts, radius } from '../theme';
import { isScannerBurst, looksLikeCompleteLabel } from '../utils/scan';
import { FieldLabel } from './TextField';

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  /** Called with the code to submit (the caller clears the field). */
  onSubmit: (value: string) => void;
  inputRef: RefObject<TextInputInstance | null>;
  flash: Flash | null;
  /** A scan is in flight: the field is locked and shows a spinner. */
  scanning?: boolean;
  placeholder?: string;
  /** Scanner-gun mode: don't pop the on-screen keyboard. */
  hideKeyboard?: boolean;
  /** Take focus back whenever it is lost (false while a dialog needs the keyboard). */
  keepFocus?: boolean;
}

const BEAM_FRACTION = 0.35;

/**
 * The barcode field. Submits on Enter / the keyboard's Done key / a newline typed by a keyboard-wedge scanner, and
 * automatically when a scanner burst ends: scanners with no Enter suffix type the whole code in well under a second,
 * a person typing by hand does not (timings in config.ts). Shows an amber laser sweep while focused and flashes
 * green / red after a scan.
 */
export function ScanInput({ label, value, onChangeText, onSubmit, inputRef, flash, scanning, placeholder = 'Scan or focus here…', hideKeyboard, keepFocus }: Props) {
  const [focused, setFocused] = useState(false);
  const [width, setWidth] = useState(0);

  const sweep = useRef(new Animated.Value(0)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const burstStart = useRef(0);
  const submit = useRef(onSubmit);
  submit.current = onSubmit;
  const lastKey = useRef(0);
  const keepFocusRef = useRef(keepFocus);
  keepFocusRef.current = keepFocus;

  // A whole label submits after a short pause. A label that is still incomplete waits much longer, so a slow
  // scanner can finish sending it instead of being cut off half way.
  useEffect(() => {
    if (value.length < SCAN_MIN_LENGTH || scanning) return;
    const wait = looksLikeCompleteLabel(value) ? SCAN_IDLE_MS : SCAN_PARTIAL_WAIT_MS;
    const t = setTimeout(() => {
      if (isScannerBurst(burstStart.current, lastKey.current + SCAN_IDLE_MS)) submit.current(value);
    }, wait);
    return () => clearTimeout(t);
  }, [value, scanning]);

  const handleChange = (v: string) => {
    const now = Date.now();
    if (value.length === 0 && v.length > 0) burstStart.current = now;
    lastKey.current = now;
    if (/[\r\n]/.test(v)) submit.current(v.replace(/[\r\n]/g, ''));
    else onChangeText(v);
  };

  // laser sweep while focused
  useEffect(() => {
    if (!focused || width === 0) return;
    sweep.setValue(0);
    const loop = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: true }));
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
      <View style={[styles.box, { borderColor, borderWidth: tint ? 2 : 1 }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {tint && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: alpha(tint, 0.18), opacity: flashOpacity }]} />}

        {focused && width > 0 && (
          <Animated.View pointerEvents="none" style={[styles.beam, { width: beamWidth, transform: [{ translateX }] }]}>
            <LinearGradient colors={['transparent', alpha(colors.amber, 0.38), 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        )}

        <ScanBarcode size={22} color={focused ? colors.amber : colors.textMuted} strokeWidth={2} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={handleChange}
          onSubmitEditing={(e) => submit.current(e.nativeEvent.text)}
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
          onBlur={() => {
            setFocused(false);
            // Always listen for the scanner: take focus back unless a dialog needs it.
            setTimeout(() => {
              if (keepFocusRef.current) inputRef.current?.focus();
            }, 50);
          }}
          style={styles.input}
        />
        {scanning && <ActivityIndicator size="small" color={colors.amber} />}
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

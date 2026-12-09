import { Settings } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DbStatus } from '../state/useDbStatus';
import { alpha, colors, fonts, radius, type } from '../theme';
import { Logo } from './Logo';

interface Props {
  onHome: () => void;
  onSettings: () => void;
  status: DbStatus;
  deviceName: string;
}

const STATUS_COPY = {
  unconfigured: { label: 'Set up DB', color: colors.amber },
  checking: { label: 'Checking', color: colors.textMuted },
  online: { label: 'Online', color: colors.green },
  offline: { label: 'Offline', color: colors.red },
} as const;

export function AppHeader({ onHome, onSettings, status, deviceName }: Props) {
  const insets = useSafeAreaInsets();
  const copy = STATUS_COPY[status.state];

  // gentle pulse while a check is in flight
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (status.state !== 'checking') {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [status.state, pulse]);

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 10 }]}>
      <View style={styles.row}>
        <Pressable onPress={onHome} accessibilityRole="button" accessibilityLabel="Home" style={styles.brand}>
          <Logo size={42} />
          <View>
            <Text style={styles.title} numberOfLines={1}>WRL Logistic App</Text>
            <Text style={styles.subtitle} numberOfLines={1}>{deviceName}</Text>
          </View>
        </Pressable>

        <Pressable onPress={onSettings} accessibilityRole="button" accessibilityLabel="Database settings" style={styles.pill}>
          <Animated.View style={[styles.dot, { backgroundColor: copy.color, opacity: pulse }]} />
          <View>
            <Text style={[styles.pillText, { color: copy.color }]}>{copy.label}</Text>
            {status.state === 'online' && status.latencyMs !== null ? <Text style={styles.pillLatency}>{status.latencyMs}ms</Text> : null}
          </View>
        </Pressable>

        <Pressable onPress={onSettings} accessibilityRole="button" accessibilityLabel="Settings" hitSlop={8} style={styles.gear}>
          <Settings size={20} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      </View>
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.canvas },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  brand: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text, letterSpacing: -0.2 },
  subtitle: { ...type.label, fontSize: 10, letterSpacing: 1.6, color: colors.textDim },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontFamily: fonts.monoBold, fontSize: 11, lineHeight: 13 },
  pillLatency: { fontFamily: fonts.mono, fontSize: 10, lineHeight: 12, color: colors.textMuted },
  gear: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.surfaceRaised, 0.6),
  },
  rule: { height: 1, backgroundColor: colors.line },
});

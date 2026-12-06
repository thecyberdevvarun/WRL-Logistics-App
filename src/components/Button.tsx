import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { alpha, colors, fonts, radius, shadow } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Compact (40dp) instead of the glove-friendly 54dp. */
  small?: boolean;
}

export function Button({ label, onPress, variant = 'primary', icon: Icon, disabled, loading, style, small }: Props) {
  const inactive = disabled || loading;
  const height = small ? 40 : 54;
  const fg = variant === 'primary' ? colors.amberInk : variant === 'danger' ? colors.red : variant === 'ghost' ? colors.textMuted : colors.text;

  const content = (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : Icon ? (
        <Icon size={small ? 16 : 18} color={fg} strokeWidth={2.4} />
      ) : null}
      <Text style={[styles.label, { color: fg, fontSize: small ? 13 : 15 }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        { height, borderRadius: radius.md, opacity: inactive ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        variant === 'primary' && shadow.glow,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={[colors.amberBright, colors.amber, colors.amberDeep]}
          locations={[0, 0.55, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={[styles.fill, { borderRadius: radius.md }]}
        >
          {content}
        </LinearGradient>
      ) : (
        <View style={styles.fill}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: fonts.semibold, letterSpacing: 0.2 },
  secondary: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.lineStrong },
  danger: { backgroundColor: alpha(colors.red, 0.1), borderWidth: 1, borderColor: alpha(colors.red, 0.35) },
});

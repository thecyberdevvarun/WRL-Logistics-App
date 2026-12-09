import { CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { alpha, colors, fonts, radius, type } from '../theme';

interface RowProps {
  /** 1-based position shown at the left. */
  index: number;
  model: string | null;
  serial: string;
  asset: string | null;
  time: string;
  first: boolean;
  last: boolean;
  /** Rejected scans are drawn red instead of green. */
  rejected?: boolean;
  trailing?: ReactNode;
  /** Makes the row tappable (e.g. open a detail popup). */
  onPress?: () => void;
}

/** One scanned item row, grouped visually with its neighbours into a single rounded card. */
export function ScanRow({ index, model, serial, asset, time, first, last, rejected, trailing, onPress }: RowProps) {
  const tone = rejected ? colors.red : colors.green;
  const Icon = rejected ? CircleAlert : CircleCheck;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, first && styles.first, last && styles.last, !last && { borderBottomWidth: 1, borderBottomColor: colors.line }, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <View style={[styles.check, { backgroundColor: alpha(tone, 0.1) }]}>
        <Icon size={18} color={tone} strokeWidth={2.4} />
      </View>
      <View style={styles.text}>
        <Text style={styles.serial} numberOfLines={1}>
          {serial}
        </Text>
        <Text style={type.muted} numberOfLines={1}>
          {`${model || '—'}  ·  Asset ${asset?.trim() || '—'}`}
        </Text>
        <Text style={styles.time}>{`#${index}  ·  ${time}`}</Text>
      </View>
      {trailing}
    </Pressable>
  );
}

interface EmptyProps {
  icon: LucideIcon;
  title: string;
  message?: string;
}

export function EmptyState({ icon: Icon, title, message }: EmptyProps) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon size={26} color={colors.textDim} strokeWidth={1.8} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={[type.muted, { textAlign: 'center' }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomColor: colors.line },
  check: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 1 },
  serial: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.text, letterSpacing: 0.2 },
  time: { fontFamily: fonts.mono, fontSize: 11, color: colors.textDim, marginTop: 1 },

  empty: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 36,
    paddingHorizontal: 20,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: 'dashed',
  },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});

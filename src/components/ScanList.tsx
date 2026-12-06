import { CircleCheck, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import type { ScanItem } from '../api/models';
import { alpha, colors, fonts, radius, type } from '../theme';
import { formatTime } from '../utils/time';

interface RowProps {
  item: ScanItem;
  first: boolean;
  last: boolean;
  showTime?: boolean;
}

/** One scanned item row, grouped visually with its neighbours into a single rounded card. */
export function ScanRow({ item, first, last, showTime }: RowProps) {
  const time = showTime ? formatTime(item.time) : '';
  return (
    <View
      style={[
        styles.row,
        first && styles.first,
        last && styles.last,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.line },
      ]}
    >
      <View style={styles.check}>
        <CircleCheck size={18} color={colors.green} strokeWidth={2.4} />
      </View>
      <View style={styles.text}>
        <Text style={styles.serial} numberOfLines={1}>
          {item.fgSerialNo}
        </Text>
        {item.modelName ? (
          <Text style={type.muted} numberOfLines={1}>
            {item.modelName}
          </Text>
        ) : null}
      </View>
      {time ? <Text style={styles.time}>{time}</Text> : null}
    </View>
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
    paddingVertical: 13,
    backgroundColor: colors.surface,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomColor: colors.line },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.green, 0.1),
  },
  text: { flex: 1, gap: 1 },
  serial: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.text, letterSpacing: 0.2 },
  time: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted },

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
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});

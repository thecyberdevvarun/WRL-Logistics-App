import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, type } from '../theme';
import { Panel } from './Panel';
import { StatusBadge } from './StatusBadge';

interface Props {
  count: number;
  label: string;
  status?: string | null;
  /** Small mono chips under the counter, e.g. the vehicle number. */
  chips?: string[];
}

/** Big live counter with the document status — the number operators glance at while scanning. */
export function CounterCard({ count, label, status, chips }: Props) {
  return (
    <Panel gap={12}>
      <View style={styles.row}>
        <View style={styles.left}>
          <Text style={styles.count}>{count}</Text>
          <Text style={type.muted}>{label}</Text>
        </View>
        <StatusBadge status={status} />
      </View>
      {chips && chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((c) => (
            <View key={c} style={styles.chip}>
              <Text style={styles.chipText}>{c}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  left: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  count: { fontFamily: fonts.monoBold, fontSize: 40, lineHeight: 46, color: colors.amber, letterSpacing: -1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.surfaceRaised, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: colors.line },
  chipText: { fontFamily: fonts.mono, fontSize: 12, color: colors.textMuted },
});

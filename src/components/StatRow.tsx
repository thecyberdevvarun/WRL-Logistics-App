import { StyleSheet, Text, View } from 'react-native';
import { alpha, fonts, radius } from '../theme';

export interface StatItem {
  label: string;
  value: number;
  color: string;
}

/** Row of tinted counters (Scanned / Valid / Rejected). */
export function StatRow({ stats }: { stats: StatItem[] }) {
  return (
    <View style={styles.row}>
      {stats.map((s) => (
        <View key={s.label} style={[styles.tile, { backgroundColor: alpha(s.color, 0.08), borderColor: alpha(s.color, 0.28) }]}>
          <Text style={[styles.label, { color: s.color }]}>{s.label}</Text>
          <Text style={[styles.value, { color: s.color }]}>{s.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 },
  label: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase' },
  value: { fontFamily: fonts.monoBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
});

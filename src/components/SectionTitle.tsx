import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

/** Small caps section heading with an optional count chip. */
export function SectionTitle({ title, count }: { title: string; count?: number }) {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {typeof count === 'number' && count > 0 ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{count}</Text>
        </View>
      ) : null}
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28, marginBottom: 12 },
  title: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text },
  chip: { backgroundColor: colors.surfaceRaised, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: colors.line },
  chipText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.textMuted },
  rule: { flex: 1, height: 1, backgroundColor: colors.line },
});

import { CircleCheck } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { alpha, colors, fonts, radius } from '../theme';

/** Green "last scan accepted" card with the scanned item's details. */
export function SuccessCard({ title, lines }: { title: string; lines: [string, string | null | undefined][] }) {
  return (
    <View style={styles.card}>
      <CircleCheck size={34} color={colors.green} strokeWidth={2.2} />
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {lines.map(([k, v]) => (
          <Text key={k} style={styles.line} numberOfLines={1}>{`${k}: ${v?.trim() || '—'}`}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: alpha(colors.green, 0.09),
    borderWidth: 1,
    borderColor: alpha(colors.green, 0.35),
  },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.green, marginBottom: 2 },
  line: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.text },
});

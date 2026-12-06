import { StyleSheet, Text, View } from 'react-native';
import { alpha, colors, fonts, radius } from '../theme';

/** Green / amber / grey pill. */
export function StatusBadge({ status }: { status: string | null | undefined }) {
  const tone = status === 'Scanned' ? colors.amber : status === 'Exported' ? colors.green : null;
  return (
    <View
      style={[
        styles.pill,
        tone
          ? { backgroundColor: alpha(tone, 0.14), borderColor: alpha(tone, 0.35) }
          : { backgroundColor: colors.surfaceRaised, borderColor: colors.line },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: tone ?? colors.textDim }]} />
      <Text style={[styles.text, { color: tone ?? colors.textMuted }]}>{status ?? 'Pending'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontFamily: fonts.monoBold, fontSize: 11, letterSpacing: 0.4 },
});

import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { alpha, colors, fonts, radius, type } from '../theme';

interface Props {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  mono?: boolean;
  /** Subtitle line limit (default 2). */
  subtitleLines?: number;
  trailing?: ReactNode;
}

/** Page title block: process eyebrow, big title, muted subtitle, optional trailing action. */
export function ScreenHeader({ eyebrow, title, subtitle, icon: Icon, mono, subtitleLines = 2, trailing }: Props) {
  return (
    <View style={styles.row}>
      {Icon && (
        <View style={styles.tile}>
          <Icon size={24} color={colors.amber} strokeWidth={2.2} />
        </View>
      )}
      <View style={styles.text}>
        {eyebrow ? <Text style={type.eyebrow}>{eyebrow}</Text> : null}
        <Text style={type.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[type.muted, mono && { fontFamily: fonts.mono }]} numberOfLines={subtitleLines}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: alpha(colors.amber, 0.1),
    borderWidth: 1,
    borderColor: alpha(colors.amber, 0.28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
});

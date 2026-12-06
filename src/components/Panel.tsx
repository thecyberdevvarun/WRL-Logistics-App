import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '../theme';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Vertical gap between children. */
  gap?: number;
  padded?: boolean;
}

/** Rounded bordered card. */
export function Panel({ children, style, gap = 16, padded = true }: Props) {
  return <View style={[styles.panel, padded && styles.padded, { gap }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow.card,
  },
  padded: { padding: 16 },
});

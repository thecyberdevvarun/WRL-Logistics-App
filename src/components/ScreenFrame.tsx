import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { MAX_CONTENT_WIDTH } from '../theme';

/** Centres content and caps its width on tablets / large scanners. */
export function ScreenFrame({ children }: { children: ReactNode }) {
  return (
    <View style={styles.outer}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH },
});

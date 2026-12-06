import * as Haptics from 'expo-haptics';
import { House } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PROCESSES, type Screen } from '../navigation';
import { alpha, colors, fonts, radius } from '../theme';

interface Props {
  current: Screen;
  onSelect: (s: Screen) => void;
}

const TABS = [{ screen: 'home' as Screen, label: 'Home', icon: House }, ...PROCESSES.map((p) => ({ screen: p.screen as Screen, label: p.short, icon: p.icon }))];

export function TabBar({ current, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map(({ screen, label, icon: Icon }) => {
        const active = current === screen;
        return (
          <Pressable
            key={screen}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) Haptics.selectionAsync().catch(() => {});
              onSelect(screen);
            }}
            style={styles.item}
          >
            <View style={[styles.indicator, active && styles.indicatorOn]} />
            <View style={[styles.iconWrap, active && styles.iconWrapOn]}>
              <Icon size={22} color={active ? colors.amber : colors.textMuted} strokeWidth={active ? 2.4 : 2} />
            </View>
            <Text style={[styles.label, active && { color: colors.amber }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 0,
  },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingBottom: 2 },
  indicator: { height: 3, width: 28, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: 'transparent', marginBottom: 7 },
  indicatorOn: { backgroundColor: colors.amber },
  iconWrap: { width: 52, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  iconWrapOn: { backgroundColor: alpha(colors.amber, 0.13) },
  label: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 0.3, color: colors.textMuted },
});

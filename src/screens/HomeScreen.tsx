import Constants from 'expo-constants';
import { ChevronRight, Lightbulb, RefreshCw, ServerCog, TriangleAlert } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PROCESSES, type Screen } from '../navigation';
import type { DbStatus } from '../state/useDbStatus';
import { alpha, colors, fonts, radius, shadow, type } from '../theme';

interface Props {
  onNavigate: (s: Screen) => void;
  onOpenSettings: () => void;
  status: DbStatus;
  scannerMode: boolean;
  /** The in-memory demo database is active (dev / web preview only). */
  isDemo: boolean;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Night shift';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const STATUS = {
  unconfigured: { text: 'Database not set up', color: colors.amber },
  checking: { text: 'Checking connection…', color: colors.textMuted },
  online: { text: 'Connected', color: colors.green },
  offline: { text: 'Database unreachable', color: colors.red },
} as const;

export function HomeScreen({ onNavigate, onOpenSettings, status, scannerMode, isDemo }: Props) {
  const s = STATUS[status.state];
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const detail =
    status.state === 'unconfigured' ? 'Tap to enter the SQL Server logins' : status.state === 'checking' ? 'Logging in to WWMS and Material…' : status.detail ?? '';

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {isDemo && (
        <View style={styles.demo}>
          <TriangleAlert size={16} color={colors.amber} strokeWidth={2.4} />
          <Text style={styles.demoText}>Demo data. This preview is not connected to a real database.</Text>
        </View>
      )}

      {/* hero */}
      <LinearGradient colors={['#1D2638', '#121823']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Svg width={220} height={220} viewBox="0 0 220 220" style={styles.watermark} pointerEvents="none">
          {[45, 135, 225, 315].map((d) => {
            const r = (a: number) => [(110 + 92 * Math.cos((a * Math.PI) / 180)).toFixed(1), (110 + 92 * Math.sin((a * Math.PI) / 180)).toFixed(1)];
            const [x1, y1] = r(d - 21);
            const [x2, y2] = r(d + 21);
            return <Path key={d} d={`M${x1},${y1} A92,92 0 0 1 ${x2},${y2}`} stroke={alpha(colors.amber, 0.16)} strokeWidth={10} strokeLinecap="round" fill="none" />;
          })}
        </Svg>

        <Text style={type.eyebrow}>{greeting()}</Text>
        <Text style={styles.heroTitle}>Ready to scan.</Text>
        <Text style={[type.muted, { maxWidth: 260 }]}>Pick a stage below, then scan the FG label with the handheld gun.</Text>

        <Pressable onPress={onOpenSettings} style={styles.server} accessibilityRole="button" accessibilityLabel="Database settings">
          <View style={[styles.serverIcon, { backgroundColor: alpha(s.color, 0.12) }]}>
            <ServerCog size={18} color={s.color} strokeWidth={2.2} />
          </View>
          <View style={styles.serverText}>
            <Text style={[styles.serverStatus, { color: s.color }]}>
              {s.text}
              {status.state === 'online' && status.latencyMs !== null ? `  ·  ${status.latencyMs} ms` : ''}
            </Text>
            <Text style={styles.serverHost} numberOfLines={2}>
              {detail}
            </Text>
          </View>
          <Pressable onPress={status.refresh} hitSlop={10} accessibilityRole="button" accessibilityLabel="Re-check connection" style={styles.refresh}>
            <RefreshCw size={16} color={colors.textMuted} strokeWidth={2.2} />
          </Pressable>
        </Pressable>
      </LinearGradient>

      {/* workflow */}
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Workflow</Text>
        <View style={styles.rule} />
        <Text style={styles.sectionMeta}>{PROCESSES.length} stages</Text>
      </View>

      <View>
        {PROCESSES.map((p, i) => {
          const Icon = p.icon;
          const lastOne = i === PROCESSES.length - 1;
          return (
            <View key={p.screen} style={styles.step}>
              <View style={styles.rail}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{p.step}</Text>
                </View>
                {!lastOne && <View style={styles.railLine} />}
              </View>

              <Pressable
                onPress={() => onNavigate(p.screen)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.985 }], borderColor: alpha(colors.amber, 0.5) }]}
              >
                <View style={styles.cardIcon}>
                  <Icon size={24} color={colors.amber} strokeWidth={2.1} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{p.title}</Text>
                  <Text style={type.muted}>{p.description}</Text>
                </View>
                <ChevronRight size={20} color={colors.textDim} />
              </Pressable>
            </View>
          );
        })}
      </View>

      {/* tip */}
      <View style={styles.tip}>
        <Lightbulb size={18} color={colors.amber} strokeWidth={2.2} />
        <Text style={[type.muted, styles.tipText]}>
          {scannerMode
            ? 'Scanner-gun mode is on: the keyboard stays hidden and every scan submits itself.'
            : 'Using a handheld scanner? Just pull the trigger. Each scan submits itself, with or without an Enter suffix. Turn on Scanner-gun mode in Settings to hide the on-screen keyboard.'}
        </Text>
      </View>

      <Text style={styles.footer}>WRL Logistic App · v{version}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },

  demo: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 12, borderRadius: radius.md, backgroundColor: alpha(colors.amber, 0.1), borderWidth: 1, borderColor: alpha(colors.amber, 0.4) },
  demoText: { flex: 1, fontFamily: fonts.medium, fontSize: 12.5, color: colors.amber },

  hero: { borderRadius: radius.xl, borderWidth: 1, borderColor: colors.lineStrong, padding: 20, gap: 6, overflow: 'hidden', ...shadow.card },
  watermark: { position: 'absolute', right: -125, top: -125 },
  heroTitle: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: colors.text, marginBottom: 2 },

  server: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 12, borderRadius: radius.md, backgroundColor: alpha(colors.canvas, 0.55), borderWidth: 1, borderColor: colors.line },
  serverIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  serverText: { flex: 1, gap: 1 },
  serverStatus: { fontFamily: fonts.semibold, fontSize: 13 },
  serverHost: { fontFamily: fonts.mono, fontSize: 11.5, color: colors.textMuted },
  refresh: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },

  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 30, marginBottom: 14 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.text },
  sectionMeta: { fontFamily: fonts.mono, fontSize: 11, color: colors.textDim },
  rule: { flex: 1, height: 1, backgroundColor: colors.line },

  step: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 34 },
  stepNum: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: alpha(colors.amber, 0.45), marginTop: 18 },
  stepNumText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.amber },
  railLine: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 4, marginBottom: -18 },

  card: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginBottom: 12, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, ...shadow.card },
  cardIcon: { width: 50, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.amber, 0.1), borderWidth: 1, borderColor: alpha(colors.amber, 0.25) },
  cardText: { flex: 1, gap: 3 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },

  tip: { flexDirection: 'row', gap: 12, padding: 14, marginTop: 10, borderRadius: radius.md, backgroundColor: alpha(colors.amber, 0.06), borderWidth: 1, borderColor: alpha(colors.amber, 0.18) },
  tipText: { flex: 1 },
  footer: { textAlign: 'center', marginTop: 24, fontFamily: fonts.mono, fontSize: 11, color: colors.textDim },
});

import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { ApiClient, ApiException } from '../api/client';
import { displayHost, normalizeBaseUrl } from '../api/url';
import { alpha, colors, fonts, radius, type } from '../theme';
import { Button } from './Button';
import { TextField } from './TextField';

interface DialogProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Centered modal card over a dimmed backdrop. */
export function Dialog({ visible, onClose, children }: DialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close dialog" />
        <View style={styles.card}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface ConfirmProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Export moves rows into DispatchMaster and clears staging, so ask first (easy to mis-tap with gloves on). */
export function ConfirmDialog({ visible, title, message, confirmLabel, onConfirm, onCancel }: ConfirmProps) {
  return (
    <Dialog visible={visible} onClose={onCancel}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[type.body, { color: colors.textMuted }]}>{message}</Text>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={onCancel} style={styles.flex} />
        <Button label={confirmLabel} onPress={onConfirm} style={styles.flex} />
      </View>
    </Dialog>
  );
}

interface SettingsProps {
  visible: boolean;
  firstRun: boolean;
  initialUrl: string;
  initialScannerMode: boolean;
  onSave: (v: { baseUrl: string; scannerMode: boolean }) => void;
  onClose: () => void;
}

/** Server address + device preferences. */
export function SettingsDialog({ visible, firstRun, initialUrl, initialScannerMode, onSave, onClose }: SettingsProps) {
  const [url, setUrl] = useState('');
  const [scannerMode, setScannerMode] = useState(initialScannerMode);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Re-seed the form every time the dialog opens.
  useEffect(() => {
    if (!visible) return;
    setUrl(firstRun ? '' : displayHost(initialUrl));
    setScannerMode(initialScannerMode);
    setResult(null);
  }, [visible, firstRun, initialUrl, initialScannerMode]);

  const test = async () => {
    setTesting(true);
    try {
      await ApiClient.checkHealth(normalizeBaseUrl(url));
      setResult({ ok: true, text: 'Connected to the server.' });
    } catch (e) {
      setResult({ ok: false, text: e instanceof ApiException ? e.message : 'Could not connect.' });
    } finally {
      setTesting(false);
    }
  };

  const save = () => onSave({ baseUrl: url, scannerMode });

  return (
    <Dialog visible={visible} onClose={onClose}>
      <Text style={styles.title}>{firstRun ? 'Connect to your server' : 'Settings'}</Text>
      <Text style={[type.muted, { marginTop: -6 }]}>
        Enter the address of the dispatch server, e.g. 192.168.1.20:3000. On the Android emulator use 10.0.2.2:3000.
      </Text>

      <TextField
        label="Server URL"
        value={url}
        onChangeText={(v) => {
          setUrl(v);
          setResult(null);
        }}
        placeholder="192.168.1.20:3000"
        keyboardType="url"
        returnKey="done"
        onSubmit={save}
        mono
      />

      {result && (
        <View style={[styles.result, { borderColor: alpha(result.ok ? colors.green : colors.red, 0.4), backgroundColor: alpha(result.ok ? colors.green : colors.red, 0.08) }]}>
          {result.ok ? <CircleCheck size={18} color={colors.green} /> : <TriangleAlert size={18} color={colors.red} />}
          <Text style={[styles.resultText, { color: result.ok ? colors.green : colors.red }]}>{result.text}</Text>
        </View>
      )}

      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <Text style={styles.switchTitle}>Scanner-gun mode</Text>
          <Text style={type.muted}>Keep the on-screen keyboard hidden in scan fields. Handheld scanners type the code themselves.</Text>
        </View>
        <Switch
          value={scannerMode}
          onValueChange={setScannerMode}
          trackColor={{ false: colors.lineStrong, true: alpha(colors.amber, 0.55) }}
          thumbColor={scannerMode ? colors.amber : colors.textMuted}
        />
      </View>

      <View style={styles.actions}>
        <Button label={testing ? 'Testing…' : 'Test'} variant="secondary" onPress={test} loading={testing} style={styles.flex} />
        <Button label="Save" onPress={save} style={styles.flex} />
      </View>
      <Button label={firstRun ? 'Skip for now' : 'Cancel'} variant="ghost" small onPress={onClose} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(4, 6, 10, 0.78)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%',
    maxWidth: 440,
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    padding: 20,
    elevation: 24,
  },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, letterSpacing: -0.2 },
  actions: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: radius.md, padding: 12 },
  resultText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceInset,
    borderWidth: 1,
    borderColor: colors.line,
  },
  switchTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, marginBottom: 2 },
});

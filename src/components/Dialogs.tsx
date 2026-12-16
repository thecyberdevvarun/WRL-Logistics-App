import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, Vibration, View } from 'react-native';
import { SUPERVISOR_PIN } from '../config';
import { Db, configComplete, errorMessage, type DbConfig, type DbEndpoint } from '../db';
import { parseFgSerial } from '../db/label';
import type { RecentScan } from '../state/useUnloading';
import { alpha, colors, fonts, radius, type } from '../theme';
import { Button } from './Button';
import { TextField } from './TextField';

interface DialogProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Centered modal card over a dimmed backdrop. Long content (Settings) scrolls inside the card. */
export function Dialog({ visible, onClose, children }: DialogProps) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close dialog" />
        <View style={[styles.card, { maxHeight: height * 0.88 }]}>
          <ScrollView contentContainerStyle={styles.cardContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface ConfirmProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Destructive actions (remove) are drawn red; the rest amber. */
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Completing / removing change the database, so ask first (easy to mis-tap with gloves on). */
export function ConfirmDialog({ visible, title, message, confirmLabel, destructive, busy, onConfirm, onCancel }: ConfirmProps) {
  return (
    <Dialog visible={visible} onClose={() => !busy && onCancel()}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[type.body, { color: colors.textMuted }]}>{message}</Text>
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={onCancel} disabled={busy} style={styles.flex} />
        <Button label={busy ? 'Please wait…' : confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} loading={busy} style={styles.flex} />
      </View>
    </Dialog>
  );
}

/** Blocking scan error: vibrates and beeps so the operator notices without looking at the screen. */
export function ScanErrorDialog({ message, onClose }: { message: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    Vibration.vibrate(500);
    void Db.alertError();
  }, [message]);

  return (
    <Dialog visible={message !== null} onClose={onClose}>
      <View style={styles.errorIcon}>
        <TriangleAlert size={40} color={colors.red} strokeWidth={2.2} />
      </View>
      <Text style={[styles.title, { color: colors.red, textAlign: 'center' }]}>Scan Rejected</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <Button label="OK" onPress={onClose} />
    </Dialog>
  );
}

/** Dispatch: the scanned FG is a different model from the rest of the session. Yes adds it, No skips it. */
export function DifferentModelDialog({ pending, onYes, onNo }: { pending: { raw: string; sessionModel: string; scannedModel: string } | null; onYes: () => void; onNo: () => void }) {
  useEffect(() => {
    if (pending) Vibration.vibrate(300);
  }, [pending]);

  return (
    <Dialog visible={pending !== null} onClose={onNo}>
      <View style={[styles.errorIcon, { backgroundColor: alpha(colors.amber, 0.12) }]}>
        <TriangleAlert size={40} color={colors.amber} strokeWidth={2.2} />
      </View>
      <Text style={[styles.title, { color: colors.amber, textAlign: 'center' }]}>Different Model</Text>
      <Text style={styles.errorMessage}>This is a different model. Do you want to dispatch it?</Text>
      <View style={styles.group}>
        <DetailRow label="Session model" value={pending?.sessionModel ?? ''} />
        <DetailRow label="Scanned FG model" value={pending?.scannedModel ?? ''} />
        <DetailRow label="FG serial" value={pending ? parseFgSerial(pending.raw) ?? pending.raw : ''} mono />
      </View>
      <View style={styles.actions}>
        <Button label="No, skip" variant="secondary" onPress={onNo} style={styles.flex} />
        <Button label="Yes, dispatch" onPress={onYes} style={styles.flex} />
      </View>
    </Dialog>
  );
}

/** Supervisor PIN gate for Settings and for removing an FG from a dispatch. */
export function PinDialog({ visible, onDismiss, onSuccess }: { visible: boolean; onDismiss: () => void; onSuccess: () => void }) {
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    if (visible) {
      setPin('');
      setWrong(false);
    }
  }, [visible]);

  const check = () => {
    if (pin === SUPERVISOR_PIN) onSuccess();
    else {
      setWrong(true);
      setPin('');
    }
  };

  return (
    <Dialog visible={visible} onClose={onDismiss}>
      <Text style={styles.title}>Enter Password</Text>
      <TextField
        label="Password"
        value={pin}
        onChangeText={(v) => {
          setPin(v.replace(/\D/g, '').slice(0, 10));
          setWrong(false);
        }}
        secure
        keyboardType="number-pad"
        returnKey="done"
        onSubmit={check}
        maxLength={10}
        error={wrong ? 'Wrong password' : null}
        autoFocus
        mono
      />
      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={onDismiss} style={styles.flex} />
        <Button label="OK" onPress={check} style={styles.flex} />
      </View>
    </Dialog>
  );
}

function EndpointFields({ title, ep, onChange }: { title: string; ep: DbEndpoint; onChange: (e: DbEndpoint) => void }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      <TextField label="Server (host or host:port)" value={ep.server} onChangeText={(v) => onChange({ ...ep, server: v })} placeholder="10.100.95.134" keyboardType="url" mono />
      <TextField label="Database" value={ep.database} onChangeText={(v) => onChange({ ...ep, database: v })} mono />
      <TextField label="SQL user" value={ep.user} onChangeText={(v) => onChange({ ...ep, user: v })} />
      <TextField label="SQL password" value={ep.password} onChangeText={(v) => onChange({ ...ep, password: v })} secure returnKey="done" />
    </View>
  );
}

interface SettingsProps {
  visible: boolean;
  initial: { db: DbConfig; deviceName: string; scannerMode: boolean };
  /** False on first run: Settings can't be dismissed until both logins are filled in. */
  canDismiss: boolean;
  onSave: (v: { db: DbConfig; deviceName: string; scannerMode: boolean }) => void;
  onClose: () => void;
}

/** Both SQL Server logins + device name + scanner mode, with a Test connection button. */
export function SettingsDialog({ visible, initial, canDismiss, onSave, onClose }: SettingsProps) {
  const [wwms, setWwms] = useState(initial.db.wwms);
  const [material, setMaterial] = useState(initial.db.material);
  const [name, setName] = useState(initial.deviceName);
  const [scannerMode, setScannerMode] = useState(initial.scannerMode);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Re-seed the form every time the dialog opens.
  useEffect(() => {
    if (!visible) return;
    setWwms(initial.db.wwms);
    setMaterial(initial.db.material);
    setName(initial.deviceName);
    setScannerMode(initial.scannerMode);
    setResult(null);
  }, [visible, initial]);

  const trim = (e: DbEndpoint): DbEndpoint => ({ ...e, server: e.server.trim(), database: e.database.trim(), user: e.user.trim() });
  const cfg: DbConfig = { wwms: trim(wwms), material: trim(material) };
  const complete = configComplete(cfg);

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult({ ok: true, text: `Connected to ${await Db.testConnection(cfg)}` });
    } catch (e) {
      setResult({ ok: false, text: errorMessage(e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog visible={visible} onClose={() => canDismiss && onClose()}>
      <Text style={styles.title}>{canDismiss ? 'Settings' : 'Connect to the database'}</Text>
      {!canDismiss && <Text style={[type.muted, { marginTop: -6 }]}>Enter the SQL Server logins for the dispatch (WWMS) and material databases.</Text>}

      <EndpointFields title="Dispatch DB (WWMS)" ep={wwms} onChange={setWwms} />
      <EndpointFields title="Material DB (FG master)" ep={material} onChange={setMaterial} />

      <TextField label="Device name (Scanner No. / Added By)" value={name} onChangeText={(v) => setName(v.slice(0, 50))} returnKey="done" />

      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <Text style={styles.switchTitle}>Scanner-gun mode</Text>
          <Text style={type.muted}>Keep the on-screen keyboard hidden in scan fields. Handheld scanners type the code themselves.</Text>
        </View>
        <Switch value={scannerMode} onValueChange={setScannerMode} trackColor={{ false: colors.lineStrong, true: alpha(colors.amber, 0.55) }} thumbColor={scannerMode ? colors.amber : colors.textMuted} />
      </View>

      {result && (
        <View style={[styles.result, { borderColor: alpha(result.ok ? colors.green : colors.red, 0.4), backgroundColor: alpha(result.ok ? colors.green : colors.red, 0.08) }]}>
          {result.ok ? <CircleCheck size={18} color={colors.green} /> : <TriangleAlert size={18} color={colors.red} />}
          <Text style={[styles.resultText, { color: result.ok ? colors.green : colors.red }]}>{result.text}</Text>
        </View>
      )}

      <View style={styles.actions}>
        <Button label={testing ? 'Testing…' : 'Test connection'} variant="secondary" onPress={test} loading={testing} disabled={!complete} style={styles.flex} />
        <Button label="Save" onPress={() => onSave({ db: cfg, deviceName: name.trim(), scannerMode })} disabled={!complete || !name.trim()} style={styles.flex} />
      </View>
      {canDismiss && <Button label="Cancel" variant="ghost" small onPress={onClose} />}
    </Dialog>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, mono && { fontFamily: fonts.mono }]} selectable>
        {value || '—'}
      </Text>
    </View>
  );
}

/** Full detail of one recent scan (tap a row in the Unloading list). */
export function ScanDetailDialog({ item, deviceName, onClose }: { item: RecentScan | null; deviceName: string; onClose: () => void }) {
  const ok = item?.status === 'Valid';
  const tone = ok ? colors.green : colors.red;
  return (
    <Dialog visible={item !== null} onClose={onClose}>
      {item && (
        <>
          <View style={[styles.errorIcon, { backgroundColor: alpha(tone, 0.12) }]}>
            {ok ? <CircleCheck size={40} color={tone} strokeWidth={2.2} /> : <TriangleAlert size={40} color={tone} strokeWidth={2.2} />}
          </View>
          <Text style={[styles.title, { color: tone, textAlign: 'center' }]}>{ok ? 'Scan Accepted' : 'Scan Rejected'}</Text>
          {!ok && <Text style={styles.errorMessage}>{item.status}</Text>}
          <View style={styles.group}>
            <DetailRow label="Result" value={item.status} />
            <DetailRow label="Time" value={item.time} mono />
            <DetailRow label="Model" value={item.modelName ?? ''} />
            <DetailRow label="FG Serial" value={ok ? item.fgSerialNo : ''} mono />
            <DetailRow label="Asset Code" value={item.assetCode ?? ''} mono />
            <DetailRow label="Scanner No." value={deviceName} />
            <DetailRow label="Scanned label" value={item.raw} mono />
          </View>
          <Button label="Close" onPress={onClose} />
        </>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  detailRow: { gap: 2 },
  detailLabel: { ...type.label },
  detailValue: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(4, 6, 10, 0.78)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    elevation: 24,
    overflow: 'hidden',
  },
  cardContent: { gap: 14, padding: 20 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, letterSpacing: -0.2 },
  actions: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  errorIcon: { alignSelf: 'center', width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.red, 0.12) },
  errorMessage: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.text, textAlign: 'center' },
  group: { gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.surfaceInset, borderWidth: 1, borderColor: colors.line },
  groupTitle: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.4, color: colors.amber },
  result: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: radius.md, padding: 12 },
  resultText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceInset, borderWidth: 1, borderColor: colors.line },
  switchTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, marginBottom: 2 },
});

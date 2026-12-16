import { ArrowLeft, CircleCheck, RefreshCw, Trash2, Truck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { Button } from '../components/Button';
import { ConfirmDialog, DifferentModelDialog, PinDialog, ScanErrorDialog } from '../components/Dialogs';
import { Panel } from '../components/Panel';
import { ScanInput } from '../components/ScanInput';
import { EmptyState, ScanRow } from '../components/ScanList';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { StatRow } from '../components/StatRow';
import { SuccessCard } from '../components/SuccessCard';
import { TextField } from '../components/TextField';
import type { Session } from '../db';
import type { useDispatch } from '../state/useDispatch';
import { alpha, colors, fonts, radius, type } from '../theme';

type Vm = ReturnType<typeof useDispatch>;
type Props = { vm: Vm; deviceName: string; scannerMode: boolean; dialogOpen: boolean };

/** Process 02 – FG Dispatch: phase 1 (pick / start a vehicle session), phase 2 (scan FG into it). */
export function DispatchScreen({ vm, deviceName, scannerMode, dialogOpen }: Props) {
  return vm.session ? (
    <ActiveSession vm={vm} session={vm.session} deviceName={deviceName} scannerMode={scannerMode} dialogOpen={dialogOpen} />
  ) : (
    <SessionSetup vm={vm} deviceName={deviceName} />
  );
}

// ---- phase 1 ---------------------------------------------------------------------------------

function SessionSetup({ vm, deviceName }: { vm: Vm; deviceName: string }) {
  const [vehicleNo, setVehicleNo] = useState('');
  const [dockNo, setDockNo] = useState('');
  const dockRef = useRef<TextInputInstance>(null);
  const { refreshOpen } = vm;

  useEffect(() => {
    void refreshOpen();
  }, [refreshOpen]);

  const start = () => vm.start(vehicleNo, dockNo, deviceName);

  const header = (
    <View>
      <ScreenHeader eyebrow="Process 02" title="FG Dispatch" subtitle="Start a vehicle, or resume an open one." icon={Truck} />
      <Panel style={styles.gap}>
        <TextField label="Vehicle No." value={vehicleNo} onChangeText={(v) => setVehicleNo(v.toUpperCase())} placeholder="e.g. GJ15YY4687" capitalize="characters" mono onSubmit={() => dockRef.current?.focus()} />
        <TextField label="Dock No." value={dockNo} onChangeText={setDockNo} placeholder="e.g. 1" inputRef={dockRef} returnKey="done" onSubmit={start} />
        <Button label={vm.creating ? 'Starting…' : 'Start / Resume Dispatch'} icon={Truck} onPress={start} loading={vm.creating} />
      </Panel>

      <View style={styles.openHead}>
        <View style={{ flex: 1 }}>
          <SectionTitle title="Open sessions" count={vm.openSessions.length} />
        </View>
        <Pressable onPress={vm.refreshOpen} disabled={vm.loadingOpen} hitSlop={10} accessibilityRole="button" accessibilityLabel="Refresh open sessions" style={styles.refresh}>
          {vm.loadingOpen ? <ActivityIndicator size="small" color={colors.amber} /> : <RefreshCw size={16} color={colors.textMuted} strokeWidth={2.2} />}
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={vm.openSessions}
      keyExtractor={(s) => String(s.documentId)}
      renderItem={({ item, index }) => <SessionRow session={item} first={index === 0} last={index === vm.openSessions.length - 1} onPress={() => vm.open(item)} />}
      ListHeaderComponent={header}
      ListEmptyComponent={vm.loadingOpen ? undefined : <EmptyState icon={Truck} title="No open sessions" message="Start a dispatch above." />}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

function SessionRow({ session, first, last, onPress }: { session: Session; first: boolean; last: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.sessionRow, first && styles.rowFirst, last && styles.rowLast, !last && { borderBottomWidth: 1, borderBottomColor: colors.line }, pressed && { backgroundColor: colors.surfaceRaised }]}
    >
      <View style={styles.flex}>
        <Text style={styles.vehicle}>{session.vehicleNo}</Text>
        <Text style={type.muted} numberOfLines={1}>{`Dock ${session.dockNo} · ${session.sessionId}`}</Text>
      </View>
      <Text style={styles.sessionCount}>{session.count}</Text>
    </Pressable>
  );
}

// ---- phase 2 ---------------------------------------------------------------------------------

function ActiveSession({ vm, session: s, deviceName, scannerMode, dialogOpen }: { vm: Vm; session: Session; deviceName: string; scannerMode: boolean; dialogOpen: boolean }) {
  const [raw, setRaw] = useState('');
  const [pinToRemove, setPinToRemove] = useState<string | null>(null); // FG awaiting the supervisor PIN
  const inputRef = useRef<TextInputInstance>(null);
  const keepFocus = vm.error === null && vm.pendingModel === null && !vm.confirmComplete && vm.confirmRemove === null && pinToRemove === null && !dialogOpen;

  useEffect(() => {
    if (vm.scanning || !keepFocus) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [vm.scanning, keepFocus]);

  const header = (
    <View style={styles.headerGap}>
      <ScreenHeader
        eyebrow="Process 02"
        title={s.vehicleNo}
        subtitle={`Dock ${s.dockNo} · Doc #${s.documentId}\n${s.sessionId}`}
        subtitleLines={3}
        mono
        icon={Truck}
        trailing={<Button label="Back" icon={ArrowLeft} variant="secondary" small onPress={vm.leave} />}
      />
      <StatRow
        stats={[
          { label: 'Scanned', value: s.count, color: colors.amber },
          { label: 'Valid', value: vm.valid, color: colors.green },
          { label: 'Rejected', value: vm.rejected, color: colors.red },
        ]}
      />
      <Button label="Complete Dispatch" icon={CircleCheck} onPress={() => vm.setConfirmComplete(true)} disabled={vm.items.length === 0} />
      <Panel>
        <ScanInput
          label="Scan FG Label"
          value={raw}
          onChangeText={setRaw}
          onSubmit={(v) => {
            void vm.scan(v, deviceName);
            setRaw('');
          }}
          inputRef={inputRef}
          flash={vm.flash}
          scanning={vm.scanning}
          hideKeyboard={scannerMode}
          keepFocus={keepFocus}
        />
      </Panel>
      {vm.banner && <SuccessCard title="FG Added to Dispatch" lines={[['Model', vm.banner.modelName], ['FG Serial', vm.banner.fgSerialNo]]} />}
      <SectionTitle title="Loaded FG" count={vm.items.length} />
    </View>
  );

  return (
    <>
      <FlatList
        data={vm.items}
        keyExtractor={(i) => i.fgSerialNo}
        renderItem={({ item, index }) => (
          <ScanRow
            index={index + 1}
            model={item.modelName}
            serial={item.fgSerialNo}
            asset={item.assetCode}
            time={item.addedOn}
            first={index === 0}
            last={index === vm.items.length - 1}
            trailing={
              <Pressable onPress={() => setPinToRemove(item.fgSerialNo)} disabled={vm.removing === item.fgSerialNo} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${item.fgSerialNo}`} style={styles.trash}>
                {vm.removing === item.fgSerialNo ? <ActivityIndicator size="small" color={colors.red} /> : <Trash2 size={18} color={colors.red} strokeWidth={2.2} />}
              </Pressable>
            }
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon={Truck} title="No FG scanned yet" message="Scan FG labels to load them onto this vehicle." />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />

      <PinDialog
        visible={pinToRemove !== null}
        onDismiss={() => setPinToRemove(null)}
        onSuccess={() => {
          vm.setConfirmRemove(pinToRemove);
          setPinToRemove(null);
        }}
      />
      <ConfirmDialog
        visible={vm.confirmComplete}
        title="Complete Dispatch?"
        message={`${vm.items.length} FG will be moved to Dispatch Master for vehicle ${s.vehicleNo}. This cannot be undone from this screen.`}
        confirmLabel="Confirm"
        busy={vm.completing}
        onConfirm={() => void vm.complete(deviceName)}
        onCancel={() => vm.setConfirmComplete(false)}
      />
      <ConfirmDialog
        visible={vm.confirmRemove !== null}
        title="Remove FG?"
        message={`FG Serial ${vm.confirmRemove ?? ''} will be removed from this dispatch session.`}
        confirmLabel="Remove"
        destructive
        busy={vm.removing !== null}
        onConfirm={() => void vm.remove(deviceName)}
        onCancel={() => vm.setConfirmRemove(null)}
      />
      <ScanErrorDialog message={vm.error} onClose={vm.clearError} />
      <DifferentModelDialog pending={vm.pendingModel} onYes={() => void vm.confirmModel(deviceName)} onNo={vm.skipModel} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  gap: { marginTop: 22 },
  headerGap: { gap: 16 },
  flex: { flex: 1 },
  openHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  refresh: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, marginTop: 16 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, backgroundColor: colors.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.line },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  rowLast: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomColor: colors.line },
  vehicle: { fontFamily: fonts.monoBold, fontSize: 15, color: colors.text },
  sessionCount: { fontFamily: fonts.monoBold, fontSize: 20, color: colors.amber },
  trash: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.red, 0.1) },
});

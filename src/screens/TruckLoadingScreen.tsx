import { Truck } from 'lucide-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { FlatList, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import type { ScanItem } from '../api/models';
import { Button } from '../components/Button';
import { CounterCard } from '../components/CounterCard';
import { Panel } from '../components/Panel';
import { ScanInput } from '../components/ScanInput';
import { EmptyState, ScanRow } from '../components/ScanList';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { TextField } from '../components/TextField';
import type { useTruckLoading } from '../state/useTruckLoading';

type Props = { vm: ReturnType<typeof useTruckLoading>; scannerMode: boolean };

/** Process 02 – Truck Loading (pages/TruckLoading.jsx): session setup first, then the scanning view. */
export function TruckLoadingScreen({ vm, scannerMode }: Props) {
  return vm.sessionStarted ? <ScanSession vm={vm} scannerMode={scannerMode} /> : <SessionSetup vm={vm} />;
}

function SessionSetup({ vm }: { vm: Props['vm'] }) {
  const s = vm.sessionForm;
  const u = vm.updateSession;
  const sessionRef = useRef<TextInputInstance>(null);
  const byRef = useRef<TextInputInstance>(null);
  const vehicleRef = useRef<TextInputInstance>(null);
  const dockRef = useRef<TextInputInstance>(null);
  const eway = useRef<TextInputInstance>(null);
  const locRef = useRef<TextInputInstance>(null);
  const typeRef = useRef<TextInputInstance>(null);

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow="Process 02" title="Truck Loading" subtitle="Start or resume a dispatch document." icon={Truck} />

      <Panel style={styles.form}>
        <View style={styles.pair}>
          <TextField style={styles.half} label="Document ID" value={s.documentId} onChangeText={(v) => u({ documentId: v })} placeholder="e.g. 1042" required keyboardType="numeric" onSubmit={() => vehicleRef.current?.focus()} />
          <TextField style={styles.half} label="Vehicle No" value={s.vehicleNo} onChangeText={(v) => u({ vehicleNo: v })} placeholder="Needed if new" capitalize="characters" inputRef={vehicleRef} onSubmit={() => sessionRef.current?.focus()} />
        </View>
        <TextField label="Session ID" value={s.sessionId} onChangeText={(v) => u({ sessionId: v })} placeholder="WTDP2026…" required capitalize="characters" mono inputRef={sessionRef} onSubmit={() => byRef.current?.focus()} />
        <TextField label="Added By" value={s.addedBy} onChangeText={(v) => u({ addedBy: v })} placeholder="Operator name / ID" required inputRef={byRef} onSubmit={() => dockRef.current?.focus()} />
        <View style={styles.pair}>
          <TextField style={styles.half} label="Dock No" value={s.dockNo} onChangeText={(v) => u({ dockNo: v })} placeholder="Optional" inputRef={dockRef} onSubmit={() => eway.current?.focus()} />
          <TextField style={styles.half} label="E-Way Bill No" value={s.ewayBillNo} onChangeText={(v) => u({ ewayBillNo: v })} placeholder="Optional" inputRef={eway} onSubmit={() => locRef.current?.focus()} />
        </View>
        <View style={styles.pair}>
          <TextField style={styles.half} label="Location" value={s.location} onChangeText={(v) => u({ location: v })} placeholder="Optional" inputRef={locRef} onSubmit={() => typeRef.current?.focus()} />
          <TextField style={styles.half} label="Type" value={s.type} onChangeText={(v) => u({ type: v })} placeholder="Optional" keyboardType="numeric" returnKey="done" inputRef={typeRef} onSubmit={vm.startSession} />
        </View>
        <Button label={vm.loading ? 'Loading…' : 'Start / Resume Session'} onPress={vm.startSession} loading={vm.loading} />
      </Panel>
    </ScrollView>
  );
}

function ScanSession({ vm, scannerMode }: Props) {
  const { scanForm: scan, updateScan, loading, flash, trackingDoc, items } = vm;
  const codeRef = useRef<TextInputInstance>(null);
  const serialRef = useRef<TextInputInstance>(null);
  const assetRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => serialRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [loading]);

  // Newest first: on a phone you want the cabinet you just scanned at the top, not 200 rows down.
  const ordered = [...items].reverse();

  const renderItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => <ScanRow item={item} first={index === 0} last={index === ordered.length - 1} />,
    [ordered.length],
  );

  const chips = [vm.sessionForm.vehicleNo || trackingDoc?.vehicleNo || '', vm.sessionForm.dockNo ? `Dock ${vm.sessionForm.dockNo}` : ''].filter(Boolean);

  const header = (
    <View>
      <ScreenHeader
        eyebrow="Process 02"
        title="Truck Loading"
        subtitle={`Doc #${vm.sessionForm.documentId}`}
        mono
        icon={Truck}
        trailing={<Button label="Change" variant="secondary" small onPress={vm.changeSession} />}
      />

      <View style={styles.gap}>
        <CounterCard count={trackingDoc?.count ?? items.length} label="items scanned" status={trackingDoc?.latestStatus} chips={chips} />
      </View>

      <Panel style={styles.gap}>
        <View style={styles.pair}>
          <TextField style={styles.half} label="Model Name" value={scan.modelName} onChangeText={(v) => updateScan({ modelName: v })} placeholder="e.g. CT40HCL" required capitalize="characters" onSubmit={() => codeRef.current?.focus()} />
          <TextField style={styles.half} label="Model Code" value={scan.modelCode} onChangeText={(v) => updateScan({ modelCode: v })} placeholder="e.g. 1795" required inputRef={codeRef} onSubmit={() => serialRef.current?.focus()} />
        </View>

        <ScanInput label="FG Serial No" value={scan.fgSerialNo} onChangeText={(v) => updateScan({ fgSerialNo: v })} onSubmit={vm.scan} inputRef={serialRef} flash={flash} hideKeyboard={scannerMode} />

        <TextField label="Asset Code" value={scan.assetCode} onChangeText={(v) => updateScan({ assetCode: v })} placeholder="Optional" returnKey="done" inputRef={assetRef} onSubmit={vm.scan} />

        <Button label={loading ? 'Logging…' : 'Log Scan'} onPress={vm.scan} loading={loading} />
      </Panel>

      <SectionTitle title="Items in this document" count={items.length} />
    </View>
  );

  return (
    <FlatList
      data={ordered}
      keyExtractor={(item, i) => `${item.fgSerialNo}-${i}`}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon={Truck} title="No items yet" message="Scanned items will show up here." />}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  form: { marginTop: 22 },
  gap: { marginTop: 16 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});

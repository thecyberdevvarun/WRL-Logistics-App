import { PackageOpen } from 'lucide-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type TextInputInstance } from 'react-native';
import type { ScanItem } from '../api/models';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { EmptyState, ScanRow } from '../components/ScanList';
import { ScanInput } from '../components/ScanInput';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { TextField } from '../components/TextField';
import type { useFgUnloading } from '../state/useFgUnloading';
import { colors } from '../theme';

type Props = { vm: ReturnType<typeof useFgUnloading>; scannerMode: boolean };

/** Process 01 – FG Unloading (pages/FGUnloading.jsx). */
export function FgUnloadingScreen({ vm, scannerMode }: Props) {
  const { form, update, recent, loading, flash, refreshing } = vm;
  const scannerRef = useRef<TextInputInstance>(null);
  const serialRef = useRef<TextInputInstance>(null);
  const assetRef = useRef<TextInputInstance>(null);
  const batchRef = useRef<TextInputInstance>(null);

  // Focus the serial field on open and again after every scan so the next barcode lands in it.
  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => serialRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [loading]);

  const renderItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => (
      <ScanRow item={item} first={index === 0} last={index === recent.length - 1} showTime />
    ),
    [recent.length],
  );

  const header = (
    <View>
      <ScreenHeader eyebrow="Process 01" title="FG Unloading" subtitle="Scan finished goods as they're unloaded." icon={PackageOpen} />
      <Panel style={styles.form}>
        <View style={styles.pair}>
          <TextField
            style={styles.half}
            label="Model Name"
            value={form.modelName}
            onChangeText={(v) => update({ modelName: v })}
            placeholder="e.g. FG-2201"
            required
            capitalize="characters"
            onSubmit={() => scannerRef.current?.focus()}
          />
          <TextField
            style={styles.half}
            label="Scanner No"
            value={form.scannerNo}
            onChangeText={(v) => update({ scannerNo: v })}
            placeholder="Device ID"
            inputRef={scannerRef}
            onSubmit={() => serialRef.current?.focus()}
          />
        </View>

        <ScanInput
          label="FG Serial No"
          value={form.fgSerialNo}
          onChangeText={(v) => update({ fgSerialNo: v })}
          onSubmit={vm.submit}
          inputRef={serialRef}
          flash={flash}
          hideKeyboard={scannerMode}
        />

        <View style={styles.pair}>
          <TextField
            style={styles.half}
            label="Asset Code"
            value={form.assetCode}
            onChangeText={(v) => update({ assetCode: v })}
            placeholder="Optional"
            inputRef={assetRef}
            onSubmit={() => batchRef.current?.focus()}
          />
          <TextField
            style={styles.half}
            label="Batch Code"
            value={form.batchCode}
            onChangeText={(v) => update({ batchCode: v })}
            placeholder="Optional"
            inputRef={batchRef}
            returnKey="done"
            onSubmit={vm.submit}
          />
        </View>

        <Button label={loading ? 'Logging…' : 'Log Scan'} onPress={vm.submit} loading={loading} />
      </Panel>
      <SectionTitle title="Recent scans" count={recent.length} />
    </View>
  );

  return (
    <FlatList
      data={recent}
      keyExtractor={(item, i) => `${item.fgSerialNo}-${i}`}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon={PackageOpen} title="No scans yet" message="Logged items will show up here." />}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={vm.pullToRefresh} tintColor={colors.amber} colors={[colors.amber]} progressBackgroundColor={colors.surfaceRaised} />}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  form: { marginTop: 22 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});

import { PackageOpen } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { EmptyState, ScanRow } from '../components/ScanList';
import { ScanDetailDialog, ScanErrorDialog } from '../components/Dialogs';
import { Panel } from '../components/Panel';
import { ScanInput } from '../components/ScanInput';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { StatRow } from '../components/StatRow';
import { SuccessCard } from '../components/SuccessCard';
import type { RecentScan, useUnloading } from '../state/useUnloading';
import { colors, fonts } from '../theme';
import { useState } from 'react';

type Props = { vm: ReturnType<typeof useUnloading>; deviceName: string; scannerMode: boolean; dialogOpen: boolean };

/** Process 01 – FG Unloading: scan the FG label; the database does the validation. */
export function UnloadingScreen({ vm, deviceName, scannerMode, dialogOpen }: Props) {
  const [raw, setRaw] = useState('');
  const [selected, setSelected] = useState<RecentScan | null>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const keepFocus = vm.error === null && !dialogOpen && selected === null;

  // Focus the field on open and again after every scan so the next label lands in it.
  useEffect(() => {
    if (vm.scanning || !keepFocus) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [vm.scanning, keepFocus]);

  const header = (
    <View style={styles.header}>
      <ScreenHeader eyebrow="Process 01" title="FG Unloading" subtitle="Scan the FG label to log the cabinet." icon={PackageOpen} />
      <StatRow
        stats={[
          { label: 'Scanned', value: vm.scanned, color: colors.green },
          { label: 'Rejected', value: vm.rejected, color: colors.red },
        ]}
      />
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
      {vm.banner && (
        <SuccessCard title="FG Unloading Completed" lines={[['Model', vm.banner.modelName], ['FG Serial', vm.banner.fgSerialNo], ['Asset Code', vm.banner.assetCode]]} />
      )}
      <SectionTitle title="Recent scans (this session)" count={vm.recent.length} />
    </View>
  );

  return (
    <>
      <FlatList
        data={vm.recent}
        keyExtractor={(_, i) => String(vm.recent.length - i)}
        renderItem={({ item, index }) => (
          <ScanRow
            index={index + 1}
            model={item.modelName}
            serial={item.fgSerialNo}
            asset={item.assetCode}
            time={item.time}
            first={index === 0}
            last={index === vm.recent.length - 1}
            rejected={item.status !== 'Valid'}
            onPress={() => setSelected(item)}
            trailing={
              <Text style={[styles.status, { color: item.status === 'Valid' ? colors.green : colors.red }]} numberOfLines={2}>
                {item.status}
              </Text>
            }
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon={PackageOpen} title="No scans yet" message="Scan an FG label to begin." />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />
      <ScanErrorDialog message={vm.error} onClose={vm.clearError} />
      <ScanDetailDialog item={selected} deviceName={deviceName} onClose={() => setSelected(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  header: { gap: 16 },
  status: { maxWidth: 110, textAlign: 'right', fontFamily: fonts.monoBold, fontSize: 11 },
});

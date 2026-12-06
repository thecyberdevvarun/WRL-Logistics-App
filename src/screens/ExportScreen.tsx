import { FileUp } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { ScanItem } from '../api/models';
import { Button } from '../components/Button';
import { CounterCard } from '../components/CounterCard';
import { ConfirmDialog } from '../components/Dialogs';
import { Panel } from '../components/Panel';
import { EmptyState, ScanRow } from '../components/ScanList';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionTitle } from '../components/SectionTitle';
import { TextField } from '../components/TextField';
import type { useExport } from '../state/useExport';

type Props = { vm: ReturnType<typeof useExport> };

/** Process 03 – Export Dispatch (pages/Export.jsx). */
export function ExportScreen({ vm }: Props) {
  const [confirm, setConfirm] = useState(false);
  const doc = vm.trackingDoc;
  const showingExported = vm.exported.length > 0;
  const list = showingExported ? vm.exported : vm.items;

  const renderItem = useCallback(
    ({ item, index }: { item: ScanItem; index: number }) => <ScanRow item={item} first={index === 0} last={index === list.length - 1} />,
    [list.length],
  );

  const header = (
    <View>
      <ScreenHeader eyebrow="Process 03" title="Export Dispatch" subtitle="Finalize a document and push it to Dispatch Master." icon={FileUp} />

      <Panel style={styles.gap}>
        <TextField label="Document ID" value={vm.documentId} onChangeText={vm.setDocumentId} placeholder="e.g. 1042" required keyboardType="numeric" returnKey="done" onSubmit={vm.load} />
        <Button label={vm.loading ? 'Loading…' : 'Load Document'} variant="secondary" onPress={vm.load} loading={vm.loading} />
      </Panel>

      {vm.loaded && doc ? (
        <View style={styles.gap}>
          <CounterCard count={vm.items.length} label="staged items" status={doc.latestStatus} chips={doc.vehicleNo ? [doc.vehicleNo] : []} />
          <View style={styles.gap}>
            {vm.items.length > 0 ? (
              <Button label={vm.loading ? 'Exporting…' : `Export ${vm.items.length} item(s) to Dispatch Master`} icon={FileUp} onPress={() => setConfirm(true)} loading={vm.loading} />
            ) : doc.latestStatus === 'Exported' && !showingExported ? (
              <Button label="View Exported Records" variant="secondary" onPress={vm.viewExported} loading={vm.loading} />
            ) : null}
          </View>
        </View>
      ) : null}

      <SectionTitle title={showingExported ? 'Exported records' : 'Staged items'} count={list.length} />
    </View>
  );

  return (
    <>
      <FlatList
        data={list}
        keyExtractor={(item, i) => `${item.fgSerialNo}-${i}`}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon={FileUp} title="Nothing to show" message="Load a document to preview its items." />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />

      <ConfirmDialog
        visible={confirm}
        title={`Export ${vm.items.length} item(s)?`}
        message={`This moves them to Dispatch Master and clears the staged list for Doc #${vm.documentId.trim()}.`}
        confirmLabel="Export"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          vm.exportDoc();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  gap: { marginTop: 16 },
});

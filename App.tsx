import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar,
  Text, View, RefreshControl, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import {
  ApiError, ScanItem, TrackingDocument, checkHealth, exportDispatch, getApiBaseUrl,
  getExportedRecords, getSession, listFgUnloading, normalizeBaseUrl, scanFgUnloading,
  scanTruckLoading, setApiBaseUrl,
} from './src/api';
import { Button, Card, EmptyState, Field, SectionTitle, StatusPill } from './src/components';
import { C, radius } from './src/theme';

type Tab = 'home' | 'unloading' | 'loading' | 'export';
const STORE_URL = 'wrl_api_base_url';
const makeSessionId = () => `WTDP${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
const messageOf = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please try again.';

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [baseUrl, setBaseUrl] = useState(getApiBaseUrl());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [connected, setConnected] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [fgModel, setFgModel] = useState('');
  const [scannerNo, setScannerNo] = useState('');
  const [fgSerial, setFgSerial] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [recent, setRecent] = useState<ScanItem[]>([]);
  const fgInput = useRef<TextInput>(null);

  const [docId, setDocId] = useState('');
  const [sessionId, setSessionId] = useState(makeSessionId());
  const [addedBy, setAddedBy] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [ewayBillNo, setEwayBillNo] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState('');
  const [dockNo, setDockNo] = useState('');
  const [sessionStarted, setSessionStarted] = useState(false);
  const [trackingDoc, setTrackingDoc] = useState<TrackingDocument | null>(null);
  const [truckItems, setTruckItems] = useState<ScanItem[]>([]);
  const [truckModel, setTruckModel] = useState('');
  const [modelCode, setModelCode] = useState('');
  const [truckSerial, setTruckSerial] = useState('');
  const [truckAsset, setTruckAsset] = useState('');
  const truckInput = useRef<TextInput>(null);

  const [exportDocId, setExportDocId] = useState('');
  const [exportLoaded, setExportLoaded] = useState(false);
  const [exportTracking, setExportTracking] = useState<TrackingDocument | null>(null);
  const [exportItems, setExportItems] = useState<ScanItem[]>([]);
  const [exportedItems, setExportedItems] = useState<ScanItem[]>([]);

  const notify = useCallback((text: string, error = false) => {
    setToast({ text, error });
    setTimeout(() => setToast(current => current?.text === text ? null : current), error ? 4000 : 2200);
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORE_URL);
      if (saved) {
        const normalized = normalizeBaseUrl(saved);
        setApiBaseUrl(normalized); setBaseUrl(normalized);
        setConnected(false);
      } else {
        setSettingsDraft('');
        setSettingsOpen(true);
      }
    })();
  }, []);

  const refreshFg = useCallback(async () => {
    try { setRecent((await listFgUnloading()).slice(0, 15)); } catch { /* best effort */ }
  }, []);
  useEffect(() => { if (baseUrl) refreshFg(); }, [baseUrl, refreshFg]);

  const withBusy = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { notify(messageOf(e), true); } finally { setBusy(false); }
  };

  const saveSettings = async () => {
    const normalized = normalizeBaseUrl(settingsDraft);
    setApiBaseUrl(normalized); setBaseUrl(normalized);
    await AsyncStorage.setItem(STORE_URL, normalized);
    setSettingsOpen(false); setConnected(false);
    notify('Server address saved');
  };
  const testServer = async () => {
    await withBusy(async () => {
      const text = await checkHealth(settingsDraft || baseUrl);
      setConnected(true); notify(text || 'Connected to server');
    });
  };

  const submitFg = () => withBusy(async () => {
    if (!fgModel.trim() || !fgSerial.trim()) throw new ApiError('Model name and serial number are required');
    await scanFgUnloading({ modelName: fgModel, scannerNo, fgSerialNo: fgSerial, assetCode, batchCode });
    notify(`Logged ${fgSerial.trim()}`);
    setFgSerial(''); setAssetCode(''); setBatchCode('');
    await refreshFg();
    setTimeout(() => fgInput.current?.focus(), 180);
  });

  const startSession = () => withBusy(async () => {
    if (!docId.trim() || !sessionId.trim() || !addedBy.trim()) throw new ApiError('Document ID, Session ID and Added By are required');
    const data = await getSession(docId);
    setTrackingDoc(data.trackingDocument); setTruckItems(data.items);
    if (data.trackingDocument?.sessionId) setSessionId(data.trackingDocument.sessionId);
    setSessionStarted(true);
    notify(data.trackingDocument ? 'Resumed existing session' : 'New session ready — scan the first item');
    setTimeout(() => truckInput.current?.focus(), 200);
  });

  const refreshTruck = async () => {
    try {
      const data = await getSession(docId);
      setTrackingDoc(data.trackingDocument); setTruckItems(data.items);
    } catch { /* best effort refresh after a successful scan */ }
  };
  const submitTruck = () => withBusy(async () => {
    if (!truckModel.trim() || !modelCode.trim() || !truckSerial.trim()) throw new ApiError('Model name, model code and serial number are required');
    if (!trackingDoc && !vehicleNo.trim()) throw new ApiError('Vehicle No is required for a new document. Tap Change and add it.');
    const serial = truckSerial.trim();
    if (truckItems.some(item => item.fgSerialNo.toLowerCase() === serial.toLowerCase())) {
      setTruckSerial('');
      throw new ApiError(`${serial} is already scanned in this document`);
    }
    await scanTruckLoading({
      modelName: truckModel, modelCode, fgSerialNo: truckSerial, assetCode: truckAsset,
      sessionId, documentId: docId, addedBy, ewayBillNo, vehicleNo, location, type, dockNo,
    });
    notify(`Logged ${serial}`);
    setTruckSerial(''); setTruckAsset('');
    await refreshTruck();
    setTimeout(() => truckInput.current?.focus(), 180);
  });

  const loadExport = () => withBusy(async () => {
    if (!exportDocId.trim()) throw new ApiError('Enter a Document ID');
    const data = await getSession(exportDocId);
    setExportTracking(data.trackingDocument); setExportItems(data.items); setExportedItems([]); setExportLoaded(true);
    if (!data.trackingDocument) notify('No document found with that ID', true);
  });
  const doExport = () => Alert.alert('Confirm dispatch export', `This moves ${exportItems.length} item(s) to Dispatch Master and clears the staged list for Doc #${exportDocId.trim()}.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Export records', style: 'destructive', onPress: () => withBusy(async () => {
      const result = await exportDispatch(exportDocId);
      setExportedItems(result.records); setExportItems([]); notify(result.message);
      try { setExportTracking((await getSession(exportDocId)).trackingDocument); } catch { /* keep current header */ }
    }) },
  ]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (tab === 'unloading') await refreshFg();
      if (tab === 'loading' && sessionStarted) await refreshTruck();
      if (tab === 'export' && exportLoaded) {
        const data = await getSession(exportDocId);
        setExportTracking(data.trackingDocument); setExportItems(data.items);
      }
    } catch (e) { notify(messageOf(e), true); }
    finally { setRefreshing(false); }
  };

  const pageTitle = tab === 'home' ? 'Operations' : tab === 'unloading' ? 'FG Unloading' : tab === 'loading' ? 'Truck Loading' : 'Export Dispatch';

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
    <StatusBar barStyle="light-content" backgroundColor={C.bg}/>
    <ExpoStatusBar style="light"/>
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.border }}>
      <Pressable onPress={() => { Keyboard.dismiss(); setTab('home'); }} style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 11 }}>
        <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: '#16375C', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="scan" size={24} color={C.blue}/>
        </View>
        <View>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '900', letterSpacing: 0.2 }}>WRL LOGISTIC</Text>
          <Text style={{ color: C.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1.1 }}>WAREHOUSE OPERATIONS</Text>
        </View>
      </Pressable>
      <View style={{ alignItems: 'flex-end', marginRight: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: connected ? C.green : C.amber }}/>
          <Text style={{ color: C.muted, fontSize: 10, fontWeight: '700' }}>{connected ? 'SERVER ONLINE' : 'SERVER NOT TESTED'}</Text>
        </View>
      </View>
      <Pressable onPress={() => { setSettingsDraft(baseUrl); setSettingsOpen(true); }} hitSlop={10} style={{ padding: 8 }}>
        <Ionicons name="settings-outline" size={22} color={C.muted}/>
      </Pressable>
    </View>

    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 28, maxWidth: 680, width: '100%', alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.blue}/>}
      >
        {tab === 'home' ? <Home onSelect={setTab} baseUrl={baseUrl}/> : null}
        {tab === 'unloading' ? <View style={{ gap: 15 }}>
          <PageHeading title="FG Unloading" subtitle="Receive finished goods and register every unit." icon="cube-outline" />
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={sectionLabel}>SCAN DETAILS</Text>
              <View style={tinyBadge}><Text style={tinyBadgeText}>PROCESS 01</Text></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Model name" value={fgModel} onChangeText={setFgModel} placeholder="e.g. CT40HCL" required/>
              <Field label="Scanner no." value={scannerNo} onChangeText={setScannerNo} placeholder="Device ID"/>
            </View>
            <View style={{ gap: 7 }}>
              <Text style={fieldLabel}>FG SERIAL NUMBER *</Text>
              <TextInput ref={fgInput} value={fgSerial} onChangeText={setFgSerial} onSubmitEditing={submitFg}
                placeholder="Scan barcode here" placeholderTextColor={C.subtle} autoCapitalize="characters" autoCorrect={false}
                returnKeyType="done" blurOnSubmit={false}
                style={scanInputStyle}/>
              <Text style={hint}><Ionicons name="barcode-outline" size={13} color={C.blue}/> Keep this field focused. Use the Zebra scan trigger.</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Asset code" value={assetCode} onChangeText={setAssetCode} placeholder="Optional"/>
              <Field label="Batch code" value={batchCode} onChangeText={setBatchCode} placeholder="Optional"/>
            </View>
            <Button title="Log FG scan" icon="checkmark-circle-outline" onPress={submitFg} loading={busy}/>
          </Card>
          <SectionTitle title="Recent scans" right={`${recent.length} shown`}/>
          <ScanList items={recent} emptyTitle="No scans yet" emptyMessage="Successfully logged finished goods will appear here." showTime/>
        </View> : null}

        {tab === 'loading' ? <View style={{ gap: 15 }}>
          <PageHeading title="Truck Loading" subtitle="Scan finished goods against a dispatch document." icon="car-outline"/>
          {!sessionStarted ? <Card>
            <Text style={sectionLabel}>SESSION SETUP</Text>
            <Field label="Document ID" value={docId} onChangeText={setDocId} placeholder="e.g. 1042" keyboardType="numeric" required/>
            <Field label="Session ID" value={sessionId} onChangeText={setSessionId} placeholder="WTDP2026..." required/>
            <Field label="Added by" value={addedBy} onChangeText={setAddedBy} placeholder="Operator name / ID" required/>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Vehicle no." value={vehicleNo} onChangeText={setVehicleNo} placeholder="Required for new doc"/>
              <Field label="Dock no." value={dockNo} onChangeText={setDockNo} placeholder="Optional"/>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="E-way bill no." value={ewayBillNo} onChangeText={setEwayBillNo} placeholder="Optional"/>
              <Field label="Location" value={location} onChangeText={setLocation} placeholder="Optional"/>
            </View>
            <Field label="Type" value={type} onChangeText={setType} placeholder="Optional" keyboardType="numeric"/>
            <Button title="Start / Resume session" icon="play-circle-outline" onPress={startSession} loading={busy}/>
            <Text style={hint}>An existing document resumes using its original Session ID.</Text>
          </Card> : <>
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={sectionLabel}>ACTIVE DISPATCH</Text>
                  <Text style={{ color: C.text, fontSize: 19, fontWeight: '900', marginTop: 4 }}>Document #{docId}</Text>
                </View>
                <Button title="Change" variant="ghost" onPress={() => setSessionStarted(false)}/>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.surface2, padding: 13, borderRadius: 12 }}>
                <View><Text style={mutedSmall}>ITEMS SCANNED</Text><Text style={{ color: C.text, fontSize: 25, fontWeight: '900' }}>{trackingDoc?.count ?? truckItems.length}</Text></View>
                <StatusPill value={trackingDoc?.latestStatus}/>
              </View>
            </Card>
            <Card>
              <Text style={sectionLabel}>ITEM SCAN</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Field label="Model name" value={truckModel} onChangeText={setTruckModel} placeholder="e.g. CT40HCL" required/>
                <Field label="Model code" value={modelCode} onChangeText={setModelCode} placeholder="e.g. 1795" required/>
              </View>
              <View style={{ gap: 7 }}>
                <Text style={fieldLabel}>FG SERIAL NUMBER *</Text>
                <TextInput ref={truckInput} value={truckSerial} onChangeText={setTruckSerial} onSubmitEditing={submitTruck}
                  placeholder="Scan barcode here" placeholderTextColor={C.subtle} autoCapitalize="characters" autoCorrect={false}
                  returnKeyType="done" blurOnSubmit={false} style={scanInputStyle}/>
                <Text style={hint}><Ionicons name="barcode-outline" size={13} color={C.blue}/> Trigger scan to log the next unit.</Text>
              </View>
              <Field label="Asset code" value={truckAsset} onChangeText={setTruckAsset} placeholder="Optional"/>
              <Button title="Log truck scan" icon="add-circle-outline" onPress={submitTruck} loading={busy}/>
            </Card>
            <SectionTitle title="Items in this document" right={`${truckItems.length} items`}/>
            <ScanList items={[...truckItems].reverse()} emptyTitle="No items yet" emptyMessage="Scanned items will appear here, newest first."/>
          </>}
        </View> : null}

        {tab === 'export' ? <View style={{ gap: 15 }}>
          <PageHeading title="Export Dispatch" subtitle="Review staged items and move them to Dispatch Master." icon="cloud-upload-outline"/>
          <Card>
            <Text style={sectionLabel}>FIND DISPATCH DOCUMENT</Text>
            <Field label="Document ID" value={exportDocId} onChangeText={v => { setExportDocId(v); setExportLoaded(false); }} placeholder="e.g. 1042" keyboardType="numeric" required/>
            <Button title="Load document" icon="search-outline" variant="secondary" onPress={loadExport} loading={busy}/>
          </Card>
          {exportLoaded ? <>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View><Text style={sectionLabel}>DOCUMENT SUMMARY</Text><Text style={{ color: C.text, fontSize: 23, fontWeight: '900', marginTop: 4 }}>{exportItems.length || exportedItems.length}</Text><Text style={mutedSmall}>{exportedItems.length ? 'exported records' : 'staged items'}</Text></View>
                <StatusPill value={exportTracking?.latestStatus}/>
              </View>
              {exportItems.length > 0 ? <Button title={`Export ${exportItems.length} item(s) to Dispatch Master`} icon="cloud-upload-outline" onPress={doExport} loading={busy}/> : null}
              {exportItems.length === 0 && (exportTracking?.latestStatus || '').toLowerCase() === 'exported'
                ? <Button title="View exported records" icon="list-outline" variant="secondary" onPress={() => withBusy(async () => setExportedItems(await getExportedRecords(exportDocId)))} loading={busy}/> : null}
            </Card>
            <SectionTitle title={exportedItems.length ? 'Exported records' : 'Staged items'}/>
            <ScanList items={exportedItems.length ? exportedItems : exportItems} emptyTitle="Nothing to show" emptyMessage="This document has no staged records."/>
          </> : null}
        </View> : null}
      </ScrollView>
    </View>

    <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 7, paddingBottom: Platform.OS === 'android' ? 8 : 4 }}>
      <NavItem icon="grid-outline" label="Home" active={tab === 'home'} onPress={() => { Keyboard.dismiss(); setTab('home'); }}/>
      <NavItem icon="cube-outline" label="Unloading" active={tab === 'unloading'} onPress={() => { Keyboard.dismiss(); setTab('unloading'); }}/>
      <NavItem icon="car-outline" label="Loading" active={tab === 'loading'} onPress={() => { Keyboard.dismiss(); setTab('loading'); }}/>
      <NavItem icon="cloud-upload-outline" label="Export" active={tab === 'export'} onPress={() => { Keyboard.dismiss(); setTab('export'); }}/>
    </View>

    {toast ? <View pointerEvents="none" style={{ position: 'absolute', top: 58, left: 16, right: 16, alignItems: 'center' }}>
      <View style={{ backgroundColor: toast.error ? '#4A2631' : '#163A32', borderWidth: 1, borderColor: toast.error ? '#8B3D4C' : '#28775C', borderRadius: 13, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 520 }}>
        <Ionicons name={toast.error ? 'alert-circle' : 'checkmark-circle'} size={18} color={toast.error ? '#FF9299' : C.green}/>
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '700', flexShrink: 1 }}>{toast.text}</Text>
      </View>
    </View> : null}

    {settingsOpen ? <SettingsPanel
      initial={settingsDraft} busy={busy} onChange={setSettingsDraft} onTest={testServer}
      onSave={saveSettings} onClose={() => { if (baseUrl) setSettingsOpen(false); }}
    /> : null}
  </SafeAreaView>;
}

const sectionLabel = { color: C.muted, fontSize: 11, fontWeight: '900' as const, letterSpacing: 1.1 };
const fieldLabel = { color: C.muted, fontSize: 11, fontWeight: '800' as const, letterSpacing: 0.7 };
const mutedSmall = { color: C.muted, fontSize: 11, fontWeight: '600' as const };
const hint = { color: C.muted, fontSize: 11, lineHeight: 16 };
const tinyBadge = { backgroundColor: '#183657', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99 };
const tinyBadgeText = { color: C.blue, fontSize: 10, fontWeight: '900' as const };
const scanInputStyle = {
  minHeight: 56, borderRadius: 14, borderWidth: 1.5, borderColor: C.blueDark,
  backgroundColor: '#0A1728', paddingHorizontal: 14, color: C.text, fontSize: 17,
  fontWeight: '700' as const, letterSpacing: 0.3,
};
function PageHeading({ title, subtitle, icon }: { title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 3 }}>
    <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: '#16375C', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={25} color={C.blue}/>
    </View>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ color: C.text, fontSize: 22, fontWeight: '900' }}>{title}</Text>
      <Text style={{ color: C.muted, fontSize: 12, lineHeight: 17 }}>{subtitle}</Text>
    </View>
  </View>;
}
function Home({ onSelect, baseUrl }: { onSelect: (tab: Tab) => void; baseUrl: string }) {
  const items: { tab: Tab; icon: keyof typeof Ionicons.glyphMap; title: string; desc: string; tag: string }[] = [
    { tab: 'unloading', icon: 'cube-outline', title: 'FG Unloading', desc: 'Receive finished goods and register each unit.', tag: 'PROCESS 01' },
    { tab: 'loading', icon: 'car-outline', title: 'Truck Loading', desc: 'Scan units against an active dispatch document.', tag: 'PROCESS 02' },
    { tab: 'export', icon: 'cloud-upload-outline', title: 'Export Dispatch', desc: 'Review staged items and export to Dispatch Master.', tag: 'PROCESS 03' },
  ];
  return <View style={{ gap: 19 }}>
    <View style={{ paddingTop: 8, paddingBottom: 5 }}>
      <Text style={{ color: C.muted, fontSize: 11, fontWeight: '900', letterSpacing: 1.5 }}>WESTERN REFRIGERATION</Text>
      <Text style={{ color: C.text, fontSize: 28, fontWeight: '900', marginTop: 6 }}>Warehouse{'\n'}Operations</Text>
      <Text style={{ color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 8 }}>Choose an operation to begin scanning and tracking finished goods.</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ flex: 1, backgroundColor: '#142A43', borderRadius: 15, padding: 14, gap: 4 }}>
        <Ionicons name="scan-outline" size={19} color={C.blue}/>
        <Text style={{ color: C.text, fontSize: 14, fontWeight: '900' }}>Scan ready</Text>
        <Text style={{ color: C.muted, fontSize: 10 }}>Zebra DataWedge keyboard mode</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: '#173329', borderRadius: 15, padding: 14, gap: 4 }}>
        <Ionicons name="server-outline" size={19} color={C.green}/>
        <Text style={{ color: C.text, fontSize: 14, fontWeight: '900' }}>API linked</Text>
        <Text style={{ color: C.muted, fontSize: 10 }} numberOfLines={1}>{baseUrl.replace(/^https?:\/\//, '')}</Text>
      </View>
    </View>
    <SectionTitle title="Select a process" right="3 OPERATIONS"/>
    {items.map(item => <Pressable key={item.tab} onPress={() => onSelect(item.tab)} style={({ pressed }) => ({
      backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, borderRadius: 18, padding: 17,
      flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.78 : 1,
    })}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: '#183657', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={item.icon} size={24} color={C.blue}/>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: C.blue, fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{item.tag}</Text>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>{item.title}</Text>
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 16 }}>{item.desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={C.subtle}/>
    </Pressable>)}
    <View style={{ backgroundColor: '#121F31', borderRadius: 15, padding: 14, flexDirection: 'row', gap: 10 }}>
      <Ionicons name="information-circle-outline" size={18} color={C.blue}/>
      <Text style={{ color: C.muted, fontSize: 11, lineHeight: 17, flex: 1 }}>Connect the handheld scanner and backend server to the same warehouse network. Configure the API address from Settings.</Text>
    </View>
  </View>;
}
function ScanList({ items, emptyTitle, emptyMessage, showTime }: { items: ScanItem[]; emptyTitle: string; emptyMessage: string; showTime?: boolean }) {
  if (!items.length) return <Card><EmptyState title={emptyTitle} message={emptyMessage} icon="barcode-outline"/></Card>;
  return <Card style={{ padding: 0, overflow: 'hidden', gap: 0 }}>
    {items.map((item, index) => <View key={`${item.fgSerialNo}-${index}`} style={{ paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: index === items.length - 1 ? 0 : 1, borderBottomColor: C.border, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#183657', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="barcode-outline" size={18} color={C.blue}/>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800' }}>{item.fgSerialNo || '—'}</Text>
        <Text style={{ color: C.muted, fontSize: 11 }}>{item.modelName || 'Unknown model'}</Text>
      </View>
      {showTime && item.time ? <Text style={{ color: C.subtle, fontSize: 10 }}>{String(item.time).slice(0, 16)}</Text> : null}
    </View>)}
  </Card>;
}
function NavItem({ icon, label, active, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; active: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 5 }}>
    <Ionicons name={icon} size={21} color={active ? C.blue : C.subtle}/>
    <Text style={{ color: active ? C.blue : C.subtle, fontSize: 10, fontWeight: active ? '900' : '700' }}>{label}</Text>
  </Pressable>;
}
function SettingsPanel({ initial, busy, onChange, onTest, onSave, onClose }: {
  initial: string; busy: boolean; onChange: (v: string) => void; onTest: () => void; onSave: () => void; onClose: () => void;
}) {
  return <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0009', justifyContent: 'center', padding: 18 }}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, borderWidth: 1, borderColor: C.border, padding: 19, gap: 15 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View><Text style={{ color: C.text, fontSize: 19, fontWeight: '900' }}>Server settings</Text><Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>Connect to your warehouse API</Text></View>
          <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={22} color={C.muted}/></Pressable>
        </View>
        <Field label="Server URL" value={initial} onChangeText={onChange} placeholder="192.168.1.20:3000" keyboardType="url" autoCapitalize="none"/>
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 17 }}>Enter your server IP and port. The /api path is added automatically. Example: http://192.168.1.20:3000/api</Text>
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <View style={{ flex: 1 }}><Button title="Test connection" variant="secondary" icon="pulse-outline" onPress={onTest} loading={busy}/></View>
          <View style={{ flex: 1 }}><Button title="Save server" icon="save-outline" onPress={onSave}/></View>
        </View>
        <Text style={{ color: C.subtle, fontSize: 10 }}>Android emulator default: 10.0.2.2:3000. Zebra handheld: use the backend computer's LAN IP.</Text>
      </View>
    </KeyboardAvoidingView>
  </View>;
}

import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { JetBrainsMono_400Regular, JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppHeader } from './src/components/AppHeader';
import { PinDialog, SettingsDialog } from './src/components/Dialogs';
import { ScreenFrame } from './src/components/ScreenFrame';
import { TabBar } from './src/components/TabBar';
import { ToastHost } from './src/components/ToastHost';
import type { Screen } from './src/navigation';
import { Db } from './src/db';
import { DispatchScreen } from './src/screens/DispatchScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { UnloadingScreen } from './src/screens/UnloadingScreen';
import { isConfigured, settingsStore, useSettings, type Settings } from './src/storage/settings';
import { ToastProvider, useToast } from './src/state/toast';
import { useDbStatus } from './src/state/useDbStatus';
import { useDispatch } from './src/state/useDispatch';
import { useKeyboardVisible } from './src/state/useKeyboardVisible';
import { useUnloading } from './src/state/useUnloading';
import { colors } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_600SemiBold,
  });
  const [settingsReady, setSettingsReady] = useState(false);

  useEffect(() => {
    settingsStore.load().finally(() => setSettingsReady(true));
  }, []);

  const ready = (fontsLoaded || !!fontError) && settingsReady;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const toast = useToast();
  const settings = useSettings();
  const configured = isConfigured(settings);

  // Hooks live here (not in the screens) so an in-progress dispatch survives switching tabs.
  const unloading = useUnloading();
  const dispatch = useDispatch(toast);
  const status = useDbStatus(settings.db, configured);

  const [screen, setScreen] = useState<Screen>('home');
  const [showSettings, setShowSettings] = useState(!configured);
  const [askPin, setAskPin] = useState(false); // supervisor PIN gate in front of Settings
  const keyboardVisible = useKeyboardVisible();
  const dialogOpen = showSettings || askPin;

  // Android back: any process screen -> Home; Home -> normal exit.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen !== 'home') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  // First run has no login yet, so Settings opens without the PIN; afterwards the gear asks for it.
  const openSettings = useCallback(() => (configured ? setAskPin(true) : setShowSettings(true)), [configured]);

  const saveSettings = useCallback(async (v: { db: Settings['db']; deviceName: string; scannerMode: boolean }) => {
    setShowSettings(false);
    await settingsStore.save(v);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <AppHeader onHome={() => setScreen('home')} onSettings={openSettings} status={status} deviceName={settings.deviceName} />

      {/* Edge-to-edge Android no longer resizes for the keyboard, so pad the content area ourselves. */}
      <KeyboardAvoidingView behavior="padding" style={styles.body}>
        <ScreenFrame>
          {screen === 'home' && <HomeScreen onNavigate={setScreen} onOpenSettings={openSettings} status={status} scannerMode={settings.scannerMode} isDemo={Db.isDemo} />}
          {screen === 'unloading' && <UnloadingScreen vm={unloading} deviceName={settings.deviceName} scannerMode={settings.scannerMode} dialogOpen={dialogOpen} />}
          {screen === 'dispatch' && <DispatchScreen vm={dispatch} deviceName={settings.deviceName} scannerMode={settings.scannerMode} dialogOpen={dialogOpen} />}
        </ScreenFrame>
      </KeyboardAvoidingView>

      {!keyboardVisible && <TabBar current={screen} onSelect={setScreen} />}
      <ToastHost />

      <PinDialog visible={askPin} onDismiss={() => setAskPin(false)} onSuccess={() => { setAskPin(false); setShowSettings(true); }} />
      <SettingsDialog
        visible={showSettings}
        initial={settings}
        canDismiss={configured}
        onSave={saveSettings}
        onClose={() => setShowSettings(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  body: { flex: 1 },
});

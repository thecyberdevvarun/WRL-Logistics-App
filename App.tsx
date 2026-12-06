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
import { SettingsDialog } from './src/components/Dialogs';
import { ScreenFrame } from './src/components/ScreenFrame';
import { TabBar } from './src/components/TabBar';
import { ToastHost } from './src/components/ToastHost';
import type { Screen } from './src/navigation';
import { ExportScreen } from './src/screens/ExportScreen';
import { FgUnloadingScreen } from './src/screens/FgUnloadingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { TruckLoadingScreen } from './src/screens/TruckLoadingScreen';
import { settingsStore, useSettings } from './src/storage/settings';
import { ToastProvider, useToast } from './src/state/toast';
import { useExport } from './src/state/useExport';
import { useFgUnloading } from './src/state/useFgUnloading';
import { useKeyboardVisible } from './src/state/useKeyboardVisible';
import { useServerStatus } from './src/state/useServerStatus';
import { useTruckLoading } from './src/state/useTruckLoading';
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

  // Hooks live here (not in the screens) so an in-progress loading session survives switching tabs.
  const fg = useFgUnloading(toast, settings.baseUrl);
  const truck = useTruckLoading(toast);
  const exp = useExport(toast);
  const status = useServerStatus(settings.baseUrl, settings.configured);

  const [screen, setScreen] = useState<Screen>('home');
  const [showSettings, setShowSettings] = useState(!settings.configured);
  const keyboardVisible = useKeyboardVisible();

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

  const saveSettings = useCallback(async (v: { baseUrl: string; scannerMode: boolean }) => {
    setShowSettings(false);
    await settingsStore.save(v);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <AppHeader onHome={() => setScreen('home')} onSettings={() => setShowSettings(true)} status={status} />

      {/* Edge-to-edge Android no longer resizes for the keyboard, so pad the content area ourselves. */}
      <KeyboardAvoidingView behavior="padding" style={styles.body}>
        <ScreenFrame>
          {screen === 'home' && (
            <HomeScreen
              onNavigate={setScreen}
              onOpenSettings={() => setShowSettings(true)}
              status={status}
              baseUrl={settings.baseUrl}
              scannerMode={settings.scannerMode}
            />
          )}
          {screen === 'unloading' && <FgUnloadingScreen vm={fg} scannerMode={settings.scannerMode} />}
          {screen === 'loading' && <TruckLoadingScreen vm={truck} scannerMode={settings.scannerMode} />}
          {screen === 'export' && <ExportScreen vm={exp} />}
        </ScreenFrame>
      </KeyboardAvoidingView>

      {!keyboardVisible && <TabBar current={screen} onSelect={setScreen} />}
      <ToastHost />

      <SettingsDialog
        visible={showSettings}
        firstRun={!settings.configured}
        initialUrl={settings.baseUrl}
        initialScannerMode={settings.scannerMode}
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

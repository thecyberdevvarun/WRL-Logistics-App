import type { ExpoConfig } from 'expo/config';

/**
 * versionCode / versionName come from CI (see .github/workflows/android-apk.yml) so every build
 * has a higher number than the last and can be installed over the previous one.
 */
const versionCode = Number.parseInt(process.env.APP_VERSION_CODE ?? '1', 10) || 1;
const versionName = process.env.APP_VERSION_NAME ?? '1.0.0';

const config: ExpoConfig = {
  name: 'WRL Dispatch',
  slug: 'wrl-dispatch-scanner',
  scheme: 'wrldispatch',
  version: versionName,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0A0E14',

  android: {
    package: 'com.wrl.dispatchscanner',
    versionCode,
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
      backgroundColor: '#0E121A',
    },
    predictiveBackGestureEnabled: false,
    // The app only needs INTERNET (+ VIBRATE for scan haptics); drop the extras Expo adds by default.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
  },

  plugins: [
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 220,
        resizeMode: 'contain',
        backgroundColor: '#0A0E14',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // The dispatch server lives on the warehouse LAN over plain http://192.168.x.x:3000.
          usesCleartextTraffic: true,
          // First builds ship un-minified: bigger by a few MB, but avoids R8 failures. Set true once the pipeline is green.
          enableMinifyInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
        },
      },
    ],
  ],
};

export default config;

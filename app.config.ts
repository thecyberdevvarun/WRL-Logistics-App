import type { ExpoConfig } from 'expo/config';

/**
 * versionCode / versionName come from CI (see .github/workflows/android-apk.yml) so every build
 * has a higher number than the last and can be installed over the previous one.
 */
const versionCode = Number.parseInt(process.env.APP_VERSION_CODE ?? '1', 10) || 1;
const versionName = process.env.APP_VERSION_NAME ?? '1.0.0';

const config: ExpoConfig = {
  name: 'WRL Logistic App',
  slug: 'wrl-logistic-app',
  scheme: 'wrllogistic',
  version: versionName,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0A0E14',

  android: {
    package: 'com.wrl.logisticapp',
    versionCode,
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
      backgroundColor: '#0E121A',
    },
    predictiveBackGestureEnabled: false,
    // INTERNET (SQL Server over TCP) + VIBRATE (scan haptics / error buzz) are all the app needs;
    // drop the extras Expo adds by default. No cleartext-HTTP flag any more: nothing speaks HTTP.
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
          // REQUIRED OFF: the jTDS SQL Server driver loads its classes reflectively, so R8 shrinking breaks it
          // (the standalone app had the same rule). Do not turn these on.
          enableMinifyInReleaseBuilds: false,
          enableShrinkResourcesInReleaseBuilds: false,
        },
      },
    ],
  ],
};

export default config;

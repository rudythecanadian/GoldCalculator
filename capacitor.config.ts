import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.goldcalculator.app',
  appName: 'Gold Calculator',
  webDir: 'dist/public',
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: "default",
      backgroundColor: "#ffffff",
      overlaysWebView: false,
    },
  },
  ios: {
    contentInset: "never",
    allowsLinkPreview: false,
    presentationStyle: "fullscreen",
    backgroundColor: "#ffffff",
  },
  server: {
    url: "http://localhost:5000",
    cleartext: true
  }
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.4f9002ca4f684415bfcecf5369933832',
  appName: 'BetTracker Pro',
  webDir: 'dist',
  server: {
    url: 'https://4f9002ca-4f68-4415-bfce-cf5369933832.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  android: {
    appendUrlToExternalHandlers: true,
  },
  plugins: {
    Browser: {
      // Use Chrome Custom Tabs on Android
    },
  },
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

// The Xamarin app is `com.haim.PrayPal`. This build uses its own id and name so both can be
// installed on the same phone side by side.
const config: CapacitorConfig = {
    appId: 'com.haim.praypal.next',
    appName: 'PrayPal Next',
    webDir: 'dist',
    android: {
        // Debug builds can be inspected from desktop Chrome (chrome://inspect).
        webContentsDebuggingEnabled: true,
    },
};

export default config;

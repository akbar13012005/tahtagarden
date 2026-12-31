import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAf3Ffc6Nynb9psQfi1whwdQDfkfHLy6tQ',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'tahtagarden-iot.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://tahtagarden-iot-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'tahtagarden-iot',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'tahtagarden-iot.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '306157073406',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:306157073406:web:54102440a977557d3186af',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-X7CD26C7CP',
};

export const app = getApps().some((a) => a.name === '[DEFAULT]')
  ? getApp()
  : initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);
export const DB_ROOT = 'tahtagarden';

/**
 * Secondary Firebase Auth instance used ONLY to register additional admin accounts
 * without signing out the currently logged-in primary admin.
 */
export function getSecondaryAuth() {
  const helperName = 'tahtagarden-admin-creator';
  const secondaryApp = getApps().some((a) => a.name === helperName)
    ? getApp(helperName)
    : initializeApp(firebaseConfig, helperName);
  return getAuth(secondaryApp);
}

export let analytics = null;
isAnalyticsSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    analytics = null;
  });

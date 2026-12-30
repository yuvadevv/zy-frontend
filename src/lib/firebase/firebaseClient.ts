import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, deleteToken, isSupported, Messaging, onMessage } from 'firebase/messaging';

/**
 * Enterprise Firebase Client Configuration for BLINTZY Campus
 * Uses official blintzy-noti project credentials
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBfTp2H6jiF7bKDer4GLeVdavv_vh4Es1o",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "blintzy-noti.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "blintzy-noti",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "blintzy-noti.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "129045960172",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:129045960172:web:3876eacd297b8f9f319cc9",
  measurementId: "G-0X6402PFQ8"
};

export const FIREBASE_VAPID_KEY = 
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || 
  "BDqYme8uDjAA0NlDQpd81uGfcVmjKEEToSO1cilEdPuQuIu2AbnasXbtfNtZqsxqpuaVYLRFp_KU93-vGE_6nCc";

let appInstance: FirebaseApp | null = null;
let messagingInstance: Messaging | null = null;

/**
 * Safely initialize or retrieve singleton Firebase App on client
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === 'undefined') return null;

  if (!appInstance) {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  }
  return appInstance;
}

/**
 * Safely get Firebase Messaging instance on supported client browsers
 */
export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === 'undefined') return null;

  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  if (!messagingInstance) {
    const app = getFirebaseApp();
    if (app) {
      messagingInstance = getMessaging(app);
    }
  }
  return messagingInstance;
}

/**
 * Request real FCM registration token using VAPID public key & Service Worker registration
 */
export async function requestFcmToken(registration: ServiceWorkerRegistration): Promise<string | null> {
  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    const token = await getToken(messaging, {
      serviceWorkerRegistration: registration,
      vapidKey: FIREBASE_VAPID_KEY
    });

    return token || null;
  } catch (err: any) {
    console.error('[Firebase] Error obtaining FCM device token:', err?.message || err);
    return null;
  }
}

/**
 * Throw away this browser's current push address so the next getToken() makes a brand new one.
 * Needed when Google has dropped the old address but the browser still hands it back from its cache.
 */
export async function resetFcmToken(): Promise<void> {
  try {
    const messaging = await getFirebaseMessaging();
    if (messaging) await deleteToken(messaging);
  } catch { /* best effort */ }
}

/**
 * Optional listener for real-time notifications arriving when app is in FOREGROUND
 */
export async function listenForegroundMessages(callback: (payload: any) => void): Promise<(() => void) | null> {
  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;

    const unsubscribe = onMessage(messaging, (payload: any) => {
      callback(payload);
    });
    return unsubscribe;
  } catch {
    return null;
  }
}

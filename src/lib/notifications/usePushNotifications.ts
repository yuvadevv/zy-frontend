'use client';

import { useState, useEffect, useCallback } from 'react';
import { workerClient } from '@/lib/api/workerClient';
import { SessionManager } from '@/utils/SessionManager';
import { requestFcmToken, listenForegroundMessages } from '@/lib/firebase/firebaseClient';
import toast from 'react-hot-toast';

export type NotificationPermissionStatus = 'default' | 'granted' | 'denied' | 'unsupported';

let hasAttemptedSelfHeal = false;

function isLegacyOrInvalidToken(token: string | null): boolean {
  if (!token || token.trim().length < 20) return true;
  return (
    token.startsWith('wp_token_') ||
    token.startsWith('mock_token_') ||
    token.startsWith('fcm_web_')
  );
}

interface UsePushNotificationsReturn {
  isSupported: boolean;
  permission: NotificationPermissionStatus;
  isSubscribed: boolean;
  loading: boolean;
  error: string | null;
  requestPermissionAndSubscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
}

export function usePushNotifications(): UsePushNotificationsReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionStatus>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check support and existing permission on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const supported = 'Notification' in window && 'serviceWorker' in navigator;
    setIsSupported(supported);

    if (supported) {
      setPermission(Notification.permission as NotificationPermissionStatus);
      const cached = localStorage.getItem('bl_push_subscribed');
      const optedOut = localStorage.getItem('bl_push_opted_out') === 'true';
      if (cached === 'true' && Notification.permission === 'granted' && !optedOut) {
        setIsSubscribed(true);
      }

      // Self-heal / refresh FCM token silently when permission is already granted
      if (Notification.permission === 'granted' && !optedOut && !hasAttemptedSelfHeal) {
        (async () => {
          try {
            const sessionToken = await SessionManager.getValidToken();
            if (!sessionToken) return;

            const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
            await navigator.serviceWorker.ready;
            const freshToken = await requestFcmToken(registration);
            if (!freshToken) return;

            const storedToken = localStorage.getItem('bl_push_token');
            const needsSync =
              isLegacyOrInvalidToken(storedToken) ||
              storedToken !== freshToken ||
              localStorage.getItem('bl_push_subscribed') !== 'true';

            if (!needsSync) {
              hasAttemptedSelfHeal = true;
              return;
            }

            const platform = navigator.userAgent.includes('Mobile') ? 'web_mobile' : 'web_desktop';
            const deviceInfo = navigator.userAgent.slice(0, 120);
            const res = await workerClient.subscribePush({
              fcmToken: freshToken,
              platform,
              deviceInfo
            });

            if (res?.success) {
              hasAttemptedSelfHeal = true;
              localStorage.setItem('bl_push_subscribed', 'true');
              localStorage.setItem('bl_push_token', freshToken);
              setIsSubscribed(true);
            }
          } catch {
            // Silent recovery failure; user can still manually re-enable
          }
        })();
      }
    } else {
      setPermission('unsupported');
    }
  }, []);

  // Listen for foreground notifications when subscribed
  useEffect(() => {
    if (typeof window === 'undefined' || !isSubscribed) return;

    let unsub: (() => void) | null = null;
    listenForegroundMessages((payload) => {
      const title = payload?.notification?.title || payload?.data?.title || 'BLINTZY Update';
      const body = payload?.notification?.body || payload?.data?.body || payload?.data?.message || 'New campus update received';
      const targetUrl = payload?.data?.url || payload?.data?.click_action || '/app';
      
      toast(`${title}: ${body}`, {
        icon: '🔔',
        duration: 5000,
        position: 'top-center'
      });

      window.dispatchEvent(new CustomEvent('blintzy:notification', { 
        detail: { title, body, targetUrl, payload } 
      }));
    }).then((cleanup) => {
      unsub = cleanup;
    });

    return () => {
      if (unsub) unsub();
    };
  }, [isSubscribed]);

  // Request Permission and Subscribe
  const requestPermissionAndSubscribe = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      setError('Push notifications are not supported on this browser or device.');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Request user permission
      const result = await Notification.requestPermission();
      setPermission(result as NotificationPermissionStatus);

      if (result !== 'granted') {
        setError('Notification permission was not granted by your browser.');
        setLoading(false);
        return false;
      }

      // 2. Ensure Service Worker is registered
      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      // 3. Obtain real FCM registration token via Firebase SDK
      const token = await requestFcmToken(registration);

      if (!token) {
        throw new Error('Unable to generate push notification token. Please verify your connection.');
      }

      // 4. Send token to authenticated backend
      const platform = navigator.userAgent.includes('Mobile') ? 'web_mobile' : 'web_desktop';
      const deviceInfo = navigator.userAgent.slice(0, 120);

      const res = await workerClient.subscribePush({
        fcmToken: token,
        platform,
        deviceInfo,
        preferences: {
          order_updates: true,
          food_announcements: true,
          promotions: true,
          campus_announcements: true
        }
      });

      if (res?.success) {
        localStorage.removeItem('bl_push_opted_out');
        localStorage.setItem('bl_push_subscribed', 'true');
        localStorage.setItem('bl_push_token', token);
        setIsSubscribed(true);
        return true;
      } else {
        throw new Error(res?.error?.message || 'Server rejected push registration');
      }
    } catch (err: any) {
      console.error('[Push Subscription Error]:', err);
      setError(err?.message || 'Failed to complete push notification setup.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Unsubscribe
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    try {
      const token = localStorage.getItem('bl_push_token');
      await workerClient.unsubscribePush(token || undefined);

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
      }

      localStorage.setItem('bl_push_opted_out', 'true');
      localStorage.removeItem('bl_push_subscribed');
      localStorage.removeItem('bl_push_token');
      setIsSubscribed(false);
      return true;
    } catch (err: any) {
      console.error('[Push Unsubscribe Error]:', err);
      setError(err?.message || 'Failed to unsubscribe.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    isSupported,
    permission,
    isSubscribed,
    loading,
    error,
    requestPermissionAndSubscribe,
    unsubscribe
  };
}

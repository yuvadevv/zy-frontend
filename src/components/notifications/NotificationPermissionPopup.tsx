'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, Loader2 } from 'lucide-react';
import { usePushNotifications } from '@/lib/notifications/usePushNotifications';

/** Fire this after an order is placed/completed to ask for notification permission right away. */
export const ASK_NOTIFICATIONS_EVENT = 'bl:ask-notifications';
export function askForNotifications() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ASK_NOTIFICATIONS_EVENT));
}

const SHOWN_KEY = 'bl_push_popup_shown_session';

/**
 * A centered popup (not a banner) asking the student to allow notifications.
 * - Shown every time the app is opened while notifications are not allowed (once per app open).
 * - Shown again right after an order is placed (askForNotifications()).
 * - If the browser has them blocked, it explains how to turn them on.
 */
export function NotificationPermissionPopup() {
  const { isSupported, permission, isSubscribed, loading, error, requestPermissionAndSubscribe } = usePushNotifications();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  const needsAsk = isSupported && !isSubscribed && permission !== 'granted';

  const tryOpen = useCallback((force: boolean) => {
    if (!needsAsk) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') return; // already allowed
    if (localStorage.getItem('bl_push_opted_out') === 'true') return;
    if (!force && sessionStorage.getItem(SHOWN_KEY)) return;
    sessionStorage.setItem(SHOWN_KEY, '1');
    setDone(false);
    setOpen(true);
  }, [needsAsk]);

  // On every app open
  useEffect(() => {
    if (!needsAsk) return;
    const t = setTimeout(() => tryOpen(false), 1800);
    return () => clearTimeout(t);
  }, [needsAsk, tryOpen]);

  // After an order is placed
  useEffect(() => {
    const onAsk = () => setTimeout(() => tryOpen(true), 400);
    window.addEventListener(ASK_NOTIFICATIONS_EVENT, onAsk);
    return () => window.removeEventListener(ASK_NOTIFICATIONS_EVENT, onAsk);
  }, [tryOpen]);

  if (!open) return null;

  const blocked = permission === 'denied';

  const allow = async () => {
    // Answer as soon as the phone says yes. Getting the push token and telling the server takes a few seconds,
    // so it runs in the background (it retries once) instead of keeping the student waiting.
    try {
      const result = typeof Notification !== 'undefined' ? await Notification.requestPermission() : 'denied';
      if (result !== 'granted') { await requestPermissionAndSubscribe(); return; }
    } catch { await requestPermissionAndSubscribe(); return; }
    setDone(true);
    setTimeout(() => setOpen(false), 1200);
    void requestPermissionAndSubscribe().then((ok) => { if (!ok) setTimeout(() => { void requestPermissionAndSubscribe(); }, 4000); });
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-5 backdrop-blur-[2px] select-none" role="dialog" aria-modal="true" aria-label="Allow notifications">
      <div className="w-full max-w-[340px] rounded-[26px] bg-white p-6 text-center shadow-2xl">
        {done ? (
          <>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            </div>
            <h3 className="text-base font-black text-[#151515]">Notifications on!</h3>
            <p className="mt-1 text-xs font-medium text-gray-500">We will tell you the moment your order is ready.</p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#FF6B00] text-white shadow-md">
              <Bell className="h-7 w-7" />
            </div>
            <h3 className="text-base font-black text-[#151515]">Allow notifications</h3>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-gray-500">
              {blocked
                ? 'Notifications are blocked for this app. Open your browser or phone settings for BLINTZY, set Notifications to Allow, then come back.'
                : 'Get an alert when your food is ready, your print is done, and for important campus updates.'}
            </p>
            {error && !blocked && <p className="mt-2 text-[11px] font-bold text-rose-600">{error}</p>}
            {blocked ? (
              <button onClick={() => setOpen(false)} className="mt-4 w-full rounded-2xl bg-[#151515] py-3 text-sm font-black text-white active:scale-95">
                OK
              </button>
            ) : (
              <>
                <button onClick={allow} disabled={loading} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B00] py-3 text-sm font-black text-white shadow-sm active:scale-95 disabled:opacity-60">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Allowing...</> : 'Allow notifications'}
                </button>
                <button onClick={() => setOpen(false)} className="mt-2 w-full py-2 text-xs font-bold text-gray-400">
                  Not now
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { workerClient } from '@/lib/api/workerClient';
import { useFoodCart } from '../store/useFoodCart';

/**
 * Keeps the cart honest while the student has the app open: every `intervalMs` and whenever the tab
 * becomes visible again it re-reads live stock, removes sold-out dishes and lowers quantities.
 * Returns a human message when something changed so the page can show it.
 */
export function useFoodLiveSync(intervalMs = 20000) {
  const syncAvailability = useFoodCart((s) => s.syncAvailability);
  const [notice, setNotice] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      if (useFoodCart.getState().items.length === 0) return;
      const res: any = await workerClient.getFoodProducts({ scope: 'all' });
      const list = res?.data?.products;
      if (!res?.success || !Array.isArray(list)) return;
      const { removed, reduced } = syncAvailability(list);
      const parts: string[] = [];
      if (removed.length) parts.push(`${removed.join(', ')} just sold out and was removed from your cart.`);
      if (reduced.length) parts.push(`Quantity lowered: ${reduced.join(', ')}.`);
      if (parts.length) setNotice(parts.join(' '));
    } catch {
      /* offline: keep what we have, the server re-checks at checkout */
    } finally {
      running.current = false;
    }
  }, [syncAvailability]);

  useEffect(() => {
    run();
    const t = setInterval(() => { if (document.visibilityState === 'visible') run(); }, intervalMs);
    const onVisible = () => { if (document.visibilityState === 'visible') run(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [run, intervalMs]);

  return { notice, dismiss: () => setNotice(null), refresh: run };
}

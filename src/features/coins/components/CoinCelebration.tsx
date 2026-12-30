'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, X } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

/**
 * Pops a "You got +N coins!" celebration the first time the student opens the app after a referral coin
 * credit (a friend joined with your code, or you joined with a friend's code). It remembers the newest
 * ledger entry it has shown, so each credit is celebrated exactly once.
 */
type Entry = { id: string; delta: number; reason: string; note?: string | null; created_at: number };

const WELCOME_WINDOW_MS = 15 * 60 * 1000;

export function CoinCelebration({ studentId }: { studentId?: string | null }) {
  const [win, setWin] = useState<{ coins: number; reason: 'reward' | 'bonus' } | null>(null);
  const key = studentId ? `bl_coin_seen_${studentId}` : null;

  const check = useCallback(async () => {
    if (!key || typeof window === 'undefined') return;
    try {
      const res: any = await workerClient.getCoins();
      const history: Entry[] = (res?.data?.history ?? res?.history ?? []) as Entry[];
      const referral = history.filter((h) => h.delta > 0 && (h.reason === 'referral_reward' || h.reason === 'referral_bonus'));
      if (!referral.length) return;
      const seenRaw = localStorage.getItem(key);
      const seenAt = seenRaw ? Number(seenRaw) : null;
      // First time on this device: only celebrate very recent credits (a brand-new signup), never old history
      const threshold = seenAt ?? Date.now() - WELCOME_WINDOW_MS;
      const fresh = referral.filter((h) => Number(h.created_at) > threshold);
      const newest = Math.max(...referral.map((h) => Number(h.created_at)));
      localStorage.setItem(key, String(Math.max(newest, seenAt ?? 0)));
      if (!fresh.length) return;
      const coins = fresh.reduce((n, h) => n + h.delta, 0);
      setWin({ coins, reason: fresh.some((h) => h.reason === 'referral_reward') ? 'reward' : 'bonus' });
    } catch { /* silent: this is a nice-to-have */ }
  }, [key]);

  useEffect(() => {
    check();
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    const t = setInterval(() => { if (document.visibilityState === 'visible') check(); }, 45000);
    return () => { document.removeEventListener('visibilitychange', onVisible); clearInterval(t); };
  }, [check]);

  useEffect(() => {
    if (!win) return;
    const t = setTimeout(() => setWin(null), 6500);
    return () => clearTimeout(t);
  }, [win]);

  const confetti = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    id: i,
    x: (Math.random() - 0.5) * 340,
    y: -(120 + Math.random() * 220),
    r: Math.random() * 540 - 270,
    d: 0.05 + Math.random() * 0.25,
    c: ['#FF6B00', '#FFB020', '#FFD27A', '#22C55E', '#38BDF8', '#F43F5E'][i % 6],
    s: 6 + Math.random() * 7,
  })), [win]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {win && (
        <motion.div
          key="coin-win"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] flex items-center justify-center bg-black/55 px-6 backdrop-blur-[2px]"
          onClick={() => setWin(null)}
          role="dialog" aria-label="You earned coins"
        >
          <motion.div
            initial={{ scale: 0.6, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="relative w-full max-w-xs overflow-visible rounded-[32px] bg-white p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => setWin(null)} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-gray-100 p-1.5 text-gray-500"><X className="h-4 w-4" /></button>

            <div className="pointer-events-none absolute left-1/2 top-24">
              {confetti.map((p) => (
                <motion.span key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
                  animate={{ x: p.x, y: [0, p.y, p.y + 260], opacity: [1, 1, 0], rotate: p.r }}
                  transition={{ duration: 2.2, delay: p.d, ease: 'easeOut' }}
                  style={{ background: p.c, width: p.s, height: p.s * 0.55 }}
                  className="absolute block rounded-[2px]"
                />
              ))}
            </div>

            <motion.div
              initial={{ rotateY: 0 }} animate={{ rotateY: 720 }} transition={{ duration: 1.1, ease: 'easeOut' }}
              className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-[#FF6B00] shadow-[0_10px_30px_rgba(255,107,0,0.45)] ring-8 ring-amber-100"
            >
              <Coins className="h-12 w-12 text-white" />
            </motion.div>

            <p className="mt-5 text-[11px] font-black uppercase tracking-[0.16em] text-[#FF6B00]">
              {win.reason === 'reward' ? 'Your friend joined!' : 'Welcome bonus'}
            </p>
            <motion.p
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 1.25, 1], opacity: 1 }} transition={{ delay: 0.35, duration: 0.6 }}
              className="mt-1 text-5xl font-black tracking-tight text-gray-900"
            >
              +{win.coins} <span className="text-3xl text-[#FF6B00]">coins</span>
            </motion.p>
            <p className="mt-2 text-sm font-semibold text-gray-500">Added to your wallet. Use them to pay less on food.</p>
            <button onClick={() => setWin(null)} className="mt-5 w-full rounded-2xl bg-[#FF6B00] py-3 text-sm font-black text-white shadow-lg shadow-orange-300/50 active:scale-[0.98]">Awesome!</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

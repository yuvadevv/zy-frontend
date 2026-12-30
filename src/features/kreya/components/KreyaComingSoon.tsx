'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, Lock, Sparkles, Store, UtensilsCrossed, Ticket } from 'lucide-react';

function useCountdown(target: number, skew = 0) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now() + skew);
    const t = setInterval(() => setNow(Date.now() + skew), 1000);
    return () => clearInterval(t);
  }, [skew]);
  const diff = Math.max(0, target - (now ?? target));
  return {
    ready: now !== null,
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

export function KreyaComingSoon({ onUnlock, openAt = 0, message = '', skew = 0, mode, hideBack = false }: { onUnlock?: () => void; openAt?: number; message?: string; skew?: number; mode?: string; hideBack?: boolean }) {
  const hasDate = mode !== 'locked' && openAt > Date.now() + skew;
  const KREYA_UNLOCK_AT = openAt;
  const when = hasDate ? new Date(openAt) : null;
  const KREYA_UNLOCK_LABEL = when ? when.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }) : '';
  const KREYA_UNLOCK_TIME = when ? when.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
  const c = useCountdown(KREYA_UNLOCK_AT, skew);
  useEffect(() => {
    if (hasDate && c.ready && c.days === 0 && c.hours === 0 && c.minutes === 0 && c.seconds === 0) onUnlock?.();
  }, [c, onUnlock]);

  const units = [
    { label: 'Days', value: c.days },
    { label: 'Hours', value: c.hours },
    { label: 'Mins', value: c.minutes },
    { label: 'Secs', value: c.seconds },
  ];

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      {!hideBack && (
      <Link href="/app/home" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-[#FF6B00] transition-colors">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
      )}

      <section className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#141418] via-[#1b1b24] to-[#141418] p-7 sm:p-10 text-center text-white shadow-lg">
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-14 h-52 w-52 rounded-full bg-gradient-to-br from-[#FF6B00]/40 via-[#EC4899]/25 to-[#8B5CF6]/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-56 rounded-full bg-gradient-to-r from-[#06B6D4]/20 via-[#F59E0B]/20 to-[#FF6B00]/25 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FF6B00]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Campus Fest</span>
          </div>

          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight">
            KREYA<span className="text-[#FF6B00]">&apos;27</span>
          </h1>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-semibold">
            <Lock className="h-4 w-4 text-[#FF6B00]" aria-hidden="true" />
            <span>Coming soon</span>
          </div>

          <p className="mt-4 max-w-sm text-sm sm:text-base text-zinc-300 leading-relaxed">
            {message || (hasDate ? 'The fest is almost here. Stalls, menus and pre-orders unlock on' : 'Ordering is closed right now. It opens as soon as the organisers switch it on.')}{hasDate && !message ? <>{' '}<strong className="text-white">{KREYA_UNLOCK_LABEL}</strong>.</> : null}
          </p>

          {hasDate && <div className="mt-7 grid w-full max-w-sm grid-cols-4 gap-2.5" role="timer" aria-label={`Time left until KREYA'27 unlocks on ${KREYA_UNLOCK_LABEL}`}>
            {units.map((u) => (
              <div key={u.label} className="rounded-2xl border border-white/10 bg-white/5 py-3.5 backdrop-blur-sm">
                <div className="text-2xl sm:text-3xl font-extrabold tabular-nums">
                  {c.ready ? String(u.value).padStart(2, '0') : '--'}
                </div>
                <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">{u.label}</div>
              </div>
            ))}
          </div>}

          {hasDate && <div className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-zinc-300">
            <CalendarDays className="h-4 w-4 text-[#FF6B00]" aria-hidden="true" />
            <span>Opens {KREYA_UNLOCK_LABEL} · {KREYA_UNLOCK_TIME}</span>
          </div>}
        </div>
      </section>

      <section className="mt-5 grid grid-cols-3 gap-2.5">
        {[
          { icon: Store, title: 'Fest stalls', body: 'Browse every stall' },
          { icon: UtensilsCrossed, title: 'Menus', body: 'See what is on offer' },
          { icon: Ticket, title: 'Order ahead', body: 'Skip the queue' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-zinc-200 bg-white p-3 text-center shadow-sm">
            <Icon className="mx-auto h-5 w-5 text-[#FF6B00]" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-bold text-zinc-900">{title}</p>
            <p className="mt-0.5 text-[10px] leading-tight text-zinc-500">{body}</p>
          </div>
        ))}
      </section>

      <p className="mt-5 text-center text-xs text-zinc-500">
        We&apos;ll notify you when KREYA&apos;27 opens. Keep notifications on.
      </p>
    </main>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarDays } from 'lucide-react';

const TICKER = ['KREYA 2K27', 'FOOD STALLS', 'SKIP THE QUEUE', 'PAY ONLINE', 'SHOW YOUR CODE', 'EAT & ENJOY'];
const LINES = ['Skip the queue', 'Order from your seat', 'Pay online, get a pickup code', 'Stalls from all over campus'];

type Props = {
  tagline?: string;
  festDays?: { date: string }[];
  totals?: { openStalls: number; orders: number; foodies: number } | null;
  orderHref?: string;
  hideCounts?: boolean;
  stallsHref?: string;
};

/** Big KREYA 2K27 banner at the top of the KREYA home page. BLINTZY colours only: black, orange, white. */
export function KreyaHomeBanner({ tagline, festDays = [], totals, hideCounts, orderHref = '/app/kreya/zone/all', stallsHref = '/app/kreya/zone/all?view=stalls' }: Props) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const r = setInterval(() => setI((v) => (v + 1) % LINES.length), 2800);
    return () => clearInterval(r);
  }, []);

  const days = festDays.map((d) => new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })).join(' · ');

  return (
    <header className="relative overflow-hidden rounded-3xl bg-[#151515] text-white shadow-[0_10px_28px_rgba(0,0,0,0.18)]">
      {/* moving ticker */}
      <div aria-hidden className="overflow-hidden bg-[#FF6B00] py-1">
        <motion.div className="flex w-max whitespace-nowrap" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}>
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {TICKER.map((w) => (
                <span key={w + k} className="flex items-center font-poppins text-[11px] font-black uppercase tracking-[0.16em] text-white">
                  <span className="px-3">{w}</span><span className="text-[#151515]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </div>

      <div className="relative px-3.5 pb-3 pt-2">
        <span aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#FF6B00]/20" />
        <span aria-hidden className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#FF6B00]/10" />

        <div className="relative flex items-center justify-between">
          <p className="font-poppins text-[11px] font-bold uppercase tracking-[0.18em] text-[#FF8A2B]">RCE presents</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 font-poppins text-[10px] font-extrabold uppercase tracking-wider text-white">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" /></span>
            Live now
          </span>
        </div>

        <h1 className="relative mt-0.5 flex items-baseline gap-1.5 font-poppins font-black leading-none tracking-tight">
          <span className="text-[24px]">KREYA</span>
          <span className="text-[24px] text-[#FF6B00]">2K27</span>
        </h1>
        <p className="relative mt-0.5 font-poppins text-[11px] font-medium text-white/70">{(tagline || 'RCE annual cultural fest').replace(/techno[\s-]*/i, '')}</p>

        <div className="relative mt-1 hidden h-5 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={i} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.3 }}
              className="absolute inset-0 font-poppins text-[13px] font-extrabold text-[#FF8A2B]">{LINES[i]}</motion.p>
          </AnimatePresence>
        </div>

        {days && (
          <p className="relative mt-1 inline-flex items-center gap-1.5 font-poppins text-[10.5px] font-semibold text-white/80">
            <CalendarDays className="h-3.5 w-3.5 text-[#FF6B00]" />{days}
          </p>
        )}

        <div className="relative mt-2 flex gap-2">
          <Link href={orderHref} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF6B00] py-2 font-poppins text-[12.5px] font-black text-white active:scale-[0.98]">
            Order now <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href={stallsHref} className="flex items-center justify-center rounded-xl border border-white/25 px-3.5 py-2 font-poppins text-[12.5px] font-bold text-white active:scale-[0.98]">
            View stalls
          </Link>
        </div>

        {totals && hideCounts === false && (
          <div className="relative mt-2.5 flex flex-wrap gap-1.5">
            {[[totals.openStalls, 'stalls open'], [totals.orders, 'orders'], [totals.foodies, 'foodies']].slice(0, hideCounts ? 1 : 3).map(([v, l]) => (
              <span key={String(l)} className="rounded-full bg-white/10 px-2.5 py-0.5 font-poppins text-[10.5px] font-semibold"><b className="text-[#FF8A2B]">{v}</b> {l}</span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

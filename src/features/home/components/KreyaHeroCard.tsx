'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Utensils } from 'lucide-react';
import { useKreyaAccess } from '@/features/kreya/hooks';

const TICKER = ['KREYA 2K27', 'FOOD STALLS', 'SKIP THE QUEUE', 'PAY ONLINE', 'SHOW YOUR CODE'];
const LINES = ['Skip the queue', 'Order from your seat', 'Pay online, get a pickup code', 'Stalls from all over campus'];

/** Large horizontal KREYA 2K27 poster card for Home. BLINTZY colours only: black, orange, white. */
export const KreyaHeroCard: React.FC = () => {
  const acc = useKreyaAccess();
  const [i, setI] = useState(0);
  useEffect(() => {
    const r = setInterval(() => setI((v) => (v + 1) % LINES.length), 2800);
    return () => clearInterval(r);
  }, []);

  const live = !acc.locked;

  return (
    <Link
      href="/app/kreya"
      aria-label="KREYA 2K27 food stalls"
      className="group relative block w-full overflow-hidden rounded-[26px] bg-[#151515] shadow-[0_12px_30px_rgba(21,21,21,0.28)] transition-transform duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2"
    >
      {/* orange ticker */}
      <div aria-hidden className="relative z-10 overflow-hidden bg-[#FF6B00] py-1.5">
        <motion.div className="flex w-max whitespace-nowrap" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}>
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {TICKER.map((w) => (
                <span key={w + k} className="flex items-center text-[10.5px] font-black uppercase tracking-[0.16em] text-white">
                  <span className="px-3">{w}</span><span className="text-[#151515]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </div>

      {/* poster background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'radial-gradient(#FF6B00 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
      <div aria-hidden className="pointer-events-none absolute -right-14 top-4 h-52 w-52 rounded-full bg-[#FF6B00]/30 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-16 h-44 w-44 rounded-full border-[18px] border-[#FF6B00]/20" />

      {/* food symbol */}
      <div aria-hidden className="pointer-events-none absolute right-5 top-1/2 mt-3 flex h-[68px] w-[68px] -translate-y-1/2 items-center justify-center rounded-[22px] bg-[#FF6B00] shadow-lg shadow-orange-900/40">
        <Utensils className="h-8 w-8 text-white" strokeWidth={2.2} />
      </div>

      <div className="relative z-10 px-4 pb-3.5 pt-3">
        <div className="flex items-center gap-2">
          <span className="font-poppins text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF8A2B]">RCE presents</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white">
            {live && (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
            )}
            {live ? 'Live now' : 'Coming soon'}
          </span>
        </div>

        <h3 className="mt-1.5 flex items-baseline gap-2 font-poppins font-black leading-none tracking-tight">
          <span className="text-[34px] text-white">KREYA</span>
          <span className="text-[34px] text-[#FF6B00]">2K27</span>
        </h3>

        <div className="relative mt-2 h-5 max-w-[200px] overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={i} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.3 }}
              className="absolute inset-0 text-[13px] font-bold text-white/90">{LINES[i]}</motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-3 flex items-center">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] px-3.5 py-2 text-[12.5px] font-black text-white shadow-lg shadow-orange-900/40 transition-colors group-hover:bg-[#e86000]">
            {live ? 'Order now' : 'See countdown'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
};

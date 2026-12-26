'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useKreyaAccess } from '@/features/kreya/hooks';

export const KreyaBanner: React.FC = () => {
  const acc = useKreyaAccess();
  const opens = acc.openAt > Date.now() + acc.skew && acc.mode !== 'locked'
    ? new Date(acc.openAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }) : '';
  return (
    <Link
      href="/app/kreya"
      aria-label="Explore KREYA'27 — Discover stalls, explore and order at KREYA'27"
      className="group relative block w-full overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-r from-[#141418] via-[#1b1b24] to-[#141418] p-3.5 shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2"
    >
      {/* Subtle KREYA'27 multicolour + BLINTZY orange ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-[#FF6B00]/30 via-[#EC4899]/20 to-[#8B5CF6]/25 blur-2xl transition-transform duration-300 group-hover:scale-110"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/3 h-36 w-56 rounded-full bg-gradient-to-r from-[#06B6D4]/15 via-[#F59E0B]/15 to-[#FF6B00]/20 blur-2xl"
      />

      <div className="relative z-10 flex flex-row items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#FF6B00]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>Campus Fest</span>
          </div>

          <h2 className="font-poppins text-lg font-bold leading-none tracking-tight text-white">
            KREYA<span className="text-[#FF6B00]">&apos;27</span>
          </h2>

          <p className="font-poppins text-[11px] leading-snug text-zinc-300 max-w-xl line-clamp-2">
            {acc.locked ? (opens ? `Coming soon · opens ${opens}.` : 'Coming soon · ordering opens shortly.') : 'Food stalls are open · order from your seat, skip the queue.'}
          </p>
        </div>

        <div className="shrink-0">
          <span className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B00] px-3.5 py-2 font-poppins text-xs whitespace-nowrap font-semibold text-white shadow-sm transition-colors duration-200 group-hover:bg-[#e86000]">
            <span>{acc.locked ? 'See countdown' : 'Order now'}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
};

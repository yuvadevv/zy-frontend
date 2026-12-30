'use client';

import React from 'react';
import Link from 'next/link';
import { Gift, ChevronRight } from 'lucide-react';
import { REFERRAL_PRIZE_SHORT } from '../config/festPromo';

/** One clean strip at the top of Home: invite friends, and what the top 3 referrers win. */
export const PerksStrip: React.FC = () => (
  <Link
    href="/app/refer"
    className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF9F43] px-3.5 py-3 text-white shadow-[0_6px_18px_rgba(255,107,0,0.25)] transition-transform active:scale-[0.99]"
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20"><Gift className="h-5 w-5" /></span>
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block text-[14px] font-black">Refer friends &amp; earn coins</span>
      <span className="mt-0.5 block text-[11.5px] font-semibold text-white/95">{REFERRAL_PRIZE_SHORT}</span>
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-white/90" />
  </Link>
);

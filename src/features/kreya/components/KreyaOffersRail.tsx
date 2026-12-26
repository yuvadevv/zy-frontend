'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, Ticket } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

type Offer = { code: string; label: string; description?: string | null; vendorId?: string | null; vendorName?: string | null; minOrder?: number; scope?: string };

/** Coupon "tickets" students can copy. Shows fest-wide coupons and coupons of fest stalls. */
export function KreyaOffersRail({ stallIds }: { stallIds: string[] }) {
  const [copied, setCopied] = useState('');
  const { data } = useQuery({ queryKey: ['kreya-offers'], queryFn: () => workerClient.getFoodCoupons([]), staleTime: 60_000 });
  const all: Offer[] = ((data as any)?.data?.coupons || (data as any)?.coupons || []) as Offer[];
  const offers = all.filter((o) => o.scope === 'kreya27' || (o.vendorId && stallIds.includes(o.vendorId))).slice(0, 8);
  if (!offers.length) return null;
  const copy = async (code: string) => {
    try { await navigator.clipboard?.writeText(code); } catch { /* clipboard blocked: the code is still visible */ }
    setCopied(code); setTimeout(() => setCopied(''), 1800);
  };
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-1.5 font-poppins text-lg font-black text-[#151515]"><Ticket className="h-5 w-5 text-[#FF6B00]" />Deals for you</h2>
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {offers.map((o) => (
          <button key={o.code} onClick={() => copy(o.code)} className="relative w-[220px] shrink-0 overflow-hidden rounded-2xl bg-[#151515] p-3.5 text-left text-white active:scale-[0.98]">
            <span className="absolute -right-5 -top-5 h-16 w-16 rounded-full bg-[#FF6B00]/30" />
            <p className="relative font-poppins text-xl font-black leading-none text-[#FF8A2B]">{o.label}</p>
            <p className="relative mt-1 truncate font-poppins text-[11px] font-semibold text-white/70">{o.vendorName ? `At ${o.vendorName}` : 'On any fest stall'}{o.minOrder ? ` · above ₹${o.minOrder}` : ''}</p>
            <div className="relative mt-3 flex items-center justify-between rounded-lg border border-dashed border-white/30 px-2.5 py-1.5">
              <span className="font-mono text-sm font-bold tracking-widest">{o.code}</span>
              <span className="inline-flex items-center gap-1 font-poppins text-[10px] font-bold text-[#FF8A2B]">{copied === o.code ? <><Check className="h-3 w-3" />COPIED</> : <><Copy className="h-3 w-3" />TAP TO COPY</>}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

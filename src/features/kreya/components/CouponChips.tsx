'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Tag } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

type Offer = { code: string; label: string; vendorId?: string | null; vendorName?: string | null; minOrder?: number; scope?: string };

/** Small one-line coupon chips: "SHERUBHAI20 · ₹20 off at Sheru Bhai's". Tap to copy. */
export function CouponChips({ stallIds, load, base = '/app/kreya' }: { stallIds: string[]; load?: (ids: string[]) => Promise<any>; base?: string }) {
  const router = useRouter();
  const [offers, setOffers] = useState<Offer[]>([]);
  const key = stallIds.join(',');
  useEffect(() => {
    let live = true;
    (load ? load([]) : workerClient.getFoodCoupons([]))
      .then((r: any) => {
        const all: Offer[] = r?.data?.coupons || r?.coupons || [];
        if (live) {
          const ok = all.filter((o) => o.scope === 'kreya27' || (o.vendorId && stallIds.includes(o.vendorId)));
          // stall coupons first (oldest on the left, newest to the right), fest-wide coupons after them
          const stallOnes = ok.filter((o) => o.vendorId).reverse();
          setOffers([...stallOnes, ...ok.filter((o) => !o.vendorId)].slice(0, 8));
        }
      }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, load]);
  if (!offers.length) return null;
  // "Use now": remember the code (checkout applies it by itself) and go to the stall that gives the offer
  const useNow = (o: Offer) => {
    try { sessionStorage.setItem('bl_pending_coupon', o.code); } catch { /* ignore */ }
    router.push(o.vendorId ? `${base}/${o.vendorId}` : `${base}#stalls`);
  };
  return (
    <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
      {offers.map((o) => (
        <button key={o.code} type="button" onClick={() => useNow(o)} className={`relative flex shrink-0 items-stretch overflow-hidden rounded-2xl bg-gradient-to-br from-[#151515] to-[#2a1a0e] text-left text-white shadow-[0_6px_16px_rgba(255,107,0,0.22)] ring-1 ring-[#FF6B00]/40 active:scale-[0.98] ${offers.length > 1 ? 'w-[300px]' : 'w-full'}`}>
          <span aria-hidden className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[#FF6B00]/25" />
          <span className="relative flex w-[92px] shrink-0 flex-col items-center justify-center border-r border-dashed border-white/25 bg-[#FF6B00] px-2 py-3">
            <Tag className="h-4 w-4 text-white/90" />
            <span className="mt-0.5 font-poppins text-[22px] font-black leading-none">{String(o.label).replace(/\s*off.*/i, '')}</span>
            <span className="font-poppins text-[10px] font-extrabold uppercase tracking-wider">OFF</span>
          </span>
          <span className="relative min-w-0 flex-1 px-3 py-2.5">
            <span className="block truncate font-poppins text-[12px] font-extrabold">{o.vendorName ? `At ${o.vendorName}` : 'On any fest stall'}</span>
            <span className="mt-1 inline-block rounded-md border border-dashed border-white/40 px-2 py-0.5 font-mono text-[12px] font-bold tracking-widest text-[#FF8A2B]">{o.code}</span>
            <span className="mt-1.5 flex items-center justify-between">
              <span className="font-poppins text-[10px] font-semibold text-white/60">{o.minOrder && o.minOrder > 1 ? `Min ₹${o.minOrder}` : 'Tap to use'}</span>
              <span className="flex items-center gap-0.5 rounded-full bg-white px-2.5 py-1 font-poppins text-[10.5px] font-black text-[#FF6B00]">Use now<ArrowRight className="h-3 w-3" /></span>
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

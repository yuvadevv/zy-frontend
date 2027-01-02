'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Tag } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

type Offer = { code: string; label: string; vendorId?: string | null; minOrder?: number };

/** "Use code X and get ₹Y off" strip for a stall that has its own public coupon. Tap to copy the code. */
export function StallOfferStrip({ stallId, stallName, load }: { stallId: string; stallName?: string; load?: (ids: string[]) => Promise<any> }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!stallId) return;
    let live = true;
    (load ? load([stallId]) : workerClient.getFoodCoupons([stallId]))
      .then((r: any) => { const l: Offer[] = r?.data?.coupons || r?.coupons || []; if (live) setOffers(l.filter((o) => o.vendorId === stallId)); })
      .catch(() => {});
    return () => { live = false; };
  }, [stallId, load]);
  if (!offers.length) return null;
  const copy = async (code: string) => { try { await navigator.clipboard.writeText(code); setCopied(code); setTimeout(() => setCopied(''), 1800); } catch { /* ignore */ } };
  return (
    <div className="space-y-2">
      {offers.map((o) => (
        <button key={o.code} type="button" onClick={() => copy(o.code)} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[#FF6B00] bg-orange-50 px-3.5 py-3 text-left active:scale-[0.99]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00] text-white"><Tag className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block font-poppins text-sm font-black text-[#151515]">{o.label} at {stallName || 'this stall'}</span>
            <span className="block font-poppins text-[11px] font-semibold text-zinc-600">Use code <b className="text-[#FF6B00]">{o.code}</b> at checkout{o.minOrder && o.minOrder > 1 ? ` · min ₹${o.minOrder}` : ''}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-poppins text-[11px] font-black text-[#FF6B00]">{copied === o.code ? <><Check className="h-3.5 w-3.5" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy</>}</span>
        </button>
      ))}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, Tag, X } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

export type AppliedCoupon = { code: string; label: string; discount: number } | null;
type Offer = { code: string; label: string; vendorName: string | null; minOrder: number; description?: string | null };

/** Coupon code box for the food checkout: type a code or tap an offer. The server re-checks it when the order is placed. */
export function FoodCouponBox({ items, vendorIds, applied, onChange, validate }: {
  validate?: (code: string, items: Array<{ productId: string; quantity: number }>) => Promise<any>;
  items: Array<{ productId: string; quantity: number }>;
  vendorIds: string[];
  applied: AppliedCoupon;
  onChange: (c: AppliedCoupon) => void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [offers, setOffers] = useState<Offer[]>([]);
  const vkey = vendorIds.join(',');
  const check = validate || ((c: string, it: Array<{ productId: string; quantity: number }>) => workerClient.validateFoodCoupon(c, it));

  useEffect(() => {
    let live = true;
    workerClient.getFoodCoupons(vendorIds).then((r: any) => { if (live) setOffers(r?.data?.coupons || r?.coupons || []); }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vkey]);

  const apply = useCallback(async (raw: string) => {
    const c = raw.trim();
    if (!c || busy) return;
    setBusy(true); setErr('');
    try {
      const res: any = await check(c, items);
      const d = res?.data || res;
      onChange({ code: d.code, label: d.label, discount: d.discount });
      setCode('');
    } catch (e: any) { setErr(e?.message || 'This coupon cannot be used'); onChange(null); }
    finally { setBusy(false); }
  }, [busy, items, onChange]);

  // a coupon chosen with "Use now" on the home page is applied here by itself
  useEffect(() => {
    if (!items.length) return; // wait until the cart has loaded
    let c: string | null = null;
    try { c = sessionStorage.getItem('bl_pending_coupon'); if (c) sessionStorage.removeItem('bl_pending_coupon'); } catch { /* ignore */ }
    if (c) apply(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  // keep the discount right when the cart changes
  const ikey = items.map((i) => `${i.productId}:${i.quantity}`).join('|');
  useEffect(() => {
    if (!applied) return;
    let live = true;
    check(applied.code, items)
      .then((res: any) => { const d = res?.data || res; if (live && d.discount !== applied.discount) onChange({ code: d.code, label: d.label, discount: d.discount }); })
      .catch((e: any) => { if (live) { onChange(null); setErr(e?.message || 'Coupon removed: it no longer applies'); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ikey]);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 shadow-2xs">
      <div className="mb-2 flex items-center gap-2"><Tag className="h-4 w-4 text-[#FF6B00]" /><p className="text-xs font-black text-[#151515]">Have a coupon?</p></div>
      {applied ? (
        <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5">
          <Check className="h-4 w-4 shrink-0 text-[#FF6B00]" />
          <div className="min-w-0 flex-1 leading-tight"><p className="text-xs font-black text-[#151515]">{applied.code} applied</p><p className="text-[11px] font-semibold text-gray-600">You save ₹{applied.discount} ({applied.label})</p></div>
          <button onClick={() => { onChange(null); setErr(''); }} aria-label="Remove coupon" className="rounded-full p-1 text-gray-500 hover:bg-white"><X className="h-4 w-4" /></button>
        </div>
      ) : (
        <>
          <form onSubmit={(e) => { e.preventDefault(); apply(code); }} className="flex gap-2">
            <input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')); setErr(''); }} placeholder="Enter coupon code" maxLength={24} aria-label="Coupon code"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-bold uppercase tracking-wide text-[#151515] outline-none placeholder:font-medium placeholder:normal-case focus:border-[#FF6B00]" />
            <button type="submit" disabled={busy || !code.trim()} className="inline-flex min-w-[76px] items-center justify-center rounded-xl bg-[#FF6B00] px-4 text-sm font-black text-white disabled:opacity-40">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}</button>
          </form>
          {err && <p className="mt-1.5 text-[11px] font-semibold text-red-600">{err}</p>}
          {offers.length > 0 && (
            <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto">
              {offers.slice(0, 8).map((o) => (
                <button key={o.code} onClick={() => apply(o.code)} className="shrink-0 rounded-xl border border-dashed border-[#FF6B00] bg-orange-50 px-3 py-1.5 text-left">
                  <span className="block text-xs font-black text-[#FF6B00]">{o.code}</span>
                  <span className="block text-[10px] font-semibold text-gray-600">{o.label}{o.vendorName ? ` · ${o.vendorName}` : ''}{o.minOrder ? ` · min ₹${o.minOrder}` : ''}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

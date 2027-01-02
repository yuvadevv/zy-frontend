import React, { useEffect, useState } from 'react';
import { rupees } from '../services/kreyaApi';
import { workerClient } from '@/lib/api/workerClient';

type StallCoupon = { code: string; type: string; value: number; maxDiscount?: number | null; minOrder?: number };
let couponCache: Promise<Record<string, StallCoupon>> | null = null;
/** One public call shared by every dish: the coupon each stall gives (if any). */
function loadStallCoupons(): Promise<Record<string, StallCoupon>> {
  if (!couponCache) {
    couponCache = workerClient.getFoodCoupons([]).then((r: any) => {
      const list: any[] = r?.data?.coupons || r?.coupons || [];
      const map: Record<string, StallCoupon> = {};
      for (const c of list) if (c.vendorId && !map[c.vendorId]) map[c.vendorId] = c;
      return map;
    }).catch(() => { couponCache = null; return {}; });
  }
  return couponCache;
}
function useStallCoupon(vendorId?: string): StallCoupon | null {
  const [c, setC] = useState<StallCoupon | null>(null);
  useEffect(() => { let live = true; if (vendorId) loadStallCoupons().then((m) => { if (live) setC(m[vendorId] || null); }); return () => { live = false; }; }, [vendorId]);
  return c;
}

type PriceFields = { price: number; eventDayPrice?: number; preorderPrice?: number | null; pricePhase?: 'preorder' | 'event'; eventDayAt?: number | null };

/** The price a student pays now. During the pre-order phase it also shows the higher event day price crossed out. */
export function DishPrice({ product, className = '', plain = false }: { product: PriceFields; className?: string; plain?: boolean }) {
  const pre = product.pricePhase === 'preorder' && (product.eventDayPrice ?? 0) > product.price;
  if (!pre || plain) return <p className={className}>{rupees(product.price)}</p>;
  const day = product.eventDayAt ? new Date(product.eventDayAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
      <p className={className}>{rupees(product.price)}</p>
      <span className="text-[11px] font-semibold text-zinc-400 line-through">{rupees(product.eventDayPrice!)}</span>
      <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-black tracking-wide text-emerald-700">PRE-ORDER PRICE</span>
      {day && <span className="w-full text-[10.5px] font-semibold text-zinc-500">Event day price {rupees(product.eventDayPrice!)} from {day}</span>}
    </div>
  );
}

/** Two-price tab that hangs under a dish card: what you pay for a pre-order now, and the higher event day price. */
export function PhaseStrip({ product, inline = false }: { product: PriceFields & { vendorId?: string }; inline?: boolean }) {
  const coupon = useStallCoupon(product.vendorId);
  // Shown while the pre-order price is on, also when both prices are the same (a stall that keeps one price for both days)
  const pre = product.pricePhase === 'preorder' && (product.eventDayPrice ?? 0) >= product.price && (product.eventDayPrice ?? 0) > 0;
  // A stall with its own coupon (e.g. SHERUBHAI20): show the price and what it costs with the code
  if (!pre && coupon && (coupon.minOrder || 0) <= product.price) {
    const raw = coupon.type === 'percent' ? (product.price * coupon.value) / 100 : coupon.value;
    const off = Math.min(Math.floor(coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw), Math.max(0, product.price - 1));
    if (off > 0) return (
      <div className={inline ? 'mt-1.5 flex max-w-[260px] items-center gap-1.5 overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5' : 'relative z-0 -mt-3 mx-2.5 flex items-center gap-1.5 overflow-hidden rounded-b-2xl border border-t-0 border-emerald-200 bg-gradient-to-b from-emerald-50 to-white px-2.5 pb-2 pt-4 shadow-sm'}>
        <span className="text-[11px] font-extrabold leading-tight text-emerald-800">Use code <b className="font-black">{coupon.code}</b> &amp; get {rupees(off)} off</span>
      </div>
    );
  }
  if (!pre) return null;
  const day = product.eventDayAt ? new Date(product.eventDayAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
  const save = product.eventDayPrice! - product.price;
  return (
    <div className={inline ? 'mt-1.5 flex max-w-[260px] items-stretch overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/70 pt-1' : 'relative z-0 -mt-3 mx-2.5 flex items-stretch overflow-hidden rounded-b-2xl border border-t-0 border-emerald-200 bg-gradient-to-b from-emerald-50 to-white pt-4 shadow-sm'}>
      <div className="flex-1 px-2.5 pb-2">
        <p className="text-[8.5px] font-black uppercase tracking-wider text-emerald-700">Pre-order</p>
        <p className="text-[14px] font-black leading-tight text-emerald-700">{rupees(product.price)}</p>
      </div>
      <div className="my-1.5 w-px bg-emerald-200" />
      <div className="flex-1 px-2.5 pb-2">
        <p className="whitespace-nowrap text-[8.5px] font-black uppercase tracking-wider text-zinc-500">Event{day ? ` · ${day}` : " day"}</p>
        <p className="text-[14px] font-black leading-tight text-zinc-500">{rupees(product.eventDayPrice!)}</p>
      </div>
      {save > 0 && <span className="absolute right-1.5 top-[18px] hidden" aria-hidden>{save}</span>}
    </div>
  );
}

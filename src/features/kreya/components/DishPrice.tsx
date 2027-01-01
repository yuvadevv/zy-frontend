import React from 'react';
import { rupees } from '../services/kreyaApi';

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
export function PhaseStrip({ product, inline = false }: { product: PriceFields; inline?: boolean }) {
  const pre = product.pricePhase === 'preorder' && (product.eventDayPrice ?? 0) > product.price;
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

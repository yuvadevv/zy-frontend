import React from 'react';
import { rupees } from '../services/kreyaApi';

type PriceFields = { price: number; eventDayPrice?: number; preorderPrice?: number | null; pricePhase?: 'preorder' | 'event'; eventDayAt?: number | null };

/** The price a student pays now. During the pre-order phase it also shows the higher event day price crossed out. */
export function DishPrice({ product, className = '' }: { product: PriceFields; className?: string }) {
  const pre = product.pricePhase === 'preorder' && (product.eventDayPrice ?? 0) > product.price;
  if (!pre) return <p className={className}>{rupees(product.price)}</p>;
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

'use client';

import React from 'react';
import { Minus, Plus, Star } from 'lucide-react';
import type { FoodProduct } from '@/features/food/types';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { DishPrice, PhaseStrip } from '@/features/kreya/components/DishPrice';
import { useGuestCart } from '../store';

export function GuestDishRow({ product, paused }: { product: FoodProduct; paused?: boolean }) {
  const qty = useGuestCart((s) => s.items.find((i) => i.id === product.id)?.qty || 0);
  const add = useGuestCart((s) => s.add);
  const setQty = useGuestCart((s) => s.setQty);
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const max = typeof product.stock === 'number' ? Math.min(10, product.stock) : 10;
  return (
    <div className="flex items-center gap-3 border-b border-zinc-100 py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5"><DietaryBadge type={product.dietary} /><p className="truncate text-sm font-bold text-[#151515]">{product.name}</p></div>
        <DishPrice plain product={product} className="mt-0.5 text-sm font-extrabold text-[#151515]" />
        <PhaseStrip inline product={product} />
        {product.isCombo && product.comboItems?.length ? <p className="line-clamp-2 text-[10.5px] text-zinc-500">{product.comboItems.map((c) => `${c.qty > 1 ? c.qty + '× ' : ''}${c.name}`).join(' + ')}</p> : null}
        {product.isCombo && (product.comboSavings || 0) > 0 && <p className="text-[11px] font-black text-green-700">COMBO · save ₹{product.comboSavings}</p>}
        <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-500">{product.description}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
          {product.rating ? <span className="inline-flex items-center gap-0.5 rounded-md bg-green-600 px-1.5 py-0.5 text-white"><Star className="h-2.5 w-2.5 fill-white text-white" />{Number(product.rating).toFixed(1)}{(product.ratingCount || 0) > 0 && <span className="font-semibold text-white/80">({product.ratingCount})</span>}</span> : <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-zinc-500">New</span>}
          {!soldOut && typeof product.stock === 'number' && (product.stock <= 10 ? <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[#E65F00]">Only {product.stock} left</span> : <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-zinc-600">{product.stock} left</span>)}
          {Number((product as any).soldRecently) > 0 && <span className="text-zinc-500">{Number((product as any).soldRecently)} ordered</span>}
        </div>
      </div>
      <div className="relative shrink-0">
        <div className="h-[88px] w-[88px] overflow-hidden rounded-2xl bg-zinc-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
        </div>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
          {soldOut || paused ? <span className="rounded-lg bg-zinc-800 px-3 py-1.5 text-[11px] font-bold text-white">{soldOut ? 'Sold out' : 'Paused'}</span>
            : qty === 0 ? <button onClick={() => add(product)} className="rounded-lg border border-[#FF6B00] bg-white px-5 py-1.5 text-xs font-black text-[#FF6B00] shadow-sm">ADD</button>
            : (
              <div className="flex items-center gap-2 rounded-lg bg-[#FF6B00] px-1.5 py-1 text-white shadow-md">
                <button aria-label="Decrease" onClick={() => setQty(product.id, qty - 1)} className="p-1"><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-4 text-center text-xs font-black">{qty}</span>
                <button aria-label="Increase" disabled={qty >= max} onClick={() => setQty(product.id, qty + 1)} className="p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

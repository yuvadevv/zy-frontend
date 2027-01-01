'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Minus, Plus, Star } from 'lucide-react';
import { useFoodLikes } from '@/features/food/hooks/useFoodLikes';
import type { FoodProduct } from '@/features/food/types';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { DishPrice, PhaseStrip } from '@/features/kreya/components/DishPrice';
import { useGuestCart } from '../store';

/** Two-column dish card for visitors (same look as the in-app KREYA cards, but it uses the visitor cart). */
export function GuestDishCard({ product, paused, tag }: { product: FoodProduct; paused?: boolean; tag?: string }) {
  const qty = useGuestCart((s) => s.items.find((i) => i.id === product.id)?.qty || 0);
  const add = useGuestCart((s) => s.add);
  const setQty = useGuestCart((s) => s.setQty);
  const { isLiked, toggle } = useFoodLikes();
  const liked = isLiked(product.id);
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const max = typeof product.stock === 'number' ? Math.min(10, product.stock) : 10;
  return (
    <div className="flex flex-col">
    <div className="relative z-10 flex flex-1 flex-col overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm">
      <div className="relative h-[112px] w-full bg-zinc-100">
        <Link href={`/kreya/dish/${product.id}`} aria-label={`Open ${product.name}`} className="absolute inset-0 z-0" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
        {tag && <span className="absolute left-2 top-2 rounded-md bg-[#FF6B00] px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white">{tag}</span>}
        <button type="button" onClick={(e) => { e.stopPropagation(); toggle(product.id); }} aria-label={liked ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={liked} className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition active:scale-90"><Heart className={`h-4 w-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-gray-500'}`} /></button>
        {product.rating ? <span className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 rounded-md bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white"><Star className="h-2.5 w-2.5 fill-white" />{Number(product.rating).toFixed(1)}</span> : null}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <div className="flex items-start gap-1.5"><span className="mt-0.5 shrink-0"><DietaryBadge type={product.dietary} /></span><Link href={`/kreya/dish/${product.id}`} className="min-w-0"><p className="line-clamp-2 text-[13px] font-extrabold leading-tight text-[#151515]">{product.name}</p></Link></div>
        {product.vendorName && <p className="mt-1 truncate text-[10.5px] font-semibold text-[#C2410C]">{product.vendorName}</p>}
        {product.isCombo && (product.comboSavings || 0) > 0 && <p className="text-[10.5px] font-black text-green-700">Save ₹{product.comboSavings}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <DishPrice plain product={product} className="text-[15px] font-black text-[#151515]" />
          {soldOut || paused ? <span className="rounded-lg bg-zinc-800 px-2.5 py-1 text-[10.5px] font-bold text-white">{soldOut ? 'Sold out' : 'Paused'}</span>
            : qty === 0 ? <button onClick={() => add(product)} className="rounded-lg border border-[#FF6B00] bg-white px-3.5 py-1 text-[11.5px] font-black text-[#FF6B00] active:scale-95">ADD</button>
            : (
              <div className="flex items-center gap-1 rounded-lg bg-[#FF6B00] px-1 py-0.5 text-white">
                <button aria-label="Decrease" onClick={() => setQty(product.id, qty - 1)} className="p-1"><Minus className="h-3 w-3" /></button>
                <span className="w-3.5 text-center text-xs font-black">{qty}</span>
                <button aria-label="Increase" disabled={qty >= max} onClick={() => setQty(product.id, qty + 1)} className="p-1 disabled:opacity-40"><Plus className="h-3 w-3" /></button>
              </div>
            )}
        </div>
      </div>
    </div>
    <PhaseStrip product={product} />
    </div>
  );
}

export function GuestDishGrid({ items, paused, tags, limit }: { items: FoodProduct[]; paused?: boolean; tags?: (d: FoodProduct, i: number) => string | undefined; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = limit && !all ? items.slice(0, limit) : items;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">{shown.map((d, i) => <GuestDishCard key={d.id} product={d} paused={paused} tag={tags?.(d, i)} />)}</div>
      {limit && items.length > limit && <button onClick={() => setAll((v) => !v)} className="mx-auto mt-4 block rounded-full border border-orange-200 bg-orange-50 px-5 py-2 text-xs font-black text-[#FF6B00] active:scale-95">{all ? 'Show less' : `Show ${items.length - limit} more`}</button>}
    </div>
  );
}

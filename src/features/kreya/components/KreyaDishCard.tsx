'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Minus, Plus, Star } from 'lucide-react';
import { useFoodLikes } from '@/features/food/hooks/useFoodLikes';
import { useOrdersPaused } from '@/features/bootstrap/hooks/useOrdersPaused';
import { useFoodCart } from '@/features/food/store/useFoodCart';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { APP_ROUTES } from '@/constants/routes';
import type { FoodProduct } from '@/features/food/types';
import { flyToCart } from '@/features/food/utils/flyToCart';
import { DishPrice, PhaseStrip } from './DishPrice';

/** Compact dish card for the two-column grid (picture on top, like the Food section). */
export function KreyaDishCard({ product, tag }: { product: FoodProduct; tag?: string }) {
  const router = useRouter();
  const qty = useFoodCart((s) => s.items.find((i) => i.productId === product.id)?.quantity || 0);
  const { addItem, updateQuantity } = useFoodCart();
  const { isLiked, toggle } = useFoodLikes();
  const liked = isLiked(product.id);
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const { paused } = useOrdersPaused('kreya');
  const max = typeof product.stock === 'number' ? Math.min(10, product.stock) : 10;
  return (
    <div className="flex flex-col">
    <div data-dish-card className="relative z-10 flex flex-1 flex-col overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm">
      <div role="button" tabIndex={0} onClick={() => router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id))} onKeyDown={(e) => { if (e.key === 'Enter') router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id)); }} className="relative block h-[112px] w-full cursor-pointer bg-zinc-100 text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
        {tag && <span className="absolute left-2 top-2 rounded-md bg-[#FF6B00] px-1.5 py-0.5 font-poppins text-[9px] font-black tracking-wide text-white">{tag}</span>}
        <button type="button" onClick={(e) => { e.stopPropagation(); toggle(product.id); }} aria-label={liked ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={liked} className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition active:scale-90"><Heart className={`h-4 w-4 ${liked ? 'fill-rose-500 text-rose-500' : 'text-gray-500'}`} /></button>
        {product.rating ? <span className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 rounded-md bg-green-600 px-1.5 py-0.5 font-poppins text-[10px] font-bold text-white"><Star className="h-2.5 w-2.5 fill-white" />{Number(product.rating).toFixed(1)}</span> : null}
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <div className="flex items-start gap-1.5"><span className="mt-0.5 shrink-0"><DietaryBadge type={product.dietary} /></span><p className="line-clamp-2 font-poppins text-[13px] font-extrabold leading-tight text-[#151515]">{product.name}</p></div>
        {product.vendorName && <p className="mt-1 truncate font-poppins text-[10.5px] font-semibold text-[#C2410C]">{product.vendorName}</p>}
        {product.isCombo && (product.comboSavings || 0) > 0 && <p className="font-poppins text-[10.5px] font-black text-green-700">Save ₹{product.comboSavings}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <DishPrice plain product={product} className="font-poppins text-[15px] font-black text-[#151515]" />
          {soldOut || paused ? <span className="rounded-lg bg-zinc-800 px-2.5 py-1 font-poppins text-[10.5px] font-bold text-white">{soldOut ? 'Sold out' : 'Paused'}</span>
            : qty === 0 ? <button onClick={(e) => { flyToCart(e.currentTarget, product.image); addItem(product, 1); }} className="rounded-lg border border-[#FF6B00] bg-white px-3.5 py-1 font-poppins text-[11.5px] font-black text-[#FF6B00] active:scale-95">ADD</button>
            : (
              <div className="flex items-center gap-1 rounded-lg bg-[#FF6B00] px-1 py-0.5 text-white">
                <button aria-label="Decrease" onClick={() => updateQuantity(product.id, qty - 1)} className="p-1"><Minus className="h-3 w-3" /></button>
                <span className="w-3.5 text-center font-poppins text-xs font-black">{qty}</span>
                <button aria-label="Increase" disabled={qty >= max} onClick={(e) => { flyToCart(e.currentTarget, product.image); updateQuantity(product.id, qty + 1); }} className="p-1 disabled:opacity-40"><Plus className="h-3 w-3" /></button>
              </div>
            )}
        </div>
      </div>
    </div>
    <PhaseStrip product={product} />
    </div>
  );
}

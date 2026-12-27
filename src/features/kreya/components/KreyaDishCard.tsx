'use client';

import { useOrdersPaused } from '@/features/bootstrap/hooks/useOrdersPaused';
import React from 'react';
import { useRouter } from 'next/navigation';
import { Flame, Minus, Plus, Star, Store } from 'lucide-react';
import { useFoodCart } from '@/features/food/store/useFoodCart';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { APP_ROUTES } from '@/constants/routes';
import type { FoodProduct } from '@/features/food/types';
import { flyToCart } from '@/features/food/utils/flyToCart';
import { rupees } from '../services/kreyaApi';

/** Big photo card for horizontal rails (Swiggy/Zomato style). `tag` is the small badge on the photo. */
export function KreyaDishCard({ product, tag, showStall = true, fluid = false }: { product: FoodProduct; tag?: string; showStall?: boolean; fluid?: boolean }) {
  const router = useRouter();
  const qty = useFoodCart((s) => s.items.find((i) => i.productId === product.id)?.quantity || 0);
  const { addItem, updateQuantity } = useFoodCart();
  const stock = typeof product.stock === 'number' ? product.stock : null;
  const soldOut = product.isAvailable === false || (stock !== null && stock <= 0);
  const { paused } = useOrdersPaused('kreya');
  const max = stock !== null ? Math.min(10, stock) : 10;
  const low = !soldOut && stock !== null && stock <= 10;
  const sold = Number((product as any).soldRecently) || 0;
  return (
    <div data-dish-card className={fluid ? 'w-full min-w-0' : 'w-[158px] shrink-0'}>
      <div className="relative">
        <button onClick={() => router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id))} className={`block w-full overflow-hidden rounded-2xl bg-zinc-100 ${fluid ? 'aspect-square' : 'h-[158px]'}`} aria-label={product.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
        </button>
        {(tag || product.isCombo) && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#FF6B00] px-2 py-0.5 font-poppins text-[10px] font-black text-white shadow"><Flame className="h-3 w-3" />{product.isCombo && !tag ? 'COMBO' : tag}</span>}
        <span className="absolute bottom-2 left-2 font-poppins text-lg font-black text-white drop-shadow">{rupees(product.price)}</span>
        <div className="absolute -bottom-3 right-2">
          {soldOut || paused ? <span className="rounded-lg bg-zinc-800 px-3 py-1.5 font-poppins text-[11px] font-bold text-white">{soldOut ? 'Sold out' : 'Paused'}</span>
            : qty === 0 ? <button onClick={(e) => { flyToCart(e.currentTarget, product.image); addItem(product, 1); }} className="rounded-lg border border-[#FF6B00] bg-white px-4 py-1.5 font-poppins text-xs font-black text-[#FF6B00] shadow-md active:scale-95">ADD</button>
            : (
              <div className="flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-1 py-1 text-white shadow-md">
                <button aria-label="Decrease" onClick={() => updateQuantity(product.id, qty - 1)} className="p-1"><Minus className="h-3.5 w-3.5" /></button>
                <span className="w-4 text-center font-poppins text-xs font-black">{qty}</span>
                <button aria-label="Increase" disabled={qty >= max} onClick={(e) => { flyToCart(e.currentTarget, product.image); updateQuantity(product.id, qty + 1); }} className="p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
              </div>
            )}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-1.5"><DietaryBadge type={product.dietary} /><p className="truncate font-poppins text-[13px] font-extrabold text-[#151515]">{product.name}</p></div>
      {product.isCombo && product.comboItems?.length ? <p className="truncate font-poppins text-[10.5px] text-zinc-500">{product.comboItems.map((c) => `${c.qty > 1 ? c.qty + '× ' : ''}${c.name}`).join(' + ')}</p> : null}
      {showStall && product.vendorName && <p className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-orange-50 px-2 py-0.5 font-poppins text-[10.5px] font-bold text-[#C2410C]"><Store className="h-3 w-3 shrink-0" /><span className="truncate">{product.vendorName}</span></p>}
      <div className="mt-0.5 flex items-center gap-2 font-poppins text-[10.5px] font-bold">
        {product.rating ? <span className="inline-flex items-center gap-0.5 text-[#151515]"><Star className="h-3 w-3 fill-[#FF6B00] text-[#FF6B00]" />{product.rating}</span> : null}
        {product.isCombo && (product.comboSavings || 0) > 0 ? <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-700">Save ₹{product.comboSavings}</span> : null}
        {low ? <span className="text-[#FF6B00]">Only {stock} left</span> : !soldOut && stock !== null ? <span className="text-zinc-500">{stock} left</span> : null}
        {!low && sold > 0 && <span className="text-zinc-400">· {sold} ordered</span>}
      </div>
    </div>
  );
}

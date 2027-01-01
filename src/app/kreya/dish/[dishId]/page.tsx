'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Clock, Minus, Plus, Store } from 'lucide-react';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { DishPrice, PhaseStrip } from '@/features/kreya/components/DishPrice';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { MoreFromStall } from '@/features/kreya/components/MoreFromStall';
import { useGuestKreya } from '@/features/kreya-guest/hooks';
import { useGuestCart } from '@/features/kreya-guest/store';

export default function GuestDishPage() {
  const { dishId = '' } = useParams<{ dishId: string }>();
  const { dishes, stalls, loading, access, paused } = useGuestKreya();
  const product = dishes.find((d) => d.id === dishId);
  const stall = stalls.find((s) => s.id === product?.vendorId);
  const qty = useGuestCart((s) => s.items.find((i) => i.id === dishId)?.qty || 0);
  const add = useGuestCart((s) => s.add);
  const setQty = useGuestCart((s) => s.setQty);
  if (access.locked) return <KreyaComingSoon hideBack openAt={access.openAt} message={access.message} skew={access.skew} mode={access.mode} onUnlock={() => access.refetch()} />;
  if (!product) return (
    <main className="px-4 py-16 text-center">
      {loading ? <p className="text-sm font-semibold text-zinc-500">Loading…</p> : <><Store className="mx-auto h-10 w-10 text-zinc-300" /><p className="mt-3 text-base font-bold text-[#151515]">This dish isn&apos;t available</p><Link href="/kreya" className="mt-4 inline-block rounded-full bg-[#FF6B00] px-5 py-2.5 text-sm font-bold text-white">Browse stalls</Link></>}
    </main>
  );
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const max = typeof product.stock === 'number' ? Math.min(10, product.stock) : 10;
  return (
    <main className="pb-32">
      <div className="relative h-64 w-full bg-zinc-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
      </div>
      <div className="-mt-6 relative rounded-t-3xl bg-white px-4 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-start gap-2"><span className="mt-1 shrink-0"><DietaryBadge type={product.dietary} /></span><h1 className="text-xl font-black leading-tight text-[#151515]">{product.name}</h1></div>
            {product.vendorName && <p className="mt-1 text-xs font-semibold text-[#C2410C]">{product.vendorName}</p>}
          </div>
          <DishPrice plain product={product} className="shrink-0 text-2xl font-black text-[#151515]" />
        </div>
        <div className="mt-2"><PhaseStrip inline product={product} /></div>
        <p className="mt-2 text-[13px] font-medium leading-relaxed text-zinc-500">{product.description || 'Freshly prepared at the stall.'}</p>
        {product.isCombo && product.comboItems?.length ? (
          <div className="mt-3 rounded-2xl border border-orange-200 bg-orange-50/60 p-3">
            <p className="text-xs font-black text-[#151515]">Combo includes{(product.comboSavings || 0) > 0 ? <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-[10px] text-green-700">You save ₹{product.comboSavings}</span> : null}</p>
            <ul className="mt-1.5 space-y-1">{product.comboItems.map((c) => <li key={c.id} className="text-xs text-zinc-700">{c.qty}× {c.name}</li>)}</ul>
          </div>
        ) : null}
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-zinc-500"><Clock className="h-3.5 w-3.5" />Ready in 10–20 mins</div>
        {stall && (
          <Link href={`/kreya/${stall.id}`} className="mt-4 flex items-center gap-3 rounded-2xl border border-zinc-100 bg-zinc-50 p-3 active:scale-[0.99]">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-[#FF6B00]"><Store className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-[#151515]">{stall.name}</span><span className="text-[11px] font-semibold text-zinc-500">See the full menu</span></span>
          </Link>
        )}
        <MoreFromStall productId={product.id} mode="guest" paused={paused} />
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          {soldOut || paused ? <div className="rounded-xl bg-zinc-800 py-3 text-center text-sm font-bold text-white">{soldOut ? 'Sold out' : 'Ordering paused'}</div>
            : qty === 0 ? <button onClick={() => add(product)} className="w-full rounded-xl bg-[#FF6B00] py-3 text-sm font-black text-white active:scale-[0.99]">Add to cart</button>
            : (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 rounded-xl bg-[#FF6B00] px-3 py-2.5 text-white">
                  <button aria-label="Decrease" onClick={() => setQty(product.id, qty - 1)}><Minus className="h-4 w-4" /></button>
                  <span className="w-5 text-center text-sm font-black">{qty}</span>
                  <button aria-label="Increase" disabled={qty >= max} onClick={() => setQty(product.id, qty + 1)} className="disabled:opacity-40"><Plus className="h-4 w-4" /></button>
                </div>
                <Link href="/kreya/checkout" className="flex-1 rounded-xl bg-[#151515] py-3 text-center text-sm font-black text-white">Go to checkout</Link>
              </div>
            )}
        </div>
      </div>
    </main>
  );
}

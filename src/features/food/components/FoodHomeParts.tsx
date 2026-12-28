'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Flame, Minus, Plus, Store } from 'lucide-react';
import { useFoodCart } from '../store/useFoodCart';
import { DietaryBadge } from './DietaryBadge';
import { APP_ROUTES } from '@/constants/routes';
import type { FoodProduct } from '../types';
import { flyToCart } from '../utils/flyToCart';
import { useOrdersPaused } from '@/features/bootstrap/hooks/useOrdersPaused';

const inr = (n: number) => `₹${Math.round(n)}`;

/* ───────────────────────── Budget tiles ───────────────────────── */
export type Budget = 'u100' | 'u150' | 'platter' | null;

export function budgetMatch(b: Budget, p: FoodProduct) {
  if (b === 'u100') return p.price <= 100;
  if (b === 'u150') return p.price <= 150;
  if (b === 'platter') return /platter|combo/i.test(p.name) || !!p.isCombo;
  return true;
}

export function FoodBudgetTiles({ products, value, onChange }: { products: FoodProduct[]; value: Budget; onChange: (b: Budget) => void }) {
  const live = products.filter((p) => p.isAvailable !== false);
  const tiles = [
    { id: 'u100' as const, label: 'Under ₹100' },
    { id: 'u150' as const, label: 'Under ₹150' },
    { id: 'platter' as const, label: 'Platters' },
  ];
  return (
    <section aria-label="Eat within your budget" className="flex flex-col gap-2">
      <h2 className="px-0.5 text-sm font-black tracking-tight text-[#151515]">Pick by budget</h2>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((t) => {
          const list = live.filter((p) => budgetMatch(t.id, p));
          if (!list.length) return null;
          const on = value === t.id;
          return (
            <button key={t.id} type="button" onClick={() => onChange(on ? null : t.id)} aria-pressed={on}
              className={`flex h-[54px] flex-col items-center justify-center rounded-2xl border px-1 text-center transition active:scale-95 ${on ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-md shadow-orange-200' : 'border-[#151515] bg-[#151515] text-white'}`}>
              <span className="block whitespace-nowrap text-[14.5px] font-black leading-tight">{t.label}</span>
              <span className={`block text-[10px] font-bold ${on ? 'text-white/90' : 'text-[#FF9A4D]'}`}>{list.length} dishes</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ───────────────────────── Category + counter chips ───────────────────────── */
const EMOJI: Record<string, string> = { all: '⭐', biryani: '🍛', 'fried-rice': '🍚', noodles: '🍜', starters: '🍢', pizza: '🍕', sides: '🥤', meals: '🍱', snacks: '🍟' };

export function FoodChipsBar({
  categories, selectedCategoryId, onCategory, counters, selectedVendorId, onVendor, counts,
}: {
  categories: { id: string; label: string }[]; selectedCategoryId: string; onCategory: (id: string) => void;
  counters: { id: string; name: string; closed?: boolean }[]; selectedVendorId: string; onVendor: (id: string) => void; counts: Record<string, number>;
}) {
  const chip = (on: boolean) => `shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] font-extrabold transition active:scale-95 ${on ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-md shadow-orange-200' : 'border-gray-200 bg-white text-gray-800'}`;
  return (
    <div className="sticky top-0 z-20 -mx-3.5 bg-white/95 px-3.5 pb-2 pt-2 backdrop-blur">
      <div className="no-scrollbar flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {categories.map((c) => (
          <button key={c.id} type="button" onClick={() => onCategory(c.id)} className={chip(selectedCategoryId === c.id)}>
            <span>{EMOJI[c.id] || '🍴'}</span>{c.id === 'all' ? 'All' : c.label.replace(' & Manchurian', '')}
            {c.id !== 'all' && counts[c.id] ? <span className={`text-[10px] ${selectedCategoryId === c.id ? 'text-white/80' : 'text-gray-400'}`}>{counts[c.id]}</span> : null}
          </button>
        ))}
      </div>
      {counters.length > 1 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <button type="button" onClick={() => onVendor('all')} className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${selectedVendorId === 'all' ? 'bg-[#151515] text-white' : 'bg-gray-100 text-gray-700'}`}><Store className="h-3 w-3" />All counters</button>
          {counters.map((c) => (
            <button key={c.id} type="button" onClick={() => onVendor(selectedVendorId === c.id ? 'all' : c.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${selectedVendorId === c.id ? 'bg-[#151515] text-white' : 'bg-gray-100 text-gray-700'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${c.closed ? 'bg-zinc-400' : 'bg-emerald-500'}`} />{c.name}{c.closed ? ' · closed' : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Add button / stepper shared logic ───────────────────────── */
function useLine(product: FoodProduct) {
  const qty = useFoodCart((s) => s.items.find((i) => i.productId === product.id)?.quantity || 0);
  const { addItem, updateQuantity } = useFoodCart();
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  const max = typeof product.stock === 'number' ? Math.min(10, product.stock) : 10;
  return { qty, addItem, updateQuantity, soldOut, max };
}

function AddControl({ product, compact = false }: { product: FoodProduct; compact?: boolean }) {
  const { qty, addItem, updateQuantity, soldOut, max } = useLine(product);
  const { paused } = useOrdersPaused('food');
  if (soldOut || paused) return <span className="rounded-lg bg-zinc-800 px-3 py-1.5 text-[11px] font-bold text-white">{soldOut ? 'Sold out' : 'Paused'}</span>;
  if (qty === 0) {
    return (
      <button onClick={(e) => { e.stopPropagation(); flyToCart(e.currentTarget, product.image); addItem(product, 1); }}
        className={`rounded-lg border-2 border-[#FF6B00] bg-white font-black text-[#FF6B00] shadow-sm active:scale-95 ${compact ? 'px-4 py-1 text-[11px]' : 'px-6 py-1.5 text-xs'}`}>
        ADD
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2 rounded-lg bg-[#FF6B00] px-1.5 py-1 text-white shadow-md" onClick={(e) => e.stopPropagation()}>
      <button aria-label="Decrease" onClick={() => updateQuantity(product.id, qty - 1)} className="p-1"><Minus className="h-3.5 w-3.5" /></button>
      <span className="w-4 text-center text-xs font-black">{qty}</span>
      <button aria-label="Increase" disabled={qty >= max} onClick={(e) => { flyToCart(e.currentTarget, product.image); updateQuantity(product.id, qty + 1); }} className="p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
}

function ProofLine({ product }: { product: FoodProduct }) {
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  if (soldOut) return null;
  const few = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 8;
  const sold = Number((product as any).soldRecently || 0);
  if (few) return <p className="text-[10.5px] font-black text-rose-600">⚡ Only {product.stock} left</p>;
  if (sold >= 2) return <p className="text-[10.5px] font-bold text-orange-600">🔥 {sold} ordered recently</p>;
  return null;
}

/* ───────────────────────── Compact list row ───────────────────────── */
export function FoodDishRow({ product }: { product: FoodProduct }) {
  const router = useRouter();
  const soldOut = product.isAvailable === false || (typeof product.stock === 'number' && product.stock <= 0);
  return (
    <div className="flex items-center gap-3 border-b border-zinc-100 py-3 last:border-0">
      <div className="min-w-0 flex-1 cursor-pointer" onClick={() => router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(product.id))}>
        <div className="flex items-center gap-1.5"><DietaryBadge type={product.dietary} /><p className="truncate text-[14px] font-extrabold text-[#151515]">{product.name}</p></div>
        <p className="mt-0.5 text-[17px] font-black leading-none text-[#151515]">{inr(product.price)}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          {product.vendorName && <span className="inline-flex max-w-[120px] items-center gap-1 truncate rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]"><Store className="h-2.5 w-2.5 shrink-0" /><span className="truncate">{product.vendorName}</span></span>}
          <ProofLine product={product} />
        </div>
      </div>
      <div className="relative shrink-0">
        <div className="h-[84px] w-[84px] overflow-hidden rounded-2xl bg-zinc-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
        </div>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2"><AddControl product={product} compact /></div>
      </div>
    </div>
  );
}

/* ───────────────────────── Horizontal rail ───────────────────────── */
export function FoodRail({ title, icon, products, sub }: { title: string; icon?: React.ReactNode; products: FoodProduct[]; sub?: string }) {
  const router = useRouter();
  if (!products.length) return null;
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-end justify-between px-0.5">
        <h2 className="flex items-center gap-1.5 text-sm font-black tracking-tight text-[#151515]">{icon ?? <Flame className="h-4 w-4 text-[#FF6B00]" />}{title}</h2>
        {sub && <span className="text-[10.5px] font-semibold text-gray-400">{sub}</span>}
      </div>
      <div className="no-scrollbar -mx-3.5 flex gap-3 overflow-x-auto px-3.5 pb-3" style={{ scrollbarWidth: 'none' }}>
        {products.map((p) => {
          const soldOut = p.isAvailable === false || (typeof p.stock === 'number' && p.stock <= 0);
          return (
            <div key={p.id} className="w-[138px] shrink-0">
              <div className="relative">
                <button type="button" onClick={() => router.push(APP_ROUTES.FOOD.PRODUCT_DETAIL(p.id))} className="block h-[138px] w-[138px] overflow-hidden rounded-2xl bg-zinc-100 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} loading="lazy" className={`h-full w-full object-cover ${soldOut ? 'grayscale' : ''}`} />
                </button>
                <span className="absolute left-2 top-2 rounded-md bg-white/95 px-1.5 py-0.5 text-[13px] font-black text-[#151515] shadow">{inr(p.price)}</span>
                <div className="absolute -bottom-2 right-2"><AddControl product={p} compact /></div>
              </div>
              <div className="mt-3.5 flex items-start gap-1"><span className="mt-[1px] shrink-0"><DietaryBadge type={p.dietary} /></span><p className="line-clamp-2 break-words text-[12.5px] font-extrabold leading-tight text-[#151515]">{p.name}</p></div>
              {p.isCombo && (p.comboSavings || 0) > 0 && <p className="mt-0.5 text-[10.5px] font-black text-green-700">Save ₹{p.comboSavings}</p>}
              <p className="truncate text-[10.5px] font-semibold text-gray-400">{p.vendorName}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

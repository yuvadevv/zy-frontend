'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { GlassWater, Plus } from 'lucide-react';
import { kreyaApi, rupees } from '../services/kreyaApi';
import type { FoodProduct } from '@/features/food/types';

const DRINKY = /soft drink|cool drink|drink|juice|shake|milk|soda|thums|coke|sprite|fanta/i;

/** "Add a cool drink" suggestion for fest carts that have food but no drink yet. */
export function DrinkSuggest({ cartIds, onAdd }: { cartIds: string[]; onAdd: (p: FoodProduct) => void }) {
  const { data } = useQuery({ queryKey: ['kreya-dishes'], queryFn: kreyaApi.getDishes, staleTime: 20000 });
  const dishes = data || [];
  const inCart = cartIds.map((id) => dishes.find((d) => d.id === id)).filter(Boolean) as FoodProduct[];
  if (!dishes.length || inCart.length === 0 || inCart.length < cartIds.length) return null; // only for fest carts
  const hasDrink = inCart.some((d) => d.categoryId === 'cool-drinks' || d.categoryId === 'juices' || DRINKY.test(`${d.name} ${(d.description || "").replace(/no (soft )?drink/gi, "")}`));
  if (hasDrink) return null;
  const ok = (d: FoodProduct) => d.isAvailable !== false && !(typeof d.stock === 'number' && d.stock <= 0);
  const drinks = dishes.filter((d) => d.categoryId === 'cool-drinks' && ok(d));
  const picks = [...drinks.filter((d) => d.isCombo), ...drinks.filter((d) => !d.isCombo).sort((a, b) => a.price - b.price)].slice(0, 6);
  if (picks.length === 0) return null;
  return (
    <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-3">
      <p className="flex items-center gap-1.5 text-[13px] font-black text-[#151515]"><GlassWater className="h-4 w-4 text-[#FF6B00]" />Add a cool drink?</p>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {picks.map((d) => (
          <div key={d.id} className="flex w-[118px] shrink-0 flex-col overflow-hidden rounded-xl border border-zinc-100 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.image} alt="" className="h-[64px] w-full object-cover" />
            <div className="flex flex-1 flex-col px-2 pb-2 pt-1.5">
              <p className="line-clamp-2 text-[11px] font-extrabold leading-tight text-[#151515]">{d.name}</p>
              <div className="mt-auto flex items-center justify-between pt-1.5">
                <span className="text-[13px] font-black text-[#151515]">{rupees(d.price)}</span>
                <button type="button" onClick={() => onAdd(d)} aria-label={`Add ${d.name}`} className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF6B00] text-white active:scale-90"><Plus className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

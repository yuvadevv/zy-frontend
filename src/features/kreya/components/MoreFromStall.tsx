'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { kreyaApi } from '../services/kreyaApi';
import { KreyaDishGrid } from './KreyaDishGrid';
import { GuestDishGrid } from '@/features/kreya-guest/components/GuestDishCard';
import type { FoodProduct } from '@/features/food/types';

/** "More from this stall": other dishes of the same fest stall, shown under a dish. Nothing shows for non-fest food. */
export function useFestDish(productId: string) {
  const { data } = useQuery({ queryKey: ['kreya-dishes'], queryFn: kreyaApi.getDishes, staleTime: 20000 });
  const dishes: FoodProduct[] = data || [];
  const product = dishes.find((d) => d.id === productId);
  return { isFest: !!product, dishes };
}

export function MoreFromStall({ productId, mode, paused }: { productId: string; mode: 'app' | 'guest'; paused?: boolean }) {
  const { dishes, isFest } = useFestDish(productId);
  if (!isFest) return null;
  const me = dishes.find((d) => d.id === productId)!;
  const ok = (d: FoodProduct) => d.id !== productId && d.vendorId === me.vendorId && d.isAvailable !== false && !(typeof d.stock === 'number' && d.stock <= 0);
  const related = dishes.filter(ok).sort((a, b) => Number(b.categoryId === me.categoryId) - Number(a.categoryId === me.categoryId) || (Number((b as any).soldRecently) || 0) - (Number((a as any).soldRecently) || 0));
  if (related.length === 0) return null;
  return (
    <section className="mt-5">
      <h2 className="mb-2.5 text-base font-black text-[#151515]">More from {me.vendorName || 'this stall'}</h2>
      {mode === 'guest' ? <GuestDishGrid items={related} paused={paused} limit={6} /> : <KreyaDishGrid items={related} limit={6} />}
    </section>
  );
}

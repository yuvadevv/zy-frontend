'use client';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { kreyaApi, KreyaStall } from './services/kreyaApi';
import type { FoodProduct } from '@/features/food/types';

const poll = (ms: number) => ({ refetchInterval: ms, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: ms / 2 });
export const catLabel = (id: string) => id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function useKreya() {
  if (typeof window !== 'undefined') sessionStorage.setItem('bl_food_origin', 'kreya');
  const ev = useQuery({ queryKey: ['kreya-event'], queryFn: kreyaApi.getEvent, ...poll(60000) });
  const stallsQ = useQuery({ queryKey: ['kreya-stalls'], queryFn: kreyaApi.getStalls, ...poll(30000) });
  const dishesQ = useQuery({ queryKey: ['kreya-dishes'], queryFn: kreyaApi.getDishes, ...poll(20000) });
  const boardQ = useQuery({ queryKey: ['kreya-board'], queryFn: kreyaApi.getBoard, ...poll(15000) });
  const stalls: KreyaStall[] = stallsQ.data || [];
  const dishes: FoodProduct[] = dishesQ.data || [];

  const derived = useMemo(() => {
    const byStall: Record<string, FoodProduct[]> = {};
    const cats = new Map<string, { id: string; image: string; dishes: number; stallIds: Set<string> }>();
    for (const d of dishes) {
      (byStall[d.vendorId] ||= []).push(d);
      const c = cats.get(d.categoryId) || { id: d.categoryId, image: d.image, dishes: 0, stallIds: new Set<string>() };
      c.dishes++; c.stallIds.add(d.vendorId); if (!c.image) c.image = d.image; cats.set(d.categoryId, c);
    }
    const categories = [...cats.values()].sort((a, b) => b.dishes - a.dishes);
    const topDishes = [...dishes].filter((d) => (d as any).soldRecently > 0).sort((a, b) => (b as any).soldRecently - (a as any).soldRecently).slice(0, 5);
    const trending = [...dishes].filter((d) => d.isAvailable).sort((a, b) => ((b as any).soldRecently || 0) - ((a as any).soldRecently || 0)).slice(0, 8);
    const stallCats = (id: string) => [...new Set((byStall[id] || []).map((d) => d.categoryId))];
    return { byStall, categories, topDishes, trending, stallCats };
  }, [dishes]);

  return { event: ev.data?.event, totals: boardQ.data?.totals || ev.data?.totals, board: boardQ.data || null, stalls, dishes, stallsLoading: stallsQ.isLoading, stallsError: stallsQ.isError, refetchStalls: stallsQ.refetch, dishesLoading: dishesQ.isLoading, ...derived };
}

/** Is KREYA'27 open to students? Decided by the owner in the admin panel (open / opens at a time / locked). Local dev is never locked. */
export function useKreyaAccess() {
  const q = useQuery({ queryKey: ['kreya-event'], queryFn: kreyaApi.getEvent, ...poll(30000) });
  const a = q.data?.access;
  const skew = a && q.data?.fetchedAt ? a.serverNow - q.data.fetchedAt : 0; // server clock minus this phone's clock
  const locked = process.env.NODE_ENV !== 'production' ? false : !!a?.locked;
  return { loading: q.isLoading, locked, openAt: a?.openAt ?? 0, mode: a?.mode, message: a?.message || '', skew, refetch: q.refetch };
}

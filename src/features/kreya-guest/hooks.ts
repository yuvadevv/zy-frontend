'use client';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { kreyaApi } from '@/features/kreya/services/kreyaApi';
import { useKreyaAccess } from '@/features/kreya/hooks';
import { useOrdersPaused } from '@/features/bootstrap/hooks/useOrdersPaused';
import type { FoodProduct } from '@/features/food/types';

const poll = (ms: number) => ({ refetchInterval: ms, refetchIntervalInBackground: false, refetchOnWindowFocus: true, staleTime: ms / 2 });

/** Public fest data for QR visitors: stalls and dishes, no login needed. */
export function useGuestKreya() {
  const ev = useQuery({ queryKey: ['kreya-event'], queryFn: kreyaApi.getEvent, ...poll(60000) });
  const stallsQ = useQuery({ queryKey: ['kreya-stalls'], queryFn: kreyaApi.getStalls, ...poll(30000) });
  const dishesQ = useQuery({ queryKey: ['kreya-dishes'], queryFn: kreyaApi.getDishes, ...poll(20000) });
  const access = useKreyaAccess();
  const { paused, message } = useOrdersPaused('kreya');
  const dishes: FoodProduct[] = dishesQ.data || [];
  const byStall = useMemo(() => {
    const m: Record<string, FoodProduct[]> = {};
    for (const d of dishes) (m[d.vendorId] ||= []).push(d);
    return m;
  }, [dishes]);
  return { event: ev.data?.event, stalls: stallsQ.data || [], dishes, byStall, loading: stallsQ.isLoading || dishesQ.isLoading, error: stallsQ.isError, access, paused, pausedMessage: message };
}

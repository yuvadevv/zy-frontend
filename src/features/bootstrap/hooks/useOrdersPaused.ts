'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchBootstrapConfig } from '../services/bootstrapService';

/**
 * Is NEW ordering paused for this section? Students can still browse the menu; only ordering stops.
 * 'food' = campus food counters, 'kreya' = KREYA'27 fest stalls. The app-wide "stop all orders" switch pauses both.
 */
export function useOrdersPaused(scope: 'food' | 'kreya'): { paused: boolean; message: string } {
  const { data } = useQuery({ queryKey: ['bootstrap'], queryFn: fetchBootstrapConfig, staleTime: 1000 * 15, refetchInterval: 1000 * 30 });
  const c = data?.data;
  if (!c) return { paused: false, message: '' };
  const scoped = scope === 'kreya' ? c.kreya_orders_enabled !== false : c.food_orders_enabled !== false;
  const paused = c.orders_enabled === false || !scoped;
  const message = (scope === 'kreya' && c.kreya_orders_paused_message) || c.orders_paused_message
    || 'Ordering is paused for a short while. You can still browse the menu. Please check back soon!';
  return { paused, message };
}

import type { FoodProduct } from '@/features/food/types';

const live = (d: FoodProduct) => d.isAvailable !== false && !(typeof d.stock === 'number' && d.stock <= 0);
const sold = (d: FoodProduct) => Number((d as any).soldRecently) || 0;
const pin = (d: FoodProduct) => (typeof (d as any).sortOrder === 'number' ? (d as any).sortOrder : 9999);

/**
 * Rows shown at the top of a stall menu, worked out by themselves from real orders and prices. Nobody has to maintain them.
 * Staff stay in control through what they already do: switching a dish off or running out of stock removes it from both rows.
 */
export function autoPicks(menu: FoodProduct[], underPrice = 99) {
  const ok = menu.filter(live);
  const top = ok.filter((d) => sold(d) > 0).sort((a, b) => pin(a) - pin(b) || sold(b) - sold(a) || a.price - b.price).slice(0, 3);
  const topIds = new Set(top.map((d) => d.id));
  const under = ok.filter((d) => d.price <= underPrice && !d.isCombo).sort((a, b) => pin(a) - pin(b) || sold(b) - sold(a) || a.price - b.price).slice(0, 4);
  return { top, under: under.length >= 2 ? under : [], topIds, underPrice };
}

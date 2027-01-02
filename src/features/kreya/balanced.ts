import type { FoodProduct } from '@/features/food/types';

const ORDER = ['biryani', 'snacks', 'juices', 'cool-drinks'];
const live = (d: FoodProduct) => d.isAvailable !== false && !(typeof d.stock === 'number' && d.stock <= 0);
const sold = (d: FoodProduct) => Number((d as any).soldRecently) || 0;
// the order the owner set for a dish (1 = first); dishes without one come after
const pin = (d: FoodProduct) => (typeof (d as any).sortOrder === 'number' ? (d as any).sortOrder : 9999);

/**
 * Every food category (biryani, snacks, juices, cool drinks ...) as its own block. Inside a block the dishes take turns
 * between stalls, so no single stall fills the whole row.
 */
export function balancedCategories(items: FoodProduct[]): { id: string; items: FoodProduct[] }[] {
  const byCat = new Map<string, FoodProduct[]>();
  items.filter(live).forEach((d) => byCat.set(d.categoryId, [...(byCat.get(d.categoryId) || []), d]));
  const blocks = [...byCat.entries()].map(([id, list]) => {
    const perStall = new Map<string, FoodProduct[]>();
    list.sort((a, b) => pin(a) - pin(b) || sold(b) - sold(a) || a.price - b.price).forEach((d) => perStall.set(d.vendorId, [...(perStall.get(d.vendorId) || []), d]));
    const queues = [...perStall.values()];
    const out: FoodProduct[] = [];
    for (let i = 0; out.length < list.length; i++) for (const q of queues) if (q[i]) out.push(q[i]);
    return { id, items: out };
  });
  const rank = (id: string) => { const i = ORDER.indexOf(id); return i === -1 ? ORDER.length : i; };
  return blocks.sort((a, b) => rank(a.id) - rank(b.id) || b.items.length - a.items.length);
}

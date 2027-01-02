import { workerClient } from '@/lib/api/workerClient';
import { getProductFallbackImage } from '@/features/food/config/sampleMenu';
import type { FoodProduct } from '@/features/food/types';

export type KreyaBanner = { id: string; title: string; subtitle: string; image: string; link: string; theme: string };
export type KreyaEvent = {
  name: string; tagline: string; notice: string; festDays: { date: string; label: string }[]; banners: KreyaBanner[];
  leaderboardEnabled: boolean; leaderboardTitle: string;
  home?: { sections: { id: string; title: string; enabled: boolean }[]; underPrice: number; featuredIds: string[]; perSection: number };
};
export type KreyaAccess = { locked: boolean; mode: 'open' | 'schedule' | 'locked'; openAt: number; message: string; serverNow: number };
export type KreyaTotals = { orders: number; foodies: number; revenue: number; stalls: number; openStalls: number };
export type KreyaStall = {
  id: string; name: string; counterLocation?: string; openingHours?: string; announcement?: string | null; tagline?: string | null; cuisine?: string | null;
  bannerUrl?: string | null; logoUrl?: string | null; isAcceptingOrders: boolean; isOpenNow?: boolean; rating?: number | null; ratingCount?: number; stallCode?: string | null;
};
export type TopFoodie = { rank: number; name: string; orders: number; spent: number; isFaculty: boolean; branch?: string; year?: string };
export type KreyaStanding = { rank: number | null; spent: number; orders: number; gapToNext: number | null };
export type KreyaBoard = { enabled: boolean; title?: string; top: TopFoodie[]; totals: KreyaTotals; me: KreyaStanding | null };

const data = (r: any) => r?.data ?? r;

export const kreyaApi = {
  async getEvent(): Promise<{ event: KreyaEvent; totals: KreyaTotals; access?: KreyaAccess; fetchedAt?: number }> {
    const d = data(await workerClient.fetch('/api/kreya27/event', {}, false));
    return { ...d, fetchedAt: Date.now() };
  },
  async getStalls(): Promise<KreyaStall[]> {
    const r = data(await workerClient.fetch('/api/food/vendors?scope=kreya27', {}, false));
    return (r?.vendors || []) as KreyaStall[];
  },
  async getDishes(): Promise<FoodProduct[]> {
    const r: any = await workerClient.getFoodProducts({ scope: 'kreya27' });
    const list = r?.data?.products || r?.products || [];
    return normalizeDishes(list);
  },
  async getBoard(): Promise<KreyaBoard> {
    return data(await workerClient.fetch('/api/kreya27/leaderboard', {}, true));
  },
};

export function normalizeDishes(list: any[]): FoodProduct[] {
  return list.map((p: any) => {
    const fallback = getProductFallbackImage(p.id, p.categoryId, p.name);
    const bad = !p.image || (typeof p.image === 'string' && p.image.includes('images.unsplash.com'));
    return {
      ...p,
      image: bad ? fallback : String(p.image).trim(),
      description: p.description && String(p.description).trim() ? String(p.description).trim() : 'Freshly made at the KREYA stall.',
    } as FoodProduct;
  });
}

// Brand-only banner themes (BLINTZY orange + ink black)
export const THEME_GRADIENT: Record<string, string> = {
  sunset: 'from-[#FF6B00] to-[#FF9A3D]', berry: 'from-[#151515] to-[#3a2a1f]', ocean: 'from-[#FF6B00] to-[#151515]',
  lime: 'from-[#FF8A2B] to-[#FFB066]', night: 'from-[#0d0d0d] to-[#262626]', gold: 'from-[#E85D00] to-[#FF8A2B]',
};
export const gradientFor = (id: string) => ['from-[#FF6B00] to-[#FF9A3D]', 'from-[#151515] to-[#3a2a1f]', 'from-[#E85D00] to-[#FF8A2B]'][[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3];
export const rupees = (n: number) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

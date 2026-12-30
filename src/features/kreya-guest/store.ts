'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { FoodProduct } from '@/features/food/types';

/** QR visitors (other colleges) order without an account: a small pass + their own cart, kept on their phone. */
export type GuestInfo = { id: string; name: string; phone: string; college: string };
export type GuestPass = { token: string; expiresAt: number; guest: GuestInfo };
export type GuestCartItem = {
  id: string; name: string; price: number; image: string; vendorId: string; vendorName: string; dietary?: string; qty: number; max: number;
};

type State = {
  pass: GuestPass | null;
  items: GuestCartItem[];
  setPass: (p: GuestPass) => void;
  clearPass: () => void;
  add: (p: FoodProduct) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
};

export const useGuestCart = create<State>()(
  persist(
    (set) => ({
      pass: null,
      items: [],
      setPass: (pass) => set({ pass }),
      clearPass: () => set({ pass: null }),
      add: (p) => set((s) => {
        const max = typeof p.stock === 'number' ? Math.max(0, Math.min(10, p.stock)) : 10;
        const have = s.items.find((i) => i.id === p.id);
        if (have) return { items: s.items.map((i) => (i.id === p.id ? { ...i, qty: Math.min(i.max, i.qty + 1) } : i)) };
        return { items: [...s.items, { id: p.id, name: p.name, price: Number(p.price) || 0, image: p.image, vendorId: p.vendorId, vendorName: p.vendorName || '', dietary: p.dietary, qty: 1, max }] };
      }),
      setQty: (id, qty) => set((s) => ({ items: qty <= 0 ? s.items.filter((i) => i.id !== id) : s.items.map((i) => (i.id === id ? { ...i, qty: Math.min(i.max, qty) } : i)) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'bl_guest_kreya', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ pass: s.pass, items: s.items }) },
  ),
);

export const passIsValid = (p: GuestPass | null) => !!p && p.expiresAt > Date.now();

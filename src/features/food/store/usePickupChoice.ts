'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PickupChoice } from '../components/PickupTimePicker';

/** The pickup time the student picked (on a dish page or at checkout); shared so checkout shows the same choice. */
export const usePickupChoice = create<{ choice: PickupChoice | null; setChoice: (c: PickupChoice | null) => void }>()(
  persist(
    (set) => ({ choice: null, setChoice: (choice) => set({ choice }) }),
    { name: 'blintzy-food-pickup', storage: createJSONStorage(() => (typeof window !== 'undefined' ? sessionStorage : (undefined as any))) }
  )
);

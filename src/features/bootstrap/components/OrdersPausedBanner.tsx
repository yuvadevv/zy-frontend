'use client';

import React from 'react';
import { PauseCircle } from 'lucide-react';
import { useOrdersPaused } from '../hooks/useOrdersPaused';

/** Shown on top of the Food and KREYA'27 pages while new orders are paused. The menu stays fully browsable. */
export function OrdersPausedBanner({ scope }: { scope: 'food' | 'kreya' }) {
  const { paused, message } = useOrdersPaused(scope);
  if (!paused) return null;
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5">
      <PauseCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
      <div className="min-w-0">
        <p className="text-sm font-black text-amber-900">Orders are paused right now</p>
        <p className="mt-0.5 text-[12px] font-semibold leading-snug text-amber-800">{message} <span className="font-black">You can still browse the menu.</span></p>
      </div>
    </div>
  );
}

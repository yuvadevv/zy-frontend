'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FoodProduct } from '@/features/food/types';
import { KreyaDishCard } from './KreyaDishCard';

/** Two dishes per row, top to bottom (no sideways scrolling). Shows `limit` dishes, "Show more" reveals the rest. */
export function KreyaDishGrid({ items, limit = 4, tags }: { items: FoodProduct[]; limit?: number; tags?: (d: FoodProduct, i: number) => string | undefined }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, limit);
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6">
        {shown.map((d, i) => <KreyaDishCard key={d.id} product={d} fluid tag={tags?.(d, i)} />)}
      </div>
      {items.length > limit && (
        <button onClick={() => setAll((v) => !v)} className="mx-auto mt-5 flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-5 py-2 font-poppins text-xs font-black text-[#FF6B00] active:scale-95">
          {all ? 'Show less' : `Show ${items.length - limit} more`}<ChevronDown className={`h-4 w-4 transition-transform ${all ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  );
}

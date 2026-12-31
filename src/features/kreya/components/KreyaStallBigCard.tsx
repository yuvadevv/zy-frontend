'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, MapPin, Star } from 'lucide-react';
import type { KreyaStall } from '../services/kreyaApi';
import { catLabel } from '../hooks';

/** Full-width stall card for the "All stalls" list: big photo, number, open state, rating, best dishes. */
export function KreyaStallBigCard({ stall, cats, offer, dishCount, minPrice, href }: { stall: KreyaStall; cats: string[]; offer?: string; dishCount: number; minPrice?: number; href?: string }) {
  const open = stall.isAcceptingOrders && stall.isOpenNow !== false;
  return (
    <Link href={href || `/app/kreya/${stall.id}`} className="block overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm active:scale-[0.99]">
      <div className="relative h-36 bg-gradient-to-br from-[#FF6B00] to-[#151515]">
        {(stall.bannerUrl || stall.logoUrl) && /* eslint-disable-next-line @next/next/no-img-element */ <img src={(stall.bannerUrl || stall.logoUrl)!} alt="" loading="lazy" className={`h-full w-full object-cover ${open ? '' : 'grayscale'}`} />}
        <span className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
        {offer && <span className="absolute bottom-2 left-3 rounded-md bg-[#FF6B00] px-2 py-1 font-poppins text-[11px] font-black text-white shadow">{offer}</span>}
        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 font-poppins text-[10px] font-black ${open ? 'bg-white text-[#151515]' : 'bg-zinc-800 text-white'}`}>{open ? '● OPEN NOW' : 'CLOSED'}</span>
        {stall.stallCode && <span className="absolute left-3 top-3 rounded-md bg-[#151515] px-2 py-1 font-poppins text-[10px] font-black text-white">STALL {stall.stallCode}</span>}
      </div>
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-poppins text-base font-black text-[#151515]">{stall.name}</p>
          {stall.rating ? <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#151515] px-1.5 py-0.5 font-poppins text-[11px] font-black text-white"><Star className="h-3 w-3 fill-[#FF6B00] text-[#FF6B00]" />{stall.rating}</span> : null}
        </div>
        <p className="truncate font-poppins text-xs text-zinc-500">{cats.slice(0, 3).map(catLabel).join(' · ') || stall.cuisine || stall.tagline || 'Food stall'}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-poppins text-[11px] font-semibold text-zinc-600">
          {stall.counterLocation && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-[#FF6B00]" />{stall.counterLocation}</span>}
          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-[#FF6B00]" />Quick pickup</span>
          <span>{dishCount} dishes{minPrice ? ` · from ₹${minPrice}` : ''}</span>
        </div>
      </div>
    </Link>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin, Star } from 'lucide-react';
import { KreyaStall, gradientFor } from '../services/kreyaApi';
import { catLabel } from '../hooks';

/** Swiggy-style stall row: photo, name, rating, cuisine chips. */
export function KreyaStallRow({ stall, cats, image }: { stall: KreyaStall; cats: string[]; image?: string }) {
  const open = stall.isAcceptingOrders && stall.isOpenNow !== false;
  const pic = stall.logoUrl || stall.bannerUrl || image;
  return (
    <Link href={`/app/kreya/${stall.id}`} className={`flex items-center gap-3 rounded-2xl border border-zinc-100 bg-white p-2.5 shadow-sm transition active:scale-[0.99] ${open ? '' : 'opacity-60'}`}>
      <div className={`h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${gradientFor(stall.id)}`}>
        {pic && /* eslint-disable-next-line @next/next/no-img-element */ <img src={pic} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-poppins text-[15px] font-extrabold text-[#151515]">{stall.name}{stall.stallCode ? <span className="ml-1.5 rounded-md bg-[#151515] px-1.5 py-0.5 align-middle text-[10px] font-bold text-white">{stall.stallCode}</span> : null}</p>
        <p className="mt-0.5 flex items-center gap-1.5 font-poppins text-xs text-zinc-500">
          {stall.rating ? <span className="inline-flex items-center gap-0.5 font-bold text-[#151515]"><Star className="h-3 w-3 fill-[#FF6B00] text-[#FF6B00]" />{stall.rating}{stall.ratingCount ? <span className="font-medium text-zinc-400"> ({stall.ratingCount})</span> : null}</span> : <span className="font-semibold text-[#FF6B00]">New</span>}
          <span>·</span><span className={open ? 'font-semibold text-[#151515]' : 'font-semibold text-zinc-500'}>{open ? 'Open' : 'Closed'}</span>
        </p>
        {stall.counterLocation && <p className="mt-0.5 flex items-center gap-1 truncate font-poppins text-[11px] text-zinc-500"><MapPin className="h-3 w-3 shrink-0 text-[#FF6B00]" />{stall.counterLocation}</p>}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {cats.slice(0, 3).map((c) => <span key={c} className="rounded-md bg-orange-50 px-1.5 py-0.5 font-poppins text-[10px] font-semibold text-[#FF6B00]">{catLabel(c)}</span>)}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-300" />
    </Link>
  );
}

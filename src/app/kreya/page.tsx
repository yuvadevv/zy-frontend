'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search, Store } from 'lucide-react';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { gradientFor, rupees } from '@/features/kreya/services/kreyaApi';
import { useGuestKreya } from '@/features/kreya-guest/hooks';
import { GuestDishRow } from '@/features/kreya-guest/components/GuestDishRow';

export default function GuestKreyaHome() {
  const { event, stalls, dishes, byStall, loading, error, access, paused, pausedMessage } = useGuestKreya();
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t && !veg) return [];
    return dishes.filter((d) => (!veg || d.dietary === 'veg') && (!t || d.name.toLowerCase().includes(t) || (d.vendorName || '').toLowerCase().includes(t)));
  }, [dishes, q, veg]);
  if (access.locked) return <KreyaComingSoon hideBack openAt={access.openAt} message={access.message} skew={access.skew} mode={access.mode} onUnlock={() => access.refetch()} />;
  return (
    <main className="px-4 pt-4">
      <section className="relative overflow-hidden rounded-3xl bg-[#151515] px-5 py-5 text-white">
        <span className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#FF6B00]/25" />
        <p className="relative text-xs font-semibold text-[#FF8A2B]">RCE presents</p>
        <h1 className="relative text-[32px] font-black leading-tight tracking-tight">{event?.name || "KREYA'27"}</h1>
        <p className="relative text-xs text-white/70">{event?.tagline || 'Fest food stalls'}</p>
        <p className="relative mt-3 text-[13px] font-semibold text-white/90">Pick your food, pay online, show the 6-digit code at the stall. No app needed.</p>
      </section>
      {paused && <div className="mt-3 rounded-2xl bg-zinc-100 px-4 py-3 text-xs font-semibold text-zinc-700">{pausedMessage}</div>}

      <div className="mt-4 flex gap-2">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes or stalls" className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#FF6B00]" /></div>
        <button onClick={() => setVeg((v) => !v)} className={`rounded-xl border px-4 text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-[#151515]'}`}>Veg</button>
      </div>

      {hits.length > 0 || q.trim() || veg ? (
        <section className="mt-4 rounded-2xl border border-zinc-100 bg-white px-3">
          {hits.length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No dishes match</p> : hits.map((d) => <GuestDishRow key={d.id} product={d} paused={paused} />)}
        </section>
      ) : (
        <section className="mt-5">
          <h2 className="text-base font-black text-[#151515]">All stalls {stalls.length ? <span className="text-xs font-semibold text-zinc-400">({stalls.length})</span> : null}</h2>
          {loading ? <p className="py-10 text-center text-sm text-zinc-500">Loading stalls…</p> : error ? <p className="py-10 text-center text-sm text-zinc-500">Could not load the stalls. Check your internet and refresh.</p> : stalls.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">No stalls yet. Please check back soon.</p> : (
            <div className="mt-3 grid gap-3">
              {stalls.map((s) => {
                const menu = byStall[s.id] || [];
                const cheapest = menu.length ? Math.min(...menu.map((d) => d.price)) : undefined;
                const hero = s.bannerUrl || s.logoUrl || menu[0]?.image;
                const open = s.isAcceptingOrders && s.isOpenNow !== false;
                return (
                  <Link key={s.id} href={`/kreya/${s.id}`} className={`flex gap-3 rounded-2xl border border-zinc-100 bg-white p-3 shadow-sm active:scale-[0.99] ${open ? '' : 'opacity-60'}`}>
                    <div className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br ${gradientFor(s.id)}`}>{/* eslint-disable-next-line @next/next/no-img-element */}{hero ? <img src={hero} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Store className="m-6 h-8 w-8 text-white/80" />}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-black text-[#151515]">{s.stallCode ? <span className="text-[#FF6B00]">{s.stallCode} · </span> : null}{s.name}</p>
                      <p className="truncate text-xs text-zinc-500">{s.tagline || s.cuisine || 'Food stall'}</p>
                      <p className="mt-1 text-[11px] font-semibold text-zinc-600">{menu.length} dishes{cheapest !== undefined ? ` · from ${rupees(cheapest)}` : ''}</p>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${open ? 'bg-green-100 text-green-800' : 'bg-zinc-200 text-zinc-600'}`}>{open ? 'Taking orders' : 'Closed now'}</span>
                    </div>
                    <ChevronRight className="my-auto h-4 w-4 text-zinc-400" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

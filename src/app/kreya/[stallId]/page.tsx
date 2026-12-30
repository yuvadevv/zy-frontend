'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, MapPin, Megaphone, Search, Store } from 'lucide-react';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { catLabel } from '@/features/kreya/hooks';
import { gradientFor } from '@/features/kreya/services/kreyaApi';
import { useGuestKreya } from '@/features/kreya-guest/hooks';
import { GuestDishRow } from '@/features/kreya-guest/components/GuestDishRow';
import { autoPicks } from '@/features/kreya/autoPicks';

export default function GuestStallPage() {
  const { stallId = '' } = useParams<{ stallId: string }>();
  const { event, stalls, byStall, loading, access, paused, pausedMessage } = useGuestKreya();
  const stall = stalls.find((s) => s.id === stallId);
  const menu = byStall[stallId] || [];
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const groups = useMemo(() => {
    const m = new Map<string, typeof menu>();
    menu.filter((d) => (!veg || d.dietary === 'veg') && (!q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()))).forEach((d) => m.set(d.categoryId, [...(m.get(d.categoryId) || []), d]));
    return [...m.entries()];
  }, [menu, q, veg]);
  const picks = useMemo(() => autoPicks(veg ? menu.filter((d) => d.dietary === 'veg') : menu, event?.home?.underPrice ?? 99), [menu, veg, event]);
  if (access.locked) return <KreyaComingSoon hideBack openAt={access.openAt} message={access.message} skew={access.skew} mode={access.mode} onUnlock={() => access.refetch()} />;
  if (!loading && !stall) return (
    <main className="px-4 py-16 text-center"><Store className="mx-auto h-10 w-10 text-zinc-300" /><p className="mt-3 text-base font-bold text-[#151515]">This stall isn&apos;t available</p><Link href="/kreya" className="mt-3 inline-block text-sm font-black text-[#FF6B00]">See all stalls</Link></main>
  );
  const open = !!stall && stall.isAcceptingOrders && stall.isOpenNow !== false;
  const hero = stall?.bannerUrl || stall?.logoUrl || menu[0]?.image;
  return (
    <main>
      <div className={`relative h-40 overflow-hidden bg-gradient-to-br ${gradientFor(stallId)}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hero && <img src={hero} alt="" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <Link href="/kreya" aria-label="All stalls" className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white"><ArrowLeft className="h-4 w-4" /></Link>
      </div>
      <div className="relative -mt-8 px-4">
        <div className="rounded-2xl border border-zinc-100 bg-white p-4 shadow-md">
          <h1 className="truncate text-xl font-black text-[#151515]">{stall?.name || ' '}</h1>
          <p className="text-xs text-zinc-500">{stall?.stallCode ? <b className="text-[#FF6B00]">Stall {stall.stallCode} · </b> : null}{stall?.tagline || stall?.cuisine || "KREYA'27 food stall"}</p>
          <div className="mt-3 grid grid-cols-3 divide-x divide-zinc-100 text-center">
            <div className="px-1"><Clock className="mx-auto h-4 w-4 text-[#FF6B00]" /><p className="mt-1 text-[11px] font-bold text-[#151515]">10–20 mins</p></div>
            <div className="px-1"><span className={`mx-auto block h-4 w-4 rounded-full ${open ? 'bg-green-500' : 'bg-zinc-300'}`} /><p className="mt-1 text-[11px] font-bold text-[#151515]">{open ? 'Taking orders' : 'Closed'}</p></div>
            <div className="px-1"><MapPin className="mx-auto h-4 w-4 text-[#FF6B00]" /><p className="mt-1 truncate text-[11px] font-bold text-[#151515]">{stall?.counterLocation || 'On campus'}</p></div>
          </div>
        </div>
        {stall?.announcement && <div className="mt-3 flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-[#151515]"><Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B00]" />{stall.announcement}</div>}
        {!open && stall && <div className="mt-3 rounded-2xl bg-zinc-100 px-3.5 py-2.5 text-xs font-semibold text-zinc-700">This stall isn&apos;t taking orders right now. You can still browse the menu.</div>}
        {paused && <div className="mt-3 rounded-2xl bg-zinc-100 px-3.5 py-2.5 text-xs font-semibold text-zinc-700">{pausedMessage}</div>}
        <div className="mt-3 flex gap-2">
          <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this menu" className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#FF6B00]" /></div>
          <button onClick={() => setVeg((v) => !v)} className={`rounded-xl border px-4 text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-[#151515]'}`}>Veg</button>
        </div>
        {!loading && !q.trim() && (picks.top.length > 0 || picks.under.length > 0) && (
          <div className="mt-4 space-y-4">
            {picks.top.length > 0 && <section><h2 className="text-base font-black text-[#151515]">Top items 🔥 <span className="text-xs font-semibold text-zinc-400">most ordered here</span></h2><div className="mt-1 rounded-2xl border border-orange-100 bg-orange-50/40 px-3">{picks.top.map((d) => <GuestDishRow key={'t' + d.id} product={d} paused={paused || !open} />)}</div></section>}
            {picks.under.length > 0 && <section><h2 className="text-base font-black text-[#151515]">Under ₹{picks.underPrice} <span className="text-xs font-semibold text-zinc-400">big taste, small price</span></h2><div className="mt-1 rounded-2xl border border-zinc-100 bg-white px-3">{picks.under.map((d) => <GuestDishRow key={'u' + d.id} product={d} paused={paused || !open} />)}</div></section>}
          </div>
        )}
        {loading ? <p className="py-10 text-center text-sm text-zinc-500">Loading menu…</p> : groups.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">{menu.length ? 'No dishes match' : "This stall hasn't added its menu yet"}</p> : groups.map(([cat, list]) => (
          <section key={cat} className="mt-4"><h2 className="text-base font-black text-[#151515]">{catLabel(cat)} <span className="text-xs font-semibold text-zinc-400">({list.length})</span></h2>
            <div className="mt-1 rounded-2xl border border-zinc-100 bg-white px-3">{list.map((d) => <GuestDishRow key={d.id} product={d} paused={paused || !open} />)}</div></section>
        ))}
        <Link href="/kreya" className="mt-6 block text-center text-sm font-black text-[#FF6B00]">Browse other stalls</Link>
      </div>
    </main>
  );
}

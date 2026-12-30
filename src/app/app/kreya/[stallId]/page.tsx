'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Clock, Info, MapPin, Megaphone, Search, Star, Store } from 'lucide-react';
import { useKreyaAccess } from '@/features/kreya/hooks';
import { useKreya, catLabel } from '@/features/kreya/hooks';
import { gradientFor } from '@/features/kreya/services/kreyaApi';
import { KreyaDishRow } from '@/features/kreya/components/KreyaDishRow';
import { autoPicks } from '@/features/kreya/autoPicks';
import { FoodFloatingCartBar } from '@/features/food/components/FoodFloatingCartBar';
import { ActiveFoodOrdersStrip } from '@/features/food/components/ActiveFoodOrdersStrip';

export default function KreyaStallPage() {
  const { stallId = '' } = useParams<{ stallId: string }>();
  const router = useRouter();
  const acc = useKreyaAccess();
  useEffect(() => { if (!acc.loading && acc.locked) router.replace('/app/kreya'); }, [acc.loading, acc.locked, router]);
  const { event, stalls, byStall, stallsLoading } = useKreya();
  const stall = stalls.find((s) => s.id === stallId);
  const menu = byStall[stallId] || [];
  const [tab, setTab] = useState<'menu' | 'about' | 'reviews'>('menu');
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const groups = useMemo(() => {
    const m = new Map<string, typeof menu>();
    menu.filter((d) => (!veg || d.dietary === 'veg') && (!q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()))).forEach((d) => m.set(d.categoryId, [...(m.get(d.categoryId) || []), d]));
    return [...m.entries()];
  }, [menu, q, veg]);
  const picks = useMemo(() => autoPicks(veg ? menu.filter((d) => d.dietary === 'veg') : menu, event?.home?.underPrice ?? 99), [menu, veg, event]);
  const open = !!stall && stall.isAcceptingOrders && stall.isOpenNow !== false;

  if (!stallsLoading && !stall) return (
    <main className="mx-auto max-w-md px-4 py-16 text-center"><Store className="mx-auto h-10 w-10 text-zinc-300" /><p className="mt-3 font-poppins text-base font-bold text-[#151515]">This stall isn&apos;t available</p><Link href="/app/kreya" className="mt-3 inline-block font-poppins text-sm font-bold text-[#FF6B00] underline">Back to KREYA&apos;27</Link></main>
  );
  const hero = stall?.bannerUrl || stall?.logoUrl || menu[0]?.image;
  return (
    <div className="mx-auto w-full max-w-3xl pb-32">
      <div className={`relative z-0 h-44 overflow-hidden rounded-3xl bg-gradient-to-br ${gradientFor(stallId)}`}>
        {hero && /* eslint-disable-next-line @next/next/no-img-element */ <img src={hero} alt="" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <Link href="/app/kreya/zone/all?view=stalls" aria-label="Back to stalls" className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"><ArrowLeft className="h-4 w-4" /></Link>
      </div>

      <div className="relative z-10 -mt-8 px-2">
        <div className="relative z-10 rounded-2xl border border-zinc-100 bg-white p-4 shadow-md">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0"><h1 className="truncate font-poppins text-xl font-black text-[#151515]">{stall?.name || ' '}</h1>
              <p className="font-poppins text-xs text-zinc-500">{stall?.stallCode ? <b className="text-[#FF6B00]">Stall {stall.stallCode} · </b> : null}{stall?.tagline || stall?.cuisine || "KREYA'27 food stall"}</p></div>
            {stall?.rating ? <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#151515] px-2 py-1 font-poppins text-xs font-black text-white"><Star className="h-3 w-3 fill-[#FF6B00] text-[#FF6B00]" />{stall.rating}</span> : <span className="shrink-0 rounded-lg bg-orange-50 px-2 py-1 font-poppins text-xs font-black text-[#FF6B00]">New</span>}
          </div>
          <div className="mt-3 grid grid-cols-3 divide-x divide-zinc-100 text-center">
            <div className="px-1"><Clock className="mx-auto h-4 w-4 text-[#FF6B00]" /><p className="mt-1 font-poppins text-[11px] font-bold text-[#151515]">10–20 mins</p></div>
            <div className="px-1"><span className={`mx-auto block h-4 w-4 rounded-full ${open ? 'bg-[#FF6B00]' : 'bg-zinc-300'}`} /><p className="mt-1 font-poppins text-[11px] font-bold text-[#151515]">{open ? 'Open' : 'Closed'}</p></div>
            <div className="px-1"><MapPin className="mx-auto h-4 w-4 text-[#FF6B00]" /><p className="mt-1 truncate font-poppins text-[11px] font-bold text-[#151515]">{stall?.counterLocation || 'On campus'}</p></div>
          </div>
          <div className="mt-3 grid grid-cols-3 rounded-xl bg-zinc-100 p-1">
            {(['menu', 'about', 'reviews'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-lg py-2 font-poppins text-xs font-extrabold capitalize ${tab === t ? 'bg-[#FF6B00] text-white' : 'text-zinc-600'}`}>{t}</button>)}
          </div>
        </div>

        {stall?.announcement && <div className="mt-3 flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 font-poppins text-xs font-semibold text-[#151515]"><Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B00]" />{stall.announcement}</div>}
        {!open && stall && <div className="mt-3 rounded-2xl bg-zinc-100 px-3.5 py-2.5 font-poppins text-xs font-semibold text-zinc-700">This stall isn&apos;t taking orders right now. You can still browse the menu.</div>}
        <div className="mt-3"><ActiveFoodOrdersStrip /></div>

        {tab === 'menu' && (
          <div className="mt-3">
            <div className="flex gap-2">
              <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search in menu" aria-label="Search menu" className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 font-poppins text-sm outline-none focus:border-[#FF6B00]" /></div>
              <button onClick={() => setVeg((v) => !v)} className={`rounded-xl border px-4 font-poppins text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-zinc-700'}`}>Veg</button>
            </div>
            {!q.trim() && (picks.top.length > 0 || picks.under.length > 0) && (
              <div className="mt-4 space-y-4">
                {picks.top.length > 0 && <section><h2 className="font-poppins text-base font-black text-[#151515]">Top items 🔥 <span className="text-xs font-semibold text-zinc-400">most ordered here</span></h2><div className="mt-1 rounded-2xl border border-orange-100 bg-orange-50/40 px-3">{picks.top.map((d) => <KreyaDishRow key={'t' + d.id} product={d} />)}</div></section>}
                {picks.under.length > 0 && <section><h2 className="font-poppins text-base font-black text-[#151515]">Under ₹{picks.underPrice} <span className="text-xs font-semibold text-zinc-400">big taste, small price</span></h2><div className="mt-1 rounded-2xl border border-zinc-100 bg-white px-3">{picks.under.map((d) => <KreyaDishRow key={'u' + d.id} product={d} />)}</div></section>}
              </div>
            )}
            {groups.length === 0 ? <p className="py-10 text-center font-poppins text-sm text-zinc-500">{menu.length ? 'No dishes match' : "This stall hasn't added its menu yet"}</p> : groups.map(([cat, list]) => (
              <section key={cat} className="mt-4"><h2 className="font-poppins text-base font-black text-[#151515]">{catLabel(cat)} <span className="text-xs font-semibold text-zinc-400">({list.length})</span></h2>
                <div className="mt-1 rounded-2xl border border-zinc-100 bg-white px-3">{list.map((d) => <KreyaDishRow key={d.id} product={d} />)}</div></section>
            ))}
          </div>
        )}
        {tab === 'about' && (
          <div className="mt-3 space-y-2 rounded-2xl border border-zinc-100 bg-white p-4 font-poppins text-sm text-[#151515]">
            <p className="flex gap-2"><Info className="h-4 w-4 shrink-0 text-[#FF6B00]" />{stall?.tagline || 'A KREYA\'27 food stall run by RCE fest volunteers.'}</p>
            <p className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-[#FF6B00]" />{stall?.counterLocation || 'On campus'}</p>
            <p className="flex gap-2"><Clock className="h-4 w-4 shrink-0 text-[#FF6B00]" />{stall?.openingHours || 'During fest hours'}</p>
            <p className="text-xs text-zinc-500">Order here, pay online, then show your 6-digit code at the stall to collect.</p>
          </div>
        )}
        {tab === 'reviews' && (
          <div className="mt-3 rounded-2xl border border-zinc-100 bg-white p-6 text-center font-poppins">
            {stall?.rating ? <><p className="text-4xl font-black text-[#151515]">{stall.rating}</p><p className="mt-1 text-xs text-zinc-500">{stall.ratingCount} ratings from students</p></> : <p className="text-sm font-semibold text-zinc-600">No ratings yet — order and be the first to rate!</p>}
          </div>
        )}
      </div>
      <FoodFloatingCartBar />
    </div>
  );
}

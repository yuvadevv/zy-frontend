'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Search, SearchX, Store } from 'lucide-react';
import { useKreyaAccess } from '@/features/kreya/hooks';
import { useKreya, catLabel } from '@/features/kreya/hooks';
import { KreyaStallBigCard } from '@/features/kreya/components/KreyaStallBigCard';
import { KreyaDishGrid } from '@/features/kreya/components/KreyaDishGrid';
import { KreyaDishRow } from '@/features/kreya/components/KreyaDishRow';
import { FoodFloatingCartBar } from '@/features/food/components/FoodFloatingCartBar';

function Zone() {
  const { category = 'all' } = useParams<{ category: string }>();
  const view = useSearchParams().get('view');
  const router = useRouter();
  const acc = useKreyaAccess();
  useEffect(() => { if (!acc.loading && acc.locked) router.replace('/app/kreya'); }, [acc.loading, acc.locked, router]);
  const { stalls, dishes, categories, byStall, stallCats, stallsLoading } = useKreya();
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const term = q.trim().toLowerCase();
  const all = category === 'all';
  const showTiles = all && view !== 'stalls' && !term && !veg;

  const matchedStalls = useMemo(() => stalls.filter((s) => {
    if (!all && !(byStall[s.id] || []).some((d) => d.categoryId === category)) return false;
    if (veg && !(byStall[s.id] || []).some((d) => d.dietary === 'veg')) return false;
    return !term || s.name.toLowerCase().includes(term) || (s.cuisine || '').toLowerCase().includes(term) || (byStall[s.id] || []).some((d) => d.name.toLowerCase().includes(term));
  }), [stalls, byStall, all, category, term, veg]);
  const matchedDishes = useMemo(() => ((term || !all || veg) ? dishes.filter((d) => d.isAvailable !== false && (all || d.categoryId === category) && (!veg || d.dietary === 'veg') && (!term || d.name.toLowerCase().includes(term))) : []), [dishes, term, all, category, veg]);

  return (
    <div className="mx-auto w-full max-w-3xl pb-32">
      <header className="rounded-3xl bg-[#151515] px-5 pb-5 pt-4 text-white">
        <h1 className="font-poppins text-xl font-black">{all ? (view === 'stalls' ? 'All stalls' : 'Food Zone') : catLabel(category)}</h1>
        <p className="font-poppins text-xs text-white/65">{all ? 'Discover food stalls at KREYA\'27' : `${matchedStalls.length} stalls serving ${catLabel(category).toLowerCase()}`}</p>
        <div className="relative mt-3"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search dishes or stalls" aria-label="Search" className="w-full rounded-2xl bg-white py-3 pl-10 pr-4 font-poppins text-sm text-[#151515] outline-none" /></div>
      </header>

      <div className="space-y-4 pt-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button onClick={() => setVeg((v) => !v)} className={`shrink-0 rounded-full border px-3.5 py-1.5 font-poppins text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-zinc-700'}`}>Veg</button>
          <Link href="/app/kreya/zone/all" className={`shrink-0 rounded-full border px-3.5 py-1.5 font-poppins text-xs font-bold ${all ? 'border-[#FF6B00] bg-[#FF6B00] text-white' : 'border-zinc-200 bg-white text-zinc-700'}`}>All</Link>
          {categories.map((c) => <Link key={c.id} href={`/app/kreya/zone/${c.id}`} className={`shrink-0 rounded-full border px-3.5 py-1.5 font-poppins text-xs font-bold ${category === c.id ? 'border-[#FF6B00] bg-[#FF6B00] text-white' : 'border-zinc-200 bg-white text-zinc-700'}`}>{catLabel(c.id)} ({c.stallIds.size})</Link>)}
        </div>

        {showTiles && (
          <div className="grid grid-cols-2 gap-3">
            {categories.map((c) => (
              <Link key={c.id} href={`/app/kreya/zone/${c.id}`} className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm active:scale-[0.98]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt="" loading="lazy" className="h-28 w-full object-cover" />
                <div className="flex items-center justify-between p-3"><div><p className="font-poppins text-sm font-extrabold text-[#151515]">{catLabel(c.id)}</p><p className="font-poppins text-[11px] text-zinc-500">Stalls ({c.stallIds.size})</p></div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF6B00] text-white"><ArrowRight className="h-3.5 w-3.5" /></span></div>
              </Link>
            ))}
          </div>
        )}

        {matchedDishes.length > 0 && <section><h2 className="mb-3 font-poppins text-lg font-black text-[#151515]">Dishes <span className="text-sm text-zinc-400">({matchedDishes.length})</span></h2><KreyaDishGrid items={matchedDishes} limit={6} /></section>}

        {(!showTiles || view === 'stalls') && (
          <section className="space-y-3.5">
            <h2 className="font-poppins text-lg font-black text-[#151515]">Stalls <span className="text-sm text-zinc-400">({matchedStalls.length})</span></h2>
            {stallsLoading ? [0, 1, 2].map((k) => <div key={k} className="h-24 animate-pulse rounded-2xl bg-zinc-100" />)
              : matchedStalls.length === 0 ? <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center"><SearchX className="mx-auto h-8 w-8 text-zinc-300" /><p className="mt-2 font-poppins text-sm font-semibold text-zinc-600">No stalls found</p></div>
              : matchedStalls.map((s) => <KreyaStallBigCard key={s.id} stall={s} cats={stallCats(s.id)} dishCount={(byStall[s.id] || []).length} minPrice={(byStall[s.id] || []).length ? Math.min(...(byStall[s.id] || []).map((d) => d.price)) : undefined} />)}
          </section>
        )}
        {showTiles && categories.length === 0 && <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center"><Store className="mx-auto h-8 w-8 text-zinc-300" /><p className="mt-2 font-poppins text-sm font-semibold text-zinc-600">Menus will appear once stalls add dishes</p></div>}
      </div>
      <FoodFloatingCartBar />
    </div>
  );
}
export default function KreyaZonePage() { return <Suspense fallback={<main className="min-h-[60vh]" />}><Zone /></Suspense>; }

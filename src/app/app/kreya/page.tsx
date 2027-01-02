'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Megaphone, Search, Store } from 'lucide-react';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { KreyaHomeBanner } from '@/features/kreya/components/KreyaHomeBanner';
import { KreyaBannerCarousel } from '@/features/kreya/components/KreyaBannerCarousel';
import { CouponChips } from '@/features/kreya/components/CouponChips';
import { KreyaStallBigCard } from '@/features/kreya/components/KreyaStallBigCard';
import { KreyaDishGrid } from '@/features/kreya/components/KreyaDishGrid';
import { balancedCategories } from '@/features/kreya/balanced';
import { useKreya, useKreyaAccess, catLabel } from '@/features/kreya/hooks';
import { FoodFloatingCartBar } from '@/features/food/components/FoodFloatingCartBar';
import { ActiveFoodOrdersStrip } from '@/features/food/components/ActiveFoodOrdersStrip';
import { OrdersPausedBanner } from '@/features/bootstrap/components/OrdersPausedBanner';
import { useIsFaculty } from '@/features/faculty/useIsFaculty';

/** Same layout as the visitor (QR) page: banner, search, category circles, dishes by category, then all stalls. */
function KreyaHome() {
  const isFaculty = useIsFaculty();
  const { event, stalls, dishes, stallsLoading, byStall } = useKreya();
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const searching = q.trim().length > 0 || veg;
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return dishes.filter((d) => (!veg || d.dietary === 'veg') && (!t || d.name.toLowerCase().includes(t) || (d.vendorName || '').toLowerCase().includes(t)));
  }, [dishes, q, veg]);
  const blocks = useMemo(() => balancedCategories(dishes), [dishes]);
  const openStalls = stalls.filter((s) => s.isAcceptingOrders && s.isOpenNow !== false).length;
  const cheapest = (id: string) => { const p = (byStall[id] || []).map((d) => d.price); return p.length ? Math.min(...p) : undefined; };
  const catsOf = (id: string) => [...new Set((byStall[id] || []).map((d) => d.categoryId))];
  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-32 pt-1">
      <KreyaHomeBanner tagline={event?.tagline} festDays={event?.festDays || []} totals={openStalls > 0 ? { openStalls, orders: 0, foodies: 0 } : null} orderHref="#stalls" stallsHref="#stalls" hideCounts />
      <OrdersPausedBanner scope="kreya" />
      {isFaculty && <div className="flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 font-poppins text-xs font-semibold text-violet-900"><span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-black text-white">FACULTY</span>You can order for yourself or your attender.</div>}
      <KreyaBannerCarousel banners={event?.banners || []} />
      <button type="button" onClick={() => document.getElementById('stalls')?.scrollIntoView({ behavior: 'smooth' })} className="flex w-full items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 py-3 active:scale-[0.99]">
        <span className="flex items-center gap-2 font-poppins text-sm font-black text-[#151515]"><Store className="h-4 w-4 text-[#FF6B00]" />View all stalls{stalls.length ? <span className="text-xs font-semibold text-zinc-400">({stalls.length})</span> : null}</span>
        <ArrowRight className="h-4 w-4 text-[#FF6B00]" />
      </button>
      {event?.notice && <div className="flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 font-poppins text-xs font-semibold text-[#151515]"><Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B00]" />{event.notice}</div>}
      <CouponChips stallIds={stalls.map((s) => s.id)} />
      <ActiveFoodOrdersStrip kreyaOnly />

      <div className="flex gap-2">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes or stalls" className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 font-poppins text-sm outline-none focus:border-[#FF6B00]" /></div>
        <button onClick={() => setVeg((v) => !v)} className={`rounded-xl border px-4 font-poppins text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-[#151515]'}`}>Veg</button>
      </div>

      {blocks.length > 0 && !searching && (
        <div className="grid grid-cols-4 gap-x-2 gap-y-3">
          {blocks.map((b) => (
            <a key={b.id} href={`#cat-${b.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`cat-${b.id}`)?.scrollIntoView({ behavior: 'smooth' }); }} className="flex flex-col items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.items[0]?.image} alt="" loading="lazy" className="aspect-square w-full max-w-[56px] rounded-full border-2 border-orange-100 object-cover" />
              <span className="text-center font-poppins text-[10.5px] font-bold leading-tight text-[#151515]">{catLabel(b.id)}</span>
            </a>
          ))}
        </div>
      )}

      {searching ? (
        <section>{hits.length === 0 ? <p className="py-8 text-center font-poppins text-sm text-zinc-500">No dishes match</p> : <KreyaDishGrid items={hits} limit={100} />}</section>
      ) : (
        <>
          {blocks.map((b) => (
            <section key={b.id} id={`cat-${b.id}`} className="scroll-mt-16">
              <h2 className="mb-2 flex items-baseline gap-1.5 font-poppins text-lg font-black text-[#151515]">{catLabel(b.id)} <span className="text-xs font-semibold text-zinc-400">({b.items.length})</span></h2>
              <KreyaDishGrid items={b.items} limit={4} />
            </section>
          ))}
          <section id="stalls" className="scroll-mt-16">
            <h2 className="mb-0.5 font-poppins text-lg font-black text-[#151515]">All stalls {stalls.length ? <span className="text-sm font-semibold text-zinc-400">({stalls.length})</span> : null}</h2>
            <p className="mb-3 font-poppins text-xs text-zinc-500">Pick a stall, order, pay online and show your 6-digit code.</p>
            {stallsLoading ? <p className="py-10 text-center font-poppins text-sm text-zinc-500">Loading stalls…</p> : stalls.length === 0 ? (
              <div className="py-12 text-center"><Store className="mx-auto h-10 w-10 text-zinc-300" /><p className="mt-2 font-poppins text-sm text-zinc-500">Stalls will appear here soon.</p></div>
            ) : (
              <div className="space-y-3.5">{stalls.map((s) => <KreyaStallBigCard key={s.id} stall={s} cats={catsOf(s.id)} dishCount={(byStall[s.id] || []).length} minPrice={cheapest(s.id)} />)}</div>
            )}
          </section>
        </>
      )}
      <FoodFloatingCartBar />
    </div>
  );
}

export default function KreyaPage() {
  const acc = useKreyaAccess();
  if (acc.loading) return <main className="min-h-[60vh]" />;
  return acc.locked ? <KreyaComingSoon openAt={acc.openAt} message={acc.message} skew={acc.skew} mode={acc.mode} onUnlock={() => acc.refetch()} /> : <KreyaHome />;
}

'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Megaphone, Search, Store } from 'lucide-react';
import { KreyaBannerCarousel } from '@/features/kreya/components/KreyaBannerCarousel';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { KreyaHomeBanner } from '@/features/kreya/components/KreyaHomeBanner';
import { CouponChips } from '@/features/kreya/components/CouponChips';
import { guestApi } from '@/features/kreya-guest/api';
import { KreyaStallBigCard } from '@/features/kreya/components/KreyaStallBigCard';
import { useGuestKreya } from '@/features/kreya-guest/hooks';
import { GuestDishGrid } from '@/features/kreya-guest/components/GuestDishCard';
import { balancedCategories } from '@/features/kreya/balanced';
import { catLabel } from '@/features/kreya/hooks';

/** Banners made for the app point into /app/kreya; visitors stay on the visitor pages. */
const guestLink = (link: string) => {
  if (link.includes('#')) return link;
  const z = link.match(/\/zone\/([^/?#]+)/);
  if (z) return z[1] === 'all' ? '#stalls' : `#cat-${z[1]}`;
  const st = link.match(/^\/app\/kreya\/([^/?#]+)$/);
  if (st) return `/kreya/${st[1]}`;
  return '#stalls';
};

export default function GuestKreyaHome() {
  const { event, stalls, dishes, byStall, loading, error, access, paused, pausedMessage } = useGuestKreya();
  const [q, setQ] = useState('');
  const [veg, setVeg] = useState(false);
  const searching = q.trim().length > 0 || veg;
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return dishes.filter((d) => (!veg || d.dietary === 'veg') && (!t || d.name.toLowerCase().includes(t) || (d.vendorName || '').toLowerCase().includes(t)));
  }, [dishes, q, veg]);
  const blocks = useMemo(() => balancedCategories(dishes), [dishes]);
  if (access.locked) return <KreyaComingSoon hideBack openAt={access.openAt} message={access.message} skew={access.skew} mode={access.mode} onUnlock={() => access.refetch()} />;
  const openStalls = stalls.filter((s) => s.isAcceptingOrders && s.isOpenNow !== false).length;
  return (
    <main className="space-y-5 px-4 pt-4">
      <KreyaHomeBanner tagline={event?.tagline} festDays={event?.festDays || []} totals={openStalls > 0 ? { openStalls, orders: 0, foodies: 0 } : null} orderHref="#stalls" stallsHref="#stalls" hideCounts />
      <KreyaBannerCarousel banners={event?.banners || []} mapLink={guestLink} />
      <button type="button" onClick={() => document.getElementById('stalls')?.scrollIntoView({ behavior: 'smooth' })} className="flex w-full items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 py-3 active:scale-[0.99]">
        <span className="flex items-center gap-2 font-poppins text-sm font-black text-[#151515]"><Store className="h-4 w-4 text-[#FF6B00]" />View all stalls{stalls.length ? <span className="text-xs font-semibold text-zinc-400">({stalls.length})</span> : null}</span>
        <ArrowRight className="h-4 w-4 text-[#FF6B00]" />
      </button>
      {event?.notice && <div className="flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-[#151515]"><Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B00]" />{event.notice}</div>}
      <CouponChips stallIds={stalls.map((s) => s.id)} load={guestApi.coupons} base="/kreya" />
      {paused && <div className="rounded-2xl bg-zinc-100 px-4 py-3 text-xs font-semibold text-zinc-700">{pausedMessage}</div>}

      <div className="flex gap-2">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes or stalls" className="w-full rounded-xl border border-zinc-200 bg-white py-3 pl-9 pr-3 text-sm text-[#151515] outline-none focus:border-[#FF6B00]" /></div>
        <button onClick={() => setVeg((v) => !v)} className={`rounded-xl border px-4 text-xs font-bold ${veg ? 'border-[#151515] bg-[#151515] text-white' : 'border-zinc-200 bg-white text-[#151515]'}`}>Veg</button>
      </div>

      {blocks.length > 0 && !searching && (
        <div className="grid grid-cols-4 gap-x-2 gap-y-3">
          {blocks.map((b) => (
            <a key={b.id} href={`#cat-${b.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`cat-${b.id}`)?.scrollIntoView({ behavior: 'smooth' }); }} className="flex flex-col items-center gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.items[0]?.image} alt="" loading="lazy" className="aspect-square w-full max-w-[56px] rounded-full border-2 border-orange-100 object-cover" />
              <span className="text-center text-[10.5px] font-bold leading-tight text-[#151515]">{catLabel(b.id)}</span>
            </a>
          ))}
        </div>
      )}

      {searching ? (
        <section>
          {hits.length === 0 ? <p className="py-8 text-center text-sm text-zinc-500">No dishes match</p> : <GuestDishGrid items={hits} paused={paused} />}
        </section>
      ) : (
        <>
          {blocks.map((b) => (
            <section key={b.id} id={`cat-${b.id}`} className="scroll-mt-16">
              <h2 className="mb-2 flex items-baseline gap-1.5 text-lg font-black text-[#151515]">{catLabel(b.id)} <span className="text-xs font-semibold text-zinc-400">({b.items.length})</span></h2>
              <GuestDishGrid items={b.items} paused={paused} limit={4} />
            </section>
          ))}
          <section id="stalls" className="scroll-mt-16">
            <h2 className="mb-0.5 text-lg font-black text-[#151515]">All stalls {stalls.length ? <span className="text-sm font-semibold text-zinc-400">({stalls.length})</span> : null}</h2>
            <p className="mb-3 text-xs text-zinc-500">Pick a stall, order, pay online and show your 6-digit code.</p>
            {loading ? <p className="py-10 text-center text-sm text-zinc-500">Loading stalls…</p> : error ? <p className="py-10 text-center text-sm text-zinc-500">Could not load the stalls. Check your internet and refresh.</p> : stalls.length === 0 ? (
              <div className="py-12 text-center"><Store className="mx-auto h-10 w-10 text-zinc-300" /><p className="mt-2 text-sm text-zinc-500">Stalls will appear here soon.</p></div>
            ) : (
              <div className="space-y-3.5">
                {stalls.map((s) => {
                  const menu = byStall[s.id] || [];
                  const cats = [...new Set(menu.map((d) => d.categoryId))];
                  const cheapest = menu.length ? Math.min(...menu.map((d) => d.price)) : undefined;
                  return <KreyaStallBigCard key={s.id} stall={s} cats={cats} dishCount={menu.length} minPrice={cheapest} href={`/kreya/${s.id}`} />;
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ChevronRight, Flame, Leaf, Package, Sparkles, Timer, Trophy, LayoutGrid, Megaphone, Share2, Store, UtensilsCrossed, Zap } from 'lucide-react';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { KreyaBannerCarousel } from '@/features/kreya/components/KreyaBannerCarousel';
import { KreyaTopFoodies } from '@/features/kreya/components/KreyaTopFoodies';
import { KreyaDishCard } from '@/features/kreya/components/KreyaDishCard';
import { KreyaOffersRail } from '@/features/kreya/components/KreyaOffersRail';
import { KreyaSectionTitle } from '@/features/kreya/components/KreyaSectionTitle';
import { KreyaStallBigCard } from '@/features/kreya/components/KreyaStallBigCard';
import { KreyaDishGrid } from '@/features/kreya/components/KreyaDishGrid';
import { KreyaDishRow } from '@/features/kreya/components/KreyaDishRow';
import { useKreya, useKreyaAccess, catLabel } from '@/features/kreya/hooks';
import { rupees } from '@/features/kreya/services/kreyaApi';
import { FoodFloatingCartBar } from '@/features/food/components/FoodFloatingCartBar';
import { ActiveFoodOrdersStrip } from '@/features/food/components/ActiveFoodOrdersStrip';
import { useRouter } from 'next/navigation';
import { OrdersPausedBanner } from '@/features/bootstrap/components/OrdersPausedBanner';
import { useIsFaculty } from '@/features/faculty/useIsFaculty';

const TILES = [
  { href: '/app/kreya/zone/all', label: 'Food Zone', icon: UtensilsCrossed },
  { href: '/app/kreya/zone/all?view=stalls', label: 'Stalls', icon: Store },
  { href: '#top-foodies', label: 'Top Foodies', icon: Trophy },
  { href: '/app/kreya/zone/all', label: 'All', icon: LayoutGrid },
];

const DEFAULT_ORDER = ['pulse', 'deals', 'combos', 'topfoodies', 'bestsellers', 'scarcity', 'under', 'categories', 'toprated', 'veg', 'catrails', 'trending', 'stalls', 'share', 'cta'].map((id) => ({ id, title: ({ pulse: 'Live', deals: 'Deals', combos: 'Combo deals', topfoodies: 'Top Foodies', bestsellers: 'Bestsellers', scarcity: 'Selling fast', under: 'Student budget', categories: "What's on your mind?", toprated: 'Top rated', veg: 'Pure veg picks', catrails: 'Best in', trending: 'Trending now', stalls: 'All stalls', share: 'Invite your gang', cta: 'Still hungry?' } as Record<string, string>)[id], enabled: true }));

function KreyaHome() {
  const router = useRouter();
  const isFaculty = useIsFaculty();
  const { event, totals, board, stalls, trending, topDishes, dishes, categories, stallsLoading, byStall, stallCats } = useKreya();
  const live = dishes.filter((d) => d.isAvailable !== false && !(typeof d.stock === 'number' && d.stock <= 0));
  const sold = (d: any) => Number(d.soldRecently) || 0;
  const bestsellers = [...live].sort((a, b) => sold(b) - sold(a)).slice(0, 12);
  const cap = event?.home?.underPrice ?? 99;
  const under99 = [...live].filter((d) => d.price <= cap).sort((a, b) => sold(b) - sold(a) || a.price - b.price).slice(0, 12);
  const lowStock = live.filter((d) => typeof d.stock === 'number' && d.stock <= 10).sort((a, b) => (a.stock as number) - (b.stock as number)).slice(0, 12);
  const veg = live.filter((d) => d.dietary === 'veg').sort((a, b) => sold(b) - sold(a)).slice(0, 12);
  const topRated = [...live].filter((d) => (d.rating || 0) >= 4).sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 12);
  const orderedRecently = dishes.reduce((n, d) => n + sold(d), 0);
  const catRails = categories.slice(0, 3).map((c) => ({ id: c.id, items: live.filter((d) => d.categoryId === c.id).sort((a, b) => sold(b) - sold(a)).slice(0, 10) })).filter((r) => r.items.length >= 2);
  const combos = live.filter((d) => d.isCombo).sort((a, b) => (b.comboSavings || 0) - (a.comboSavings || 0));
  const featured = (event?.home?.featuredIds || []).map((id) => live.find((d) => d.id === id)).filter(Boolean) as typeof live;
  const per = event?.home?.perSection ?? 4;
  const cheapest = (id: string) => { const p = (byStall[id] || []).map((d) => d.price); return p.length ? Math.min(...p) : undefined; };
  return (
    <div className="mx-auto w-full max-w-3xl pb-32">
      {/* Dark hero */}
      <header className="relative overflow-hidden rounded-3xl bg-[#151515] px-5 pb-5 pt-5 text-white">
        <span className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#FF6B00]/25" />
        <span className="pointer-events-none absolute -bottom-16 right-16 h-36 w-36 rounded-full bg-[#FF6B00]/15" />
        <p className="relative font-poppins text-xs font-semibold text-[#FF8A2B]">RCE presents</p>
        <h1 className="relative font-poppins text-[34px] font-black leading-tight tracking-tight">{event?.name || "KREYA'27"}</h1>
        <p className="relative font-poppins text-xs text-white/70">{event?.tagline || 'The annual cultural fest'}</p>
        {event && event.festDays.length > 0 && (
          <p className="relative mt-2 inline-flex items-center gap-1.5 font-poppins text-[11px] font-semibold text-white/80">
            <CalendarDays className="h-3.5 w-3.5 text-[#FF6B00]" />
            {event.festDays.map((d) => new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })).join(' · ')}
          </p>
        )}
        {totals && (
          <div className="relative mt-4 flex gap-2">
            {[[totals.openStalls, 'stalls open'], [totals.orders, 'orders'], [totals.foodies, 'foodies']].map(([v, l]) => (
              <span key={String(l)} className="rounded-full bg-white/10 px-3 py-1 font-poppins text-[11px] font-semibold"><b className="text-[#FF8A2B]">{v}</b> {l}</span>
            ))}
          </div>
        )}
      </header>

      <div className="mt-4 space-y-5">
        <OrdersPausedBanner scope="kreya" />
        {isFaculty && <div className="flex items-start gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 font-poppins text-xs font-semibold text-violet-900"><span className="rounded-full bg-violet-600 px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white">Faculty</span><span>Order from your seat. You get a code. Tell it to your attender, or collect it at the stall yourself.</span></div>}
        <KreyaBannerCarousel banners={event?.banners || []} />
        {event?.notice && <div className="flex items-start gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 font-poppins text-xs font-semibold text-[#151515]"><Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B00]" />{event.notice}</div>}

        <div className="grid grid-cols-4 gap-2.5">
          {TILES.map(({ href, label, icon: Icon }) => (
            <button key={label} onClick={() => (href.startsWith('#') ? document.getElementById('top-foodies')?.scrollIntoView({ behavior: 'smooth' }) : router.push(href))}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-100 bg-white py-3 shadow-sm active:scale-95">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B00]"><Icon className="h-5 w-5" /></span>
              <span className="font-poppins text-[11px] font-bold text-[#151515]">{label}</span>
            </button>
          ))}
        </div>

        <ActiveFoodOrdersStrip />

        {(event?.home?.sections?.length ? event.home.sections : DEFAULT_ORDER).filter((sec) => sec.enabled).map((sec) => {
          const T = sec.title;
          switch (sec.id) {
            case 'pulse': return <React.Fragment key={sec.id}>
        {(orderedRecently > 0 || (totals && totals.orders > 0)) && (
                <div className="flex items-center gap-3 rounded-2xl bg-[#151515] px-3.5 py-3 text-white">
                  <span className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF6B00] opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FF6B00]" /></span>
                  <p className="font-poppins text-xs font-semibold leading-snug"><b className="text-[#FF8A2B]">{orderedRecently > 0 ? `${orderedRecently} dishes` : `${totals?.orders} orders`}</b> ordered at KREYA recently. {live.length > 0 ? 'Fresh and hot, grab yours before it sells out.' : ''}</p>
                </div>
              )}

</React.Fragment>;
            case 'deals': return <KreyaOffersRail key={sec.id} stallIds={stalls.map((s) => s.id)} />;
            case 'featured': return featured.length > 0 ? (
              <section key={sec.id}><KreyaSectionTitle title={<span className="inline-flex items-center gap-1.5"><Sparkles className="h-5 w-5 text-[#FF6B00]" />{T}</span>} sub="Hand-picked by the KREYA team" /><KreyaDishGrid items={featured} limit={per} tags={() => 'CHEF PICK'} /></section>) : null;
            case 'combos': return combos.length > 0 ? (
              <section key={sec.id}><KreyaSectionTitle title={<span className="inline-flex items-center gap-1.5"><Package className="h-5 w-5 text-[#FF6B00]" />{T}</span>} sub="Meal + sides together, cheaper than buying one by one" /><KreyaDishGrid items={combos} limit={per} /></section>) : null;
            case 'bestsellers': return bestsellers.some((d) => sold(d) > 0) ? (
              <section key={sec.id}><KreyaSectionTitle title={`${T} 🔥`} sub="What everyone is ordering right now" href="/app/kreya/zone/all" /><KreyaDishGrid items={bestsellers.filter((d) => sold(d) > 0)} limit={per} tags={(_, i) => (i < 3 ? `#${i + 1} BESTSELLER` : 'POPULAR')} /></section>) : null;
            case 'scarcity': return lowStock.length > 0 ? (
              <section key={sec.id} className="rounded-3xl border border-orange-200 bg-orange-50/60 p-3.5"><KreyaSectionTitle title={<span className="inline-flex items-center gap-1.5"><Timer className="h-5 w-5 text-[#FF6B00]" />{T}</span>} sub="Almost gone, order before it's sold out" /><KreyaDishGrid items={lowStock} limit={per} /></section>) : null;
            case 'under': return under99.length > 0 ? (
              <section key={sec.id}><KreyaSectionTitle title={<span className="inline-flex items-center gap-1.5"><Zap className="h-5 w-5 text-[#FF6B00]" />{T} · under {rupees(cap)}</span>} sub="Big taste, small price" /><KreyaDishGrid items={under99} limit={per} /></section>) : null;
            case 'topfoodies': return <div key={sec.id} id="top-foodies"><KreyaTopFoodies board={board} /></div>;
            case 'categories': return categories.length > 0 ? (
              <section key={sec.id}><h2 className="mb-2 font-poppins text-lg font-black text-[#151515]">{T}</h2>
                <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                  {categories.map((c) => (
                    <Link key={c.id} href={`/app/kreya/zone/${c.id}`} className="flex flex-col items-center gap-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.image} alt="" loading="lazy" className="aspect-square w-full max-w-[72px] rounded-full border-2 border-orange-100 object-cover" />
                      <span className="text-center font-poppins text-[11px] font-bold text-[#151515]">{catLabel(c.id)}</span>
                    </Link>
                  ))}
                </div></section>) : null;
            case 'toprated': return topRated.length > 1 ? (
              <section key={sec.id}><KreyaSectionTitle title={`${T} ⭐`} sub="Loved by students" /><KreyaDishGrid items={topRated} limit={per} /></section>) : null;
            case 'veg': return veg.length > 1 ? (
              <section key={sec.id}><KreyaSectionTitle title={<span className="inline-flex items-center gap-1.5"><Leaf className="h-5 w-5 text-[#FF6B00]" />{T}</span>} /><KreyaDishGrid items={veg} limit={per} /></section>) : null;
            case 'catrails': return <React.Fragment key={sec.id}>{catRails.map((r) => (
              <section key={r.id}><KreyaSectionTitle title={`${T} ${catLabel(r.id)}`} href={`/app/kreya/zone/${r.id}`} /><KreyaDishGrid items={r.items} limit={per} /></section>))}</React.Fragment>;
            case 'trending': return trending.length > 0 ? (
              <section key={sec.id}><h2 className="mb-1 font-poppins text-lg font-black text-[#151515]">{T} 🔥</h2><div className="rounded-2xl border border-zinc-100 bg-white px-3">{trending.slice(0, 6).map((d) => <KreyaDishRow key={d.id} product={d} />)}</div></section>) : null;
            case 'stalls': return stalls.length > 0 ? (
              <section key={sec.id}><KreyaSectionTitle title={<>{T} <span className="text-sm text-zinc-400">({stalls.length})</span></>} sub="Order from any stall, pick up when it's ready" href="/app/kreya/zone/all?view=stalls" />
                <div className="space-y-3.5">{stalls.map((s) => <KreyaStallBigCard key={s.id} stall={s} cats={stallCats(s.id)} dishCount={(byStall[s.id] || []).length} minPrice={cheapest(s.id)} />)}</div></section>) : null;
            case 'share': return (
              <button key={sec.id} onClick={() => { const text = `Hungry? Order from ${event?.name || "KREYA'27"} food stalls on BLINTZY, skip the queue 🍕`; const url = typeof window !== 'undefined' ? window.location.origin + '/app/kreya' : ''; if (navigator.share) navigator.share({ title: event?.name, text, url }).catch(() => {}); else window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank'); }}
                className="flex w-full items-center gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-left active:scale-[0.99]"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6B00] text-white"><Share2 className="h-5 w-5" /></span><span className="font-poppins"><b className="block text-sm font-black text-[#151515]">{T}</b><span className="text-[11px] font-semibold text-zinc-600">Order together, pick up together. Share on WhatsApp.</span></span></button>);
            case 'cta': return live.length > 0 ? (
          <Link key={sec.id} href="/app/kreya/zone/all" className="flex items-center justify-between rounded-2xl bg-[#FF6B00] px-4 py-3.5 text-white active:scale-[0.99]">
            <span className="flex items-center gap-2.5"><Flame className="h-6 w-6" /><span className="font-poppins"><b className="block text-sm font-black leading-tight">{T}</b><span className="text-[11px] font-semibold text-white/85">Browse all {live.length} dishes on offer</span></span></span>
            <ArrowRight className="h-5 w-5" />
          </Link>
            ) : null;
            default: return null;
          }
        })}
        {stallsLoading && <div className="flex gap-3">{[0, 1, 2].map((k) => <div key={k} className="h-36 w-40 shrink-0 animate-pulse rounded-2xl bg-zinc-100" />)}</div>}
        {!stallsLoading && dishes.length === 0 && stalls.length === 0 && <p className="py-6 text-center font-poppins text-sm text-zinc-500">Stalls are being set up — check back soon!</p>}
        <p className="pb-2 text-center font-poppins text-[11px] text-zinc-400">Pay online · get a 6-digit code · show it at the stall to collect · from {rupees(1)}</p>
      </div>
      <FoodFloatingCartBar />
    </div>
  );
}

export default function KreyaPage() {
  const acc = useKreyaAccess();
  if (acc.loading) return <main className="min-h-[60vh]" />;
  return acc.locked ? <KreyaComingSoon openAt={acc.openAt} message={acc.message} skew={acc.skew} mode={acc.mode} onUnlock={() => acc.refetch()} /> : <KreyaHome />;
}

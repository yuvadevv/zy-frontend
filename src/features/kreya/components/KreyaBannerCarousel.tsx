'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Flame, Sparkles, Trophy, Zap } from 'lucide-react';
import { KreyaBanner, THEME_GRADIENT } from '../services/kreyaApi';

const DEFAULT_BANNERS: KreyaBanner[] = [
  {
    id: 'bn_zero_queue',
    title: "KREYA'27 is Live — Zero Queue!",
    subtitle: 'Order from the fest ground, flash your 6-digit code & grab',
    image: '/images/banners/kreya_v2_banner_rush.webp',
    link: '/app/kreya/zone/all',
    theme: 'sunset',
  },
  {
    id: 'bn_top_foodies',
    title: 'Climb the Top Foodies Board',
    subtitle: 'Every fest bite counts — claim your spot at the top!',
    image: '/images/banners/kreya_v2_banner_royal.webp',
    link: '/app/kreya#top-foodies',
    theme: 'night',
  },
  {
    id: 'bn_under_99',
    title: 'Student Budget: Under ₹99',
    subtitle: 'Crispy bites, rolls & chillers without breaking the bank',
    image: '/images/banners/kreya_v2_banner_budget.webp',
    link: '/app/kreya/zone/all',
    theme: 'gold',
  },
  {
    id: 'bn_squad_feast',
    title: 'Squad Feast Mode: 6 Stalls Live',
    subtitle: 'Biryanis, pizzas, shakes & desserts — all in one tap',
    image: '/images/banners/kreya_v2_banner_squad.webp',
    link: '/app/kreya/zone/all?view=stalls',
    theme: 'sunset',
  },
];

const SLIDE_META: Record<string, { badge: string; cta: string; badgeCls: string; icon: 'zap' | 'trophy' | 'flame' | 'sparkles' }> = {
  bn_zero_queue: {
    badge: "ZERO QUEUE · KREYA'27",
    cta: 'Skip the Line',
    badgeCls: 'bg-[#FF6B00] text-white',
    icon: 'zap',
  },
  bn_top_foodies: {
    badge: 'FEST LEADERBOARD',
    cta: 'See Rankings',
    badgeCls: 'bg-amber-400 text-zinc-950',
    icon: 'trophy',
  },
  bn_under_99: {
    badge: 'POCKET FRIENDLY',
    cta: 'Grab Under ₹99',
    badgeCls: 'bg-emerald-500 text-white',
    icon: 'flame',
  },
  bn_squad_feast: {
    badge: 'SQUAD SPECIALS',
    cta: 'Explore 6 Stalls',
    badgeCls: 'bg-fuchsia-500 text-white',
    icon: 'sparkles',
  },
};

function BadgeIcon({ kind }: { kind: 'zap' | 'trophy' | 'flame' | 'sparkles' }) {
  if (kind === 'trophy') return <Trophy className="h-2.5 w-2.5" />;
  if (kind === 'flame') return <Flame className="h-2.5 w-2.5 fill-current" />;
  if (kind === 'sparkles') return <Sparkles className="h-2.5 w-2.5 fill-current" />;
  return <Zap className="h-2.5 w-2.5 fill-current" />;
}

export function KreyaBannerCarousel({ banners, mapLink }: { banners: KreyaBanner[]; mapLink?: (link: string) => string }) {
  const list = banners.length ? banners : DEFAULT_BANNERS;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 4500);
    return () => clearInterval(t);
  }, [list.length]);
  const idx = i % list.length;
  return (
    <section aria-label="Fest offers">
      <div className="overflow-hidden rounded-3xl border border-zinc-800/80 bg-[#141414] shadow-[0_8px_24px_rgba(255,107,0,0.18)]">
        <div className="flex items-stretch transition-transform duration-500 ease-out" style={{ transform: `translateX(-${idx * 100}%)` }}>
          {list.map((b, k) => {
            const hasImage = Boolean(b.image);
            const meta = SLIDE_META[b.id] || {
              badge: "KREYA'27 LIVE",
              cta: 'Grab Now',
              badgeCls: 'bg-[#FF6B00] text-white',
              icon: (['zap', 'trophy', 'flame', 'sparkles'] as const)[k % 4],
            };
            const body = (
              <div
                className={`relative flex h-full min-h-[88px] sm:min-h-[104px] flex-col justify-center overflow-hidden px-4 py-2.5 text-white group ${
                  hasImage ? 'bg-[#141414]' : `bg-gradient-to-br ${THEME_GRADIENT[b.theme] || THEME_GRADIENT.sunset}`
                }`}
              >
                {hasImage ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.image.replace(/(kreya_v2_banner_\w+)\.jpg$/, '$1.webp')}
                      alt={b.title}
                      className="absolute inset-0 h-full w-full object-cover object-right sm:object-center opacity-90 group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/95 via-[#121212]/55 to-transparent" />
                  </>
                ) : (
                  <>
                    <span className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15" />
                    <span className="pointer-events-none absolute -bottom-12 right-8 h-28 w-28 rounded-full bg-white/10" />
                  </>
                )}
                <div className="relative z-10 max-w-[70%] sm:max-w-[58%]">
                  <span className={`mb-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-poppins text-[9.5px] font-black uppercase tracking-wider shadow-2xs ${meta.badgeCls}`}>
                    <BadgeIcon kind={meta.icon} />
                    <span>{meta.badge}</span>
                  </span>
                  <h2 className="font-poppins text-base sm:text-xl font-black leading-tight drop-shadow-sm">{b.title}</h2>
                  {b.subtitle && <p className="mt-0.5 line-clamp-1 font-poppins text-[11px] font-medium text-white/90 leading-snug">{b.subtitle}</p>}
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#FF6B00] px-3 py-1 font-poppins text-[10.5px] font-black text-white shadow-sm transition-transform group-hover:translate-x-0.5">
                    <span>{meta.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
            const link = b.link && mapLink ? mapLink(b.link) : b.link;
            const hashPart = link?.includes('#') ? link.split('#')[1] : '';
            return (
              <div key={b.id} className="w-full shrink-0 self-stretch">
                {link ? (
                  hashPart ? (
                    <button
                      type="button"
                      className="block h-full w-full text-left cursor-pointer"
                      onClick={() => document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' })}
                    >
                      {body}
                    </button>
                  ) : (
                    <Link href={link} className="block h-full">
                      {body}
                    </Link>
                  )
                ) : (
                  body
                )}
              </div>
            );
          })}
        </div>
      </div>
      {list.length > 1 && (
        <div className="mt-1.5 flex justify-center gap-1.5">
          {list.map((b, k) => (
            <button
              key={b.id}
              aria-label={`Banner ${k + 1}`}
              onClick={() => setI(k)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${k === idx ? 'w-6 bg-[#FF6B00]' : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ArrowRight, Zap, Flame, Sparkles, Tag } from 'lucide-react';

interface FoodSlide {
  id: string;
  badge: string;
  title: string;
  ctaLabel: string;
  ctaHref?: string;
  image: string;
  badgeClass: string;
  icon: 'zap' | 'flame' | 'tag' | 'sparkles';
}

const FOOD_BANNER_SLIDES: FoodSlide[] = [
  {
    id: 'rce_campus_specials',
    badge: 'RCE Specials',
    title: 'Hot & Fresh Counter Pickup',
    ctaLabel: 'Order Now',
    image: '/images/banners/food_banner_rce_specials.webp',
    badgeClass: 'bg-[#FF6B00] text-white',
    icon: 'zap',
  },
  {
    id: 'rce_chopsticks_live',
    badge: 'Chopsticks · RCE',
    title: 'Biryanis, Noodles & Wok Bowls',
    ctaLabel: 'Explore',
    image: '/images/banners/food_banner_chopsticks.webp',
    badgeClass: 'bg-emerald-500 text-white',
    icon: 'flame',
  },
  {
    id: 'rce_pizzahub_live',
    badge: 'Pizza Hub · RCE',
    title: 'Cheesy Pizzas & Combos',
    ctaLabel: 'Order Pizza',
    image: '/images/banners/food_banner_pizzahub.webp',
    badgeClass: 'bg-amber-400 text-zinc-950',
    icon: 'tag',
  },
  {
    id: 'rce_kreya_stalls_soon',
    badge: "KREYA'27 · RCE",
    title: 'Fest Food Stalls Coming Soon',
    ctaLabel: 'Preview',
    ctaHref: '/app/kreya',
    image: '/images/banners/food_banner_kreya_stalls.webp',
    badgeClass: 'bg-[#FF6B00] text-white',
    icon: 'sparkles',
  },
];

function SlideIcon({ icon }: { icon: FoodSlide['icon'] }) {
  switch (icon) {
    case 'flame':
      return <Flame className="w-2.5 h-2.5 fill-current" />;
    case 'tag':
      return <Tag className="w-2.5 h-2.5" />;
    case 'sparkles':
      return <Sparkles className="w-2.5 h-2.5 fill-current" />;
    default:
      return <Zap className="w-2.5 h-2.5 fill-current" />;
  }
}

export const FoodPromoBanner: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const total = FOOD_BANNER_SLIDES.length;

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(nextSlide, 4200);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) {
      const diff = touchStartX.current - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) nextSlide();
        else prevSlide();
      }
      touchStartX.current = null;
    }
    setIsPaused(false);
  };

  const scrollToCounters = () => {
    const el = document.querySelector('[aria-label="Explore Categories"]') || document.querySelector('main');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative w-full rounded-[22px] overflow-hidden border border-zinc-800/80 shadow-[0_6px_24px_rgba(0,0,0,0.14)] bg-[#141414]">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {FOOD_BANNER_SLIDES.map((slide) => (
            <div
              key={slide.id}
              className="relative w-full shrink-0 text-white group min-h-[136px] sm:min-h-[156px] flex items-center"
            >
              {/* Clear, vibrant background imagery */}
              <div className="absolute inset-0 z-0">
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover object-right sm:object-center opacity-90 group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#121212]/90 via-[#121212]/45 to-transparent" />
              </div>

              {/* Minimal, clean text overlay */}
              <div className="relative z-10 p-4 sm:p-5 flex flex-col justify-between items-start gap-3 max-w-[65%] sm:max-w-[55%]">
                <span
                  className={`inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-2xs ${slide.badgeClass}`}
                >
                  <SlideIcon icon={slide.icon} />
                  <span>{slide.badge}</span>
                </span>

                <h2 className="text-base sm:text-xl font-black text-white tracking-tight leading-snug drop-shadow-sm">
                  {slide.title}
                </h2>

                {slide.ctaHref ? (
                  <Link
                    href={slide.ctaHref}
                    className="inline-flex items-center gap-1 text-[11px] font-black text-white bg-[#FF6B00] hover:bg-orange-600 active:scale-95 px-3.5 py-1.5 rounded-full shadow-sm transition-all"
                  >
                    <span>{slide.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={scrollToCounters}
                    className="inline-flex items-center gap-1 text-[11px] font-black text-white bg-[#FF6B00] hover:bg-orange-600 active:scale-95 px-3.5 py-1.5 rounded-full shadow-sm transition-all cursor-pointer"
                  >
                    <span>{slide.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-1.5 mt-2.5" role="tablist" aria-label="Food banner slides">
        {FOOD_BANNER_SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={`Go to slide ${idx + 1}: ${slide.badge}`}
            onClick={() => setActiveIndex(idx)}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              idx === activeIndex
                ? 'w-5 bg-[#FF6B00]'
                : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

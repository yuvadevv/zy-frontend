'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchBootstrapConfig } from '@/features/bootstrap/services/bootstrapService';
import { validateSocialUrl } from '@/utils/socialValidation';

// The official BLINTZY page. The admin can change it in Settings > Social links; this is the fallback.
const DEFAULT_INSTAGRAM = 'https://www.instagram.com/theblintzy';

function InstagramGlyph({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function useInstagramUrl() {
  const { data } = useQuery({ queryKey: ['bootstrap'], queryFn: fetchBootstrapConfig, staleTime: 5 * 60 * 1000 });
  return validateSocialUrl(data?.data?.social_links?.instagram, 'instagram') || DEFAULT_INSTAGRAM;
}

function handleOf(url: string) {
  try { const p = new URL(url).pathname.replace(/\//g, ''); return p ? `@${p}` : '@theblintzy'; } catch { return '@theblintzy'; }
}

/** "Follow us on Instagram" card for the Home screen (variant "home") and the Profile page (variant "profile"). */
export function InstagramCard({ variant = 'home' }: { variant?: 'home' | 'profile' }) {
  const url = useInstagramUrl();
  const handle = handleOf(url);

  if (variant === 'profile') {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer"
        className="mt-4 flex items-center gap-3 rounded-2xl border border-pink-100 bg-white p-3.5 shadow-sm active:scale-[0.99] transition">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white">
          <InstagramGlyph />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black text-[#151515]">Follow BLINTZY on Instagram</span>
          <span className="block truncate text-xs font-semibold text-gray-500">{handle} · offers, fest updates and campus news</span>
        </span>
        <span className="rounded-full bg-[#151515] px-3 py-1.5 text-xs font-black text-white">Follow</span>
      </a>
    );
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      className="relative block overflow-hidden rounded-3xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] p-4 text-white shadow-md active:scale-[0.99] transition">
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/15" />
      <span aria-hidden className="pointer-events-none absolute -bottom-8 right-10 h-20 w-20 rounded-full bg-white/10" />
      <span className="relative flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur">
          <InstagramGlyph className="w-7 h-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-white/80">Official page</span>
          <span className="block text-base font-black leading-tight">Follow us on Instagram</span>
          <span className="block truncate text-xs font-semibold text-white/90">{handle} · offers, fest updates, campus news</span>
        </span>
        <span className="rounded-full bg-white px-3.5 py-2 text-xs font-black text-[#c2185b]">Follow</span>
      </span>
    </a>
  );
}

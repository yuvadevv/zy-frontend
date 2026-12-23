'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Sparkles, Store } from 'lucide-react';
import { KreyaComingSoon } from '@/features/kreya/components/KreyaComingSoon';
import { isKreyaUnlocked } from '@/features/kreya/unlock';
import { kreyaApi, KreyaEvent, KreyaStall } from '@/features/kreya/services/kreyaApi';

function KreyaStalls() {
  const [event, setEvent] = useState<KreyaEvent | null>(null);
  const [stalls, setStalls] = useState<KreyaStall[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [evRes, stRes] = await Promise.all([kreyaApi.getEvent(), kreyaApi.listStalls()]);
        if (!active) return;
        setEvent(evRes?.event ?? null);
        setStalls(stRes?.stalls ?? []);
      } catch (e: any) {
        if (active) setError(e?.message || 'Unable to load KREYA\'27 stalls right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(stalls.map((s) => s.category || 'General')))],
    [stalls]
  );

  const filtered = useMemo(
    () =>
      stalls.filter((s) => {
        const matchCat = category === 'All' || (s.category || 'General') === category;
        const matchSearch = !search.trim() || s.name.toLowerCase().includes(search.trim().toLowerCase());
        return matchCat && matchSearch;
      }),
    [stalls, category, search]
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <Link
        href="/app/home"
        className="inline-flex items-center gap-1.5 font-poppins text-sm font-medium text-zinc-600 hover:text-[#FF6B00] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>

      <section className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-gradient-to-r from-[#141418] via-[#1b1b24] to-[#141418] p-6 text-white shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FF6B00]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{event?.isActive ? 'Live Event' : 'Campus Fest'}</span>
        </div>
        <h1 className="mt-2 font-poppins text-2xl sm:text-3xl font-bold">
          {event?.name || "KREYA'27"}
        </h1>
        <p className="mt-1 font-poppins text-sm text-zinc-300">
          Discover stalls, explore menus, and order ahead at KREYA&apos;27.
        </p>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fest stalls..."
            aria-label="Search fest stalls"
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-4 font-poppins text-sm outline-none focus:border-[#FF6B00]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 font-poppins text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-[#FF6B00] text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="font-poppins text-sm text-zinc-500">Loading KREYA&apos;27 stalls...</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 font-poppins text-sm text-red-700">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center">
          <Store className="mx-auto h-8 w-8 text-zinc-400" />
          <p className="mt-2 font-poppins text-sm font-medium text-zinc-700">No active stalls available yet.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((stall) => (
          <Link
            key={stall.id}
            href={`/app/kreya/${stall.id}`}
            className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:border-[#FF6B00]/60 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FF6B00]/10 px-2.5 py-0.5 font-poppins text-[11px] font-semibold text-[#FF6B00]">
                {stall.category || 'Fest Stall'}
              </span>
              <span className="font-poppins text-xs text-emerald-600 font-medium">Open</span>
            </div>
            <h2 className="mt-3 font-poppins text-lg font-semibold text-zinc-900 group-hover:text-[#FF6B00]">
              {stall.name}
            </h2>
            {stall.description && (
              <p className="mt-1 font-poppins text-xs text-zinc-500 line-clamp-2">{stall.description}</p>
            )}
          </Link>
        ))}
      </div>
    </main>
  );
}

export default function KreyaPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [checked, setChecked] = useState(false);
  useEffect(() => { setUnlocked(isKreyaUnlocked()); setChecked(true); }, []);
  if (!checked) return <main className="min-h-[60vh]" />;
  return unlocked ? <KreyaStalls /> : <KreyaComingSoon onUnlock={() => setUnlocked(true)} />;
}

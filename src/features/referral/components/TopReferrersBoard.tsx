'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Crown, RefreshCw, ChevronRight } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';
import { REFERRAL_PRIZE_SHORT } from '@/features/home/config/festPromo';

interface Entry { rank: number; student_id: string; display_name: string; branch: string; count: number }

const shortBranch = (b: string) => (b || '').match(/\(([^)]+)\)\s*$/)?.[1] || b;
const initials = (n: string) => (n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

/** Small "Top referrers" board: the top 3 names with a refresh button. Used on Home and on the Refer page. */
export function TopReferrersBoard({ compact = false }: { compact?: boolean }) {
  const [top, setTop] = useState<Entry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setFailed(false);
    try {
      const l: any = await workerClient.getReferralLeaderboard('connectors', 3);
      setTop((l?.data?.leaderboard ?? l?.leaderboard ?? []).slice(0, 3));
    } catch { setFailed(true); setTop((p) => p ?? []); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // podium order: 2nd, 1st, 3rd
  const order = top && top.length ? [top[1], top[0], top[2]].filter(Boolean) as Entry[] : [];

  return (
    <section aria-label="Top referrers" className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-3.5 shadow-[0_4px_18px_rgb(0,0,0,0.04)]">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-[13px] font-black tracking-tight text-gray-900"><Crown className="h-4 w-4 text-amber-500" />Top referrers</h3>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={load} disabled={busy} aria-label="Refresh top referrers"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-amber-200 bg-white px-2.5 text-[11px] font-bold text-amber-700 active:scale-95 disabled:opacity-60">
            <RefreshCw className={`h-3 w-3 ${busy ? 'animate-spin' : ''}`} />Refresh
          </button>
          <Link href="/app/refer" className="inline-flex h-7 items-center gap-1 rounded-full bg-[#FF6B00] px-3 text-[11px] font-black text-white shadow-sm shadow-orange-300/60 active:scale-95">Refer &amp; Earn</Link>
          <Link href="/app/leaderboard" aria-label="Full leaderboard" className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-500 border border-gray-200"><ChevronRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>

      <p className="mt-1 rounded-lg bg-amber-100/70 px-2.5 py-1.5 text-[11.5px] font-bold text-amber-900">🎁 {REFERRAL_PRIZE_SHORT}</p>

      {top === null ? (
        <div className="mt-3 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-amber-100/60" />)}</div>
      ) : order.length === 0 ? (
        <p className="mt-2.5 text-[12px] font-semibold text-gray-500">{failed ? 'Could not load. Tap Refresh.' : 'No referrals yet. Invite friends and be the first on the board!'}</p>
      ) : (
        <ol className="mt-4 flex items-end justify-center gap-2">
          {order.map((t) => {
            const first = t.rank === 1;
            const style = first
              ? { ring: 'ring-4 ring-amber-300/70 from-amber-400 to-[#FF6B00]', av: 'h-14 w-14 text-lg', base: 'h-[58px] from-amber-300 to-amber-500 text-amber-950', card: 'border-amber-300 bg-gradient-to-b from-amber-100 to-white shadow-[0_8px_24px_rgba(245,158,11,0.35)]' }
              : t.rank === 2
              ? { ring: 'ring-2 ring-slate-200 from-slate-400 to-slate-500', av: 'h-11 w-11 text-sm', base: 'h-9 from-slate-200 to-slate-300 text-slate-700', card: 'border-slate-200 bg-white' }
              : { ring: 'ring-2 ring-orange-200 from-orange-400 to-orange-700', av: 'h-11 w-11 text-sm', base: 'h-7 from-orange-200 to-orange-300 text-orange-900', card: 'border-orange-200 bg-white' };
            return (
              <li key={t.student_id} className={`flex min-w-0 flex-col items-center ${first ? 'flex-[1.25]' : 'flex-1'}`}>
                <div className={`relative w-full rounded-t-2xl border border-b-0 px-1.5 pb-2 text-center ${first ? 'pt-6' : 'pt-5'} ${style.card}`}>
                  {first && <Crown className="absolute -top-3.5 left-1/2 h-7 w-7 -translate-x-1/2 fill-amber-400 text-amber-500 drop-shadow" />}
                  <span className={`mx-auto flex items-center justify-center rounded-full bg-gradient-to-br font-black text-white ${style.ring} ${style.av}`}>{initials(t.display_name)}</span>
                  <span className={`mt-1.5 block w-full truncate font-extrabold text-gray-900 ${first ? 'text-[13.5px]' : 'text-[12px]'}`}>{t.display_name}</span>
                  {!compact && <span className="block w-full truncate text-[10px] font-semibold text-gray-500">{shortBranch(t.branch)}</span>}
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 font-black ${first ? 'bg-[#FF6B00] text-[12px] text-white' : 'bg-gray-100 text-[11px] text-gray-700'}`}>{t.count} referral{t.count === 1 ? '' : 's'}</span>
                </div>
                <div className={`flex w-full items-center justify-center rounded-b-md bg-gradient-to-b text-lg font-black ${style.base}`}>{t.rank}</div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

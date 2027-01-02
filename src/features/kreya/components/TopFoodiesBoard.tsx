'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Flame, Loader2 } from 'lucide-react';
import { kreyaApi } from '../services/kreyaApi';

const MEDAL = ['🥇', '🥈', '🥉'];

// long branch names ("Artificial Intelligence and Machine Learning") become short ones ("AIML") so the row stays on one line
const shortBranch = (b?: string) => {
  const n = (b || '').trim();
  if (n.length <= 18) return n;
  return n.split(/\s+/).filter((w) => !/^(and|of|in|the|for|&)$/i.test(w)).map((w) => w[0].toUpperCase()).join('');
};

/** "Top foodies": who has ordered the most at the KREYA'27 food stalls. Name (first name + initial), branch and year. */
export function TopFoodiesBoard({ compact = false }: { compact?: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['kreya-board'], queryFn: kreyaApi.getBoard, refetchInterval: 30000, staleTime: 10000 });
  if (isLoading) return <div className="flex justify-center rounded-[24px] border border-orange-100 bg-white py-8"><Loader2 className="h-5 w-5 animate-spin text-zinc-400" /></div>;
  if (!data?.enabled) return null; // the owner can switch the board off in KREYA settings
  const top = (data.top || []).slice(0, compact ? 5 : 10);
  const me = data.me;

  return (
    <section aria-label="Top foodies" className="overflow-hidden rounded-[24px] border border-orange-100 bg-white shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
      <div className="flex items-center justify-between bg-[#151515] px-4 py-3.5 text-white">
        <div className="min-w-0">
          <p className="text-[24px] font-black leading-none tracking-tight">KREYA <span className="text-[#FF6B00]">2K27</span></p>
          <h2 className="mt-1 flex items-center gap-1.5 text-[13px] font-black uppercase tracking-[0.14em] text-white/85"><Flame className="h-3.5 w-3.5 text-[#FF6B00]" />{data.title || 'Top Foodies'}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">Live</span>
      </div>

      {me && me.rank && (
        <p className="border-b border-orange-100 bg-orange-50 px-4 py-2 text-[12px] font-bold text-orange-900">
          You are #{me.rank} · {me.orders} order{me.orders === 1 ? '' : 's'}{me.gapToNext ? ` · ₹${Math.ceil(me.gapToNext)} more to move up` : ''}
        </p>
      )}

      {top.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm font-semibold text-zinc-500">No orders yet. Be the first foodie on the board!</p>
      ) : (
        <ol className="divide-y divide-zinc-100">
          {top.map((t) => (
            <li key={t.rank} className={`flex items-center gap-3 px-4 py-3 ${t.rank <= 3 ? 'bg-amber-50/40' : ''}`}>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center text-lg font-black text-zinc-500">{t.rank <= 3 ? MEDAL[t.rank - 1] : t.rank}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-black text-[#151515]">{t.name}{t.isFaculty && <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">Faculty</span>}</p>
                <p className="truncate text-[11px] font-medium text-zinc-500">{[shortBranch(t.branch), t.year].filter(Boolean).join(' · ') || 'RCE'}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[15px] font-black leading-tight text-[#FF6B00]">₹{Math.round(t.spent)}</p>
                <p className="text-[10px] font-bold uppercase text-zinc-400">{t.orders} order{t.orders === 1 ? '' : 's'}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {compact && top.length > 0 && <Link href="/app/leaderboard" className="block border-t border-zinc-100 py-2.5 text-center text-[12px] font-black text-[#FF6B00]">See full board →</Link>}
    </section>
  );
}

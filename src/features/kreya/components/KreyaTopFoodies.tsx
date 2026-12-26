'use client';

import React from 'react';
import { Crown, Trophy } from 'lucide-react';
import { KreyaBoard, rupees } from '../services/kreyaApi';

const initials = (n: string) => n.replace(/[^A-Za-z ]/g, '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '🍴';

/** Compact live leaderboard: top 3 as a slim list, "you" as a footer line. */
export function KreyaTopFoodies({ board }: { board: KreyaBoard | null }) {
  if (!board || !board.enabled) return null;
  const { top, me } = board;
  return (
    <section aria-label="Top foodies" className="rounded-2xl bg-[#151515] p-3 text-white">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 font-poppins text-sm font-extrabold"><Trophy className="h-4 w-4 text-[#FF6B00]" />{board.title || 'Top Foodies'}</h2>
        <span className="inline-flex items-center gap-1.5 font-poppins text-[10px] font-bold uppercase tracking-wider text-[#FF8A2B]">
          <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF6B00] opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#FF6B00]" /></span>Live
        </span>
      </div>
      {top.length === 0 ? (
        <p className="mt-2 rounded-xl bg-white/10 px-3 py-2.5 text-center font-poppins text-xs font-semibold text-white/80">Be the first foodie on the board! 🍴</p>
      ) : (
        <ol className="mt-2 space-y-1.5">
          {top.slice(0, 5).map((p) => (
            <li key={p.name + p.rank} className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 ${p.rank === 1 ? 'bg-[#FF6B00]' : 'bg-white/10'}`}>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center font-poppins text-xs font-black">{p.rank === 1 ? <Crown className="h-4 w-4" /> : p.rank}</span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/30 font-poppins text-[10px] font-extrabold">{initials(p.name)}</span>
              <span className="min-w-0 flex-1 truncate font-poppins text-xs font-bold">{p.name}</span>
              <span className="font-poppins text-xs font-extrabold">{rupees(p.spent)}</span>
            </li>
          ))}
        </ol>
      )}
      {me && top.length > 0 && (
        <p className="mt-2 rounded-xl bg-white/10 px-3 py-1.5 font-poppins text-[11px] font-semibold text-white/90">
          {me.rank ? <>You&apos;re <b className="text-[#FF8A2B]">#{me.rank}</b> · {rupees(me.spent)}{me.rank > 1 && me.gapToNext ? <> · spend {rupees(me.gapToNext)} more to move up</> : <> · leading! 👑</>}</> : <>Place your first paid order to join the board.</>}
        </p>
      )}
    </section>
  );
}

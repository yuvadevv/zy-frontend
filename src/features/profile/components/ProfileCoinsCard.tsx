'use client';

import React from 'react';
import Link from 'next/link';
import { Coins, ChevronRight, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { workerClient } from '@/lib/api/workerClient';

const money = (n: number) => `₹${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, '')}`;

/** Profile: how many coins the student has, what one coin is worth, and what they are worth in rupees. */
export const ProfileCoinsCard = () => {
  const { data } = useQuery({ queryKey: ['coins'], queryFn: () => workerClient.getCoins(), staleTime: 20_000, retry: false });
  const d: any = (data as any)?.data ?? data;
  if (!d || d.settings?.coins_enabled === false) return null;
  const s = d.settings || {};
  const balance = Number(d.balance) || 0;
  const value = Number(s.coin_value_rupees) || 1;
  const reward = Number(s.referral_reward_coins) || 0;
  const worth = Math.round(balance * value * 100) / 100;
  const maxPct = Number(s.coin_max_percent) || 0;
  return (
    <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
      <Link href="/app/coins" className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><Coins className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">My coins</p>
            <p className="text-2xl font-black leading-tight text-gray-900 tabular-nums">{balance} <span className="text-sm font-bold text-gray-500">coins</span></p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-gray-500">Worth</p>
          <p className="text-xl font-black text-emerald-600 tabular-nums">{money(worth)}</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
      </Link>
      <div className="mt-3 space-y-1.5 rounded-xl bg-white/80 p-3 text-xs font-semibold text-gray-700">
        <p>1 coin = <b className="text-gray-900">{money(value)}</b>{maxPct ? <span className="text-gray-500"> · use up to {maxPct}% of a food bill</span> : null}</p>
        {reward > 0 && (
          <p className="flex items-start gap-1.5"><Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{s.referral_pay_on === 'order' ? 'Each friend who orders' : 'Each friend who joins'} = <b className="text-gray-900">{reward} coins ({money(reward * value)})</b>. Refer 5 friends and get <b className="text-emerald-700">{money(reward * value * 5)}</b>.</span></p>
        )}
      </div>
    </div>
  );
};

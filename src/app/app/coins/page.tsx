'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Coins, Gift, Loader2 } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

const REASON: Record<string, string> = {
  referral_reward: 'Friend joined and ordered', referral_bonus: 'Welcome bonus', order_redeem: 'Used on an order', order_refund: 'Returned (order cancelled)',
  admin_adjust: 'Added by BLINTZY', referral_reversal: 'Referral reversed',
};
const label = (r: string, note?: string | null) => REASON[r] || note || r.replace(/_/g, ' ');

export default function CoinsWalletPage() {
  const { data, isLoading } = useQuery({ queryKey: ['coins'], queryFn: () => workerClient.getCoins(), staleTime: 15_000 });
  const d: any = (data as any)?.data ?? data;
  const s = d?.settings;
  const balance = Number(d?.balance) || 0;
  const value = Number(s?.coin_value_rupees) || 1;
  return (
    <div className="space-y-4 pb-6 font-poppins">
      <section className="rounded-3xl bg-[#151515] p-5 text-white">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/60"><Coins className="h-4 w-4 text-[#FF6B00]" />BLINTZY Coins</p>
        <p className="mt-1 text-5xl font-black tabular-nums">{isLoading ? '–' : balance}</p>
        <p className="mt-1 text-sm font-semibold text-[#FF6B00]">worth ₹{Math.round(balance * value * 100) / 100} on food orders</p>
        {s?.coins_enabled !== false && s && <p className="mt-3 text-[11px] text-white/60">1 coin = ₹{value} · use up to {s.coin_max_percent}% of a food bill</p>}
      </section>

      <Link href="/app/refer" className="flex items-center gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <Gift className="h-5 w-5 shrink-0 text-[#FF6B00]" />
        <div className="min-w-0 flex-1 leading-tight"><p className="text-sm font-black text-[#151515]">Earn more coins</p><p className="text-[11px] font-semibold text-gray-600">Invite friends: {s?.referral_reward_coins ?? ''} coins when they order{s?.referral_bonus_coins ? `, they get ${s.referral_bonus_coins}` : ''}</p></div>
        <span className="text-xs font-black text-[#FF6B00]">Invite</span>
      </Link>

      <section>
        <h2 className="mb-2 text-sm font-black text-[#151515]">History</h2>
        {isLoading ? <div className="p-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-gray-400" /></div> : !(d?.history?.length) ? (
          <p className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-xs font-semibold text-gray-500">No coin activity yet. Invite a friend to earn your first coins.</p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
            {d.history.map((h: any) => (
              <li key={h.id} className="flex items-center gap-3 p-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${h.delta >= 0 ? 'bg-orange-100 text-[#FF6B00]' : 'bg-gray-100 text-gray-600'}`}>{h.delta >= 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}</span>
                <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[13px] font-bold text-[#151515]">{label(h.reason, h.note)}</p><p className="text-[11px] text-gray-500">{new Date(h.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · balance {h.balance_after}</p></div>
                <span className={`text-sm font-black tabular-nums ${h.delta >= 0 ? 'text-[#FF6B00]' : 'text-gray-700'}`}>{h.delta > 0 ? '+' : ''}{h.delta}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

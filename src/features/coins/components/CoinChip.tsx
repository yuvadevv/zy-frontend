'use client';

import { useRouter } from 'next/navigation';
import { Coins } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { workerClient } from '@/lib/api/workerClient';

/** Small "coins" pill for the top bar, shown before the cart icon. Opens the wallet. */
export function CoinChip() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ['coins'], queryFn: () => workerClient.getCoins(), staleTime: 20_000, retry: false });
  const d: any = (data as any)?.data ?? data;
  if (!d || d.settings?.coins_enabled === false) return null;
  const balance = Number(d.balance) || 0;
  return (
    <button onClick={() => router.push('/app/coins')} aria-label={`Coins wallet, ${balance} coins`}
      className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white/10 pl-2.5 pr-3 text-white transition active:scale-95">
      <Coins className="h-5 w-5 shrink-0 text-amber-200" strokeWidth={2.2} />
      <span className="text-sm font-black leading-none tabular-nums">{balance}</span>
    </button>
  );
}

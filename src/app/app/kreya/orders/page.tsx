'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Loader2, PartyPopper } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';
import { normalizeFoodStage, FOOD_STAGE_META } from '@/features/food/utils/foodOrderStatus';

const isFest = (o: any) => /^collect on/i.test(String(o.pickup_slot_label || ''));
const LIVE = ['placed', 'preparing', 'ready'];

/** The student's KREYA fest orders only (paid ones and cash reservations), in the KREYA look. */
export default function KreyaMyOrdersPage() {
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const q = useQuery({
    queryKey: ['kreya-my-orders'],
    queryFn: async () => {
      const res: any = await workerClient.getFoodOrders();
      const d = res?.data || res;
      return (Array.isArray(d?.orders) ? d.orders : []) as any[];
    },
    refetchInterval: 10000,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  // fest orders only; an unpaid online order (abandoned payment) is not shown, a cash reservation is
  const all = (q.data || [])
    .filter(isFest)
    .filter((o) => normalizeFoodStage(o.order_status) !== 'awaiting_payment' || o.payment_method === 'CASH_AT_COUNTER');
  const stageOf = (o: any) => normalizeFoodStage(o.order_status);
  const active = all.filter((o) => LIVE.includes(stageOf(o)) || stageOf(o) === 'awaiting_payment');
  const done = all.filter((o) => !active.includes(o));
  const shown = tab === 'active' ? active : done;

  return (
    <main className="px-4 pb-28 pt-4">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF6B00] text-white"><PartyPopper className="h-4 w-4" /></span>
        <div>
          <h1 className="text-xl font-black leading-tight text-[#151515]">KREYA orders</h1>
          <p className="text-xs text-zinc-500">{active.length} active · {done.length} done</p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        {([['active', `Active (${active.length})`], ['done', `Done (${done.length})`]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`rounded-full border px-4 py-2 text-sm font-bold ${tab === id ? 'border-[#FF6B00] bg-[#FF6B00] text-white' : 'border-zinc-200 bg-white text-zinc-600'}`}>{label}</button>
        ))}
      </div>

      {q.isLoading ? <p className="py-12 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-zinc-400" /></p>
        : shown.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-8 text-center">
            <p className="text-sm font-black text-[#151515]">{tab === 'active' ? 'No active KREYA orders' : 'Nothing here yet'}</p>
            <p className="mt-1 text-xs text-zinc-600">Paid orders and cash reservations show here.</p>
            <Link href="/app/kreya" className="mt-3 inline-block rounded-full bg-[#FF6B00] px-4 py-2 text-xs font-black text-white">Order food</Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {shown.map((o) => {
              const stage = stageOf(o);
              const cashWait = stage === 'awaiting_payment' && o.payment_method === 'CASH_AT_COUNTER';
              const meta = FOOD_STAGE_META[stage];
              const items: any[] = o.items || [];
              return (
                <Link key={o.id} href={`/app/campus-food/orders/${o.id}`} className="block overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm active:scale-[0.99]">
                  <div className="flex items-start justify-between gap-2 px-4 pt-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-[#151515]">{o.vendor_name}</p>
                      <p className="text-[11px] text-zinc-500">#{o.order_number}{o.token_number && !cashWait ? ` · Token ${o.token_number}` : ''}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${cashWait ? 'border-amber-300 bg-amber-50 text-amber-800' : meta.badge}`}>{cashWait ? 'Pay cash at stall' : meta.label}</span>
                  </div>
                  <ul className="mt-2 space-y-0.5 px-4 text-xs text-zinc-700">
                    {items.slice(0, 3).map((it: any, i: number) => <li key={i} className="truncate">{it.quantity} × {it.product_name}</li>)}
                    {items.length > 3 && <li className="text-zinc-400">+{items.length - 3} more</li>}
                  </ul>
                  {!cashWait && stage !== 'collected' && stage !== 'cancelled' && <p className="px-4 pt-2 text-[11px] font-semibold text-zinc-500">You can use it on any fest day until you use it.</p>}
                  <div className="mt-2 flex items-center justify-between border-t border-orange-50 bg-orange-50/50 px-4 py-2.5">
                    <span className="text-[11px] font-bold text-zinc-600">{o.pickup_slot_label}</span>
                    <span className="flex items-center gap-1 text-sm font-black text-[#FF6B00]">₹{o.grand_total}<ChevronRight className="h-4 w-4" /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
    </main>
  );
}

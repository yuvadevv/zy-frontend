'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChefHat, CheckCircle2, Receipt } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';
import { normalizeFoodStage, FoodStage } from '../utils/foodOrderStatus';

const LIVE: FoodStage[] = ['awaiting_payment', 'placed', 'preparing', 'ready'];

const STAGE_UI: Record<string, { label: string; icon: React.ElementType; card: string; steps: number }> = {
  placed: { label: 'Order confirmed', icon: Receipt, card: 'from-[#FF6B00] to-orange-500', steps: 1 },
  preparing: { label: 'Cooking now', icon: ChefHat, card: 'from-indigo-600 to-violet-600', steps: 2 },
  ready: { label: 'Ready for pickup!', icon: CheckCircle2, card: 'from-emerald-500 to-green-600', steps: 3 },
  // reserved with cash / not paid yet: it is not a real order until the stall takes the cash or the payment goes through
  awaiting_payment: { label: 'Payment pending', icon: Receipt, card: 'from-amber-500 to-orange-500', steps: 0 },
};

function pickupText(o: any): string | null {
  const label: string | undefined = o.pickup_slot_label;
  if (!label) return null;
  // quick picks are stored as "In 15 min · 11:52 PM" -> show just the clock time
  const m = label.match(/·\s*(.+)$/);
  return m ? m[1] : label;
}

/** Small horizontal cards for the student's ACTIVE food orders (confirmed / cooking / ready). One card per order; swipe for more. */
export function ActiveFoodOrdersStrip({ kreyaOnly = false }: { kreyaOnly?: boolean }) {
  const { data } = useQuery({
    queryKey: ['active-food-orders'],
    queryFn: async () => {
      const res = await workerClient.getFoodOrders();
      const d = res?.data || res;
      return (Array.isArray(d?.orders) ? d.orders : []) as any[];
    },
    refetchInterval: 10000,
    staleTime: 0,
    refetchOnMount: 'always', // a just-placed order must show the moment the student comes back to this page
    refetchOnWindowFocus: true,
  });

  const orders = (data || [])
    .filter((o) => LIVE.includes(normalizeFoodStage(o.order_status || o.orderStatus || o.status)))
    // an unpaid ONLINE order is not shown (abandoned payment); only paid orders and cash reservations are
    .filter((o) => normalizeFoodStage(o.order_status || o.orderStatus || o.status) !== 'awaiting_payment' || o.payment_method === 'CASH_AT_COUNTER')
    .filter((o) => !kreyaOnly || /^collect on/i.test(String(o.pickup_slot_label || '')))
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));

  if (orders.length === 0) {
    if (!kreyaOnly) return null;
    // KREYA keeps the box visible so students know where their orders will appear
    return (
      <section aria-label="Your orders" className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50/60 px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#FF6B00] ring-1 ring-orange-200"><Receipt className="h-4 w-4" /></span>
        <div className="min-w-0">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-gray-900">Your orders</h2>
          <p className="text-[12px] font-medium text-gray-600">No active orders yet. Paid and cash orders show here.</p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Your active orders" className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-black uppercase tracking-wider text-gray-900">Your orders</h2>
        {orders.length > 1 && <span className="text-[10px] font-bold text-gray-400">{orders.length} active · swipe →</span>}
      </div>
      <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {orders.map((o) => {
          const stage = normalizeFoodStage(o.order_status || o.orderStatus || o.status);
          const isCashWait = stage === 'awaiting_payment' && o.payment_method === 'CASH_AT_COUNTER';
          const ui = isCashWait ? { ...STAGE_UI[stage], label: 'Pay cash at the stall' } : STAGE_UI[stage];
          const Icon = ui.icon;
          const items: any[] = o.items || [];
          const names = items.map((i) => `${i.quantity}× ${i.product_name}`);
          const summary = names.length ? (names.length > 1 ? `${names[0]} +${names.length - 1} more` : names[0]) : 'Your order';
          const pickup = pickupText(o);
          return (
            <Link
              key={o.id}
              href={`/app/campus-food/orders/${o.id}`}
              className={`snap-start shrink-0 ${orders.length === 1 ? 'w-full' : 'w-[88%] sm:w-[300px]'} rounded-xl bg-gradient-to-r ${ui.card} text-white shadow-sm px-3 py-2 flex flex-col gap-1 active:scale-[0.99] transition`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[13px] font-black leading-tight">
                  <Icon className={`w-4 h-4 shrink-0 ${stage === 'ready' ? 'animate-pulse' : ''}`} />{ui.label}
                </p>
                {o.token_number && stage !== 'awaiting_payment' && <span className="shrink-0 text-[11px] font-black font-mono bg-white text-gray-900 rounded-md px-1.5 py-0.5">{o.token_number}</span>}
              </div>
              <p className="text-[11.5px] font-semibold text-white leading-snug">
                {summary}<span className="text-white/75"> · {stage === 'awaiting_payment' ? (isCashWait ? `Pay ₹${o.grand_total} cash, code appears once accepted` : `Pay ₹${o.grand_total} to confirm`) : pickup ? `Pickup ${pickup}` : 'Pickup time not set'}</span>
              </p>
              {stage !== 'awaiting_payment' && <p className="flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wide">
                {['Placed', 'Cooking', 'Ready'].map((t, i) => (
                  <React.Fragment key={t}>
                    {i > 0 && <span className="text-white/40">›</span>}
                    <span className={i + 1 === ui.steps ? 'bg-white text-gray-900 rounded px-1 py-px' : i + 1 < ui.steps ? 'text-white' : 'text-white/55'}>{i + 1 < ui.steps ? '✓ ' : ''}{t}</span>
                  </React.Fragment>
                ))}
              </p>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

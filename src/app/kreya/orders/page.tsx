'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { rupees } from '@/features/kreya/services/kreyaApi';
import { useGuestCart, passIsValid } from '@/features/kreya-guest/store';
import { guestApi } from '@/features/kreya-guest/api';

const STATUS: Record<string, { label: string; cls: string }> = {
  payment_pending: { label: 'Waiting for payment', cls: 'bg-zinc-200 text-zinc-700' },
  confirmed: { label: 'Order received', cls: 'bg-blue-100 text-blue-800' },
  preparing: { label: 'Being prepared', cls: 'bg-amber-100 text-amber-800' },
  ready_for_pickup: { label: 'Ready! Collect now', cls: 'bg-green-100 text-green-800' },
  collected: { label: 'Collected', cls: 'bg-zinc-200 text-zinc-700' },
  completed: { label: 'Collected', cls: 'bg-zinc-200 text-zinc-700' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-700' },
};

function GuestOrdersInner() {
  const sp = useSearchParams();
  const pass = useGuestCart((s) => s.pass);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const ok = mounted && passIsValid(pass);
  const q = useQuery({
    queryKey: ['guest-orders', pass?.guest.id], enabled: ok,
    queryFn: async () => ((await guestApi.myOrders(pass!.token)) as any).orders as any[],
    refetchInterval: 8000, refetchIntervalInBackground: false,
  });
  if (!mounted) return null;
  if (!ok) return (
    <main className="px-4 py-16 text-center"><p className="text-base font-bold text-[#151515]">No orders on this phone yet</p><p className="mt-1 text-sm text-zinc-500">Orders you place here show up on this page.</p><Link href="/kreya" className="mt-4 inline-block rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-black text-white">Browse stalls</Link></main>
  );
  const orders = (q.data || []).filter((o) => o.order_status !== 'payment_pending');
  return (
    <main className="px-4 pt-4">
      {sp.get('new') && <div className="mb-3 flex items-center gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm font-black text-green-800"><CheckCircle2 className="h-5 w-5" />Payment done. Your order is placed!</div>}
      <h1 className="text-xl font-black text-[#151515]">My orders</h1>
      <p className="text-xs text-zinc-500">Show the 6-digit code at the stall to collect. Keep this page open or save a screenshot.</p>
      {q.isLoading ? <p className="py-10 text-center text-sm text-zinc-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></p> : orders.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">No paid orders yet.</p> : (
        <div className="mt-3 space-y-3">
          {orders.map((o) => {
            const st = STATUS[o.order_status] || { label: o.order_status, cls: 'bg-zinc-200 text-zinc-700' };
            const live = ['confirmed', 'preparing', 'ready_for_pickup'].includes(o.order_status);
            return (
              <article key={o.id} className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 px-4 pt-3"><div className="min-w-0"><p className="truncate text-sm font-black text-[#151515]">{o.vendor_name}</p><p className="text-[11px] text-zinc-500">Token {o.token_number} · {new Date(o.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${st.cls}`}>{st.label}</span></div>
                <ul className="mt-2 space-y-0.5 px-4 text-xs text-zinc-700">{(o.items || []).map((it: any) => <li key={it.id} className="flex justify-between"><span>{it.quantity} × {it.product_name}</span><span>{rupees(it.item_total)}</span></li>)}</ul>
                {live && o.pickup_otp && (
                  <div className="mx-4 mt-3 rounded-xl bg-[#151515] py-3 text-center text-white"><p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Pickup code</p><p className="font-mono text-4xl font-black tracking-[0.25em] text-[#FF8A2B]">{o.pickup_otp}</p></div>
                )}
                <p className="px-4 pb-3 pt-2 text-right text-xs font-bold text-[#151515]">Paid {rupees(o.grand_total)}</p>
              </article>
            );
          })}
        </div>
      )}
      <Link href="/kreya" className="mt-5 block text-center text-sm font-black text-[#FF6B00]">Order more</Link>
    </main>
  );
}

export default function GuestOrders() {
  return <Suspense fallback={null}><GuestOrdersInner /></Suspense>;
}

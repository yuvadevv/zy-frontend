'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { rupees } from '@/features/kreya/services/kreyaApi';
import { useGuestCart, passIsValid } from '@/features/kreya-guest/store';
import { TokenDownloadButton } from '@/features/kreya/components/TokenDownload';
import { isInstantStall } from '@/features/kreya/instant';
import { FindMyOrders } from '@/features/kreya-guest/components/FindMyOrders';
import { guestApi } from '@/features/kreya-guest/api';

const STATUS: Record<string, { label: string; cls: string }> = {
  payment_pending: { label: 'Waiting for payment', cls: 'bg-zinc-200 text-zinc-700' },
  confirmed: { label: 'Cooking', cls: 'bg-amber-100 text-amber-800' },
  preparing: { label: 'Cooking', cls: 'bg-amber-100 text-amber-800' },
  ready_for_pickup: { label: 'Ready', cls: 'bg-green-100 text-green-800' },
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
    <main className="px-4 py-16 text-center"><p className="text-base font-bold text-[#151515]">No orders on this phone yet</p><p className="mt-1 text-sm text-zinc-500">Orders you place here show up on this page.</p><Link href="/kreya" className="mt-4 inline-block rounded-xl bg-[#FF6B00] px-5 py-3 text-sm font-black text-white">Browse stalls</Link><FindMyOrders /></main>
  );
  const orders = (q.data || []).filter((o) => o.order_status !== 'payment_pending' || o.payment_method === 'CASH_AT_COUNTER');
  return (
    <main className="px-4 pt-4">
      {sp.get('cash') && <div className="mb-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-black text-amber-900">Order reserved! Go to the stall and pay cash. Your token appears here when the stall accepts it.</div>}
      {sp.get('new') && <div className="mb-3 flex items-center gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm font-black text-green-800"><CheckCircle2 className="h-5 w-5" />Payment done. Your order is placed!</div>}
      <h1 className="text-xl font-black text-[#151515]">My orders</h1>
      <p className="text-xs text-zinc-500">Show the 6-digit code at the stall to collect. Keep this page open or save a screenshot.</p>
      {q.isLoading ? <p className="py-10 text-center text-sm text-zinc-500"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></p> : orders.length === 0 ? <p className="py-10 text-center text-sm text-zinc-500">No paid orders yet.</p> : (
        <div className="mt-3 space-y-3">
          {orders.map((o) => {
            const cashWait = o.payment_method === 'CASH_AT_COUNTER' && o.order_status === 'payment_pending';
            const instant = isInstantStall(o.vendor_name) && ['confirmed', 'preparing'].includes(o.order_status);
            const st = cashWait ? { label: 'Pay cash at stall', cls: 'bg-amber-100 text-amber-800' } : STATUS[instant ? 'ready_for_pickup' : o.order_status] || { label: o.order_status, cls: 'bg-zinc-200 text-zinc-700' };
            const live = ['confirmed', 'preparing', 'ready_for_pickup'].includes(o.order_status);
            return (
              <article key={o.id} className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-2 px-4 pt-3"><div className="min-w-0"><p className="truncate text-sm font-black text-[#151515]">{o.vendor_name}</p><p className="text-[11px] text-zinc-500">{cashWait ? `Order no. ${o.order_number}` : `Token ${o.token_number}`} · {new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${st.cls}`}>{st.label}</span></div>
                <ul className="mt-2 space-y-0.5 px-4 text-xs text-zinc-700">{(o.items || []).map((it: any) => <li key={it.id} className="flex justify-between"><span>{it.quantity} × {it.product_name}</span><span>{rupees(it.item_total)}</span></li>)}</ul>
                {cashWait && <div className="mx-4 mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-center text-xs font-bold text-amber-900">Go to {o.vendor_name} and pay {rupees(o.grand_total)} cash. Say order no. {o.order_number}. Your token appears here once they accept.</div>}
                {live && o.pickup_otp && (
                  <div className="mx-4 mt-3 rounded-xl bg-[#151515] py-3 text-center text-white"><p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Pickup code</p><p className="font-mono text-4xl font-black tracking-[0.25em] text-[#FF8A2B]">{o.pickup_otp}</p></div>
                )}
                {live && <p className="px-4 pt-2 text-center text-[11px] font-semibold text-zinc-500">You can use it on any fest day until you use it.</p>}
                {live && o.pickup_otp && <div className="px-4 pt-2"><TokenDownloadButton className="w-full" card={{ stall: o.vendor_name, token: String(o.token_number), code: String(o.pickup_otp), items: (o.items || []).map((it: any) => `${it.quantity}× ${it.product_name}`), total: Number(o.grand_total) || 0, when: Number(o.created_at) || undefined }} /></div>}
                <p className="px-4 pb-3 pt-2 text-right text-xs font-bold text-[#151515]">{cashWait ? `To pay ${rupees(o.grand_total)} cash` : `Paid ${rupees(o.grand_total)}`}</p>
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

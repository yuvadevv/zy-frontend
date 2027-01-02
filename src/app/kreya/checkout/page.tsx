'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Minus, Plus, ShieldCheck } from 'lucide-react';
import { rupees } from '@/features/kreya/services/kreyaApi';
import { useGuestCart, passIsValid } from '@/features/kreya-guest/store';
import { guestApi, GuestApiError } from '@/features/kreya-guest/api';
import { useGuestKreya } from '@/features/kreya-guest/hooks';
import { KreyaDayPicker } from '@/features/food/components/KreyaDayPicker';
import type { PickupChoice } from '@/features/food/components/PickupTimePicker';
import { DrinkSuggest } from '@/features/kreya/components/DrinkSuggest';
import { FoodCouponBox, AppliedCoupon } from '@/features/food/components/FoodCouponBox';

const loadRazorpay = (): Promise<boolean> => new Promise((resolve) => {
  if (typeof window !== 'undefined' && (window as any).Razorpay) return resolve(true);
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => resolve(true); s.onerror = () => resolve(false);
  document.body.appendChild(s);
});

const field = 'w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm text-[#151515] outline-none focus:border-[#FF6B00]';

export default function GuestCheckout() {
  const router = useRouter();
  const { items, pass, setPass, clearPass, setQty, clear } = useGuestCart();
  const { paused, pausedMessage, dishes } = useGuestKreya();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState({ name: '', college: '', phone: '' });
  const [fee, setFee] = useState(0);
  const [itemsTotal, setItemsTotal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [day, setDay] = useState<PickupChoice | null>(null);
  const [method, setMethod] = useState<'online' | 'cash'>('online');
  const [coupon, setCoupon] = useState<AppliedCoupon>(null);
  const [err, setErr] = useState<string | null>(null);
  const keyRef = useRef(`g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  useEffect(() => { setMounted(true); }, []);

  const signedIn = mounted && passIsValid(pass);
  // the price the server will charge per dish for the chosen payment (cash at the stall = event-day price)
  const [unit, setUnit] = useState<Record<string, number>>({});
  const priceOf = (i: { id: string; price: number }) => unit[i.id] ?? i.price;
  const local = items.reduce((n, i) => n + priceOf(i) * i.qty, 0);
  const sig = items.map((i) => `${i.id}:${i.qty}`).join(',');
  useEffect(() => {
    if (!items.length) return;
    let live = true;
    guestApi.preview(items.map((i) => ({ productId: i.id, quantity: i.qty })), method === 'cash' ? 'CASH_AT_COUNTER' : 'ONLINE_UPI')
      .then((r: any) => { if (live) { setFee(Number(r.platformFee) || 0); setItemsTotal(Number(r.grandTotal)); const u: Record<string, number> = {}; for (const g of r.vendorGroups || []) for (const it of g.items || []) u[it.productId] = Number(it.unitPrice); setUnit(u); setErr(null); } })
      .catch((e: Error) => { if (live) setErr(e.message); });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, method]);

  // Items that sold out or were removed while this phone was open
  const gone = items.filter((i) => { const d = dishes.find((x) => x.id === i.id); return dishes.length > 0 && (!d || d.isAvailable === false || (typeof d.stock === 'number' && d.stock <= 0)); });

  if (!mounted) return null;
  if (items.length === 0) return (
    <main className="px-4 py-16 text-center"><p className="text-base font-bold text-[#151515]">Your cart is empty</p><Link href="/kreya" className="mt-3 inline-block text-sm font-black text-[#FF6B00]">Browse stalls</Link></main>
  );
  const subtotal = itemsTotal ?? local;
  const couponOff = coupon ? Math.min(coupon.discount, Math.max(0, subtotal - 1)) : 0;
  const payable = Math.round((subtotal - couponOff + fee) * 100) / 100;
  const stalls = [...new Set(items.map((i) => i.vendorName))];

  async function pay() {
    if (busy) return;
    setErr(null); setBusy(true);
    try {
      let p = pass;
      if (!passIsValid(p)) {
        p = await guestApi.register(form);
        setPass(p);
      }
      const token = p!.token;
      const res: any = await guestApi.createOrder(token, {
        items: items.map((i) => ({ productId: i.id, quantity: i.qty })),
        paymentMethod: method === 'cash' ? 'CASH_AT_COUNTER' : 'ONLINE_UPI',
        // day and payment method are part of the key: changing them must make a NEW order, not return the earlier one
        idempotencyKey: keyRef.current + `_${method}_${day && day.type === 'day' ? day.date : 'x'}` + (coupon ? `_${coupon.code}` : ''),
        couponCode: coupon?.code,
        pickupSlot: day && day.type === 'day' ? day : undefined,
      });
      const checkout = res.checkout; const order = res.order || res.orders?.[0];
      // Cash: the order is only reserved. The stall takes the cash and accepts it; the token then appears on My orders.
      if (method === 'cash') { clear(); router.replace('/kreya/orders?cash=1'); return; }
      const info = res.payment;
      if (!info) throw new Error('Payment could not be started. Please try again.');
      const done = () => { clear(); router.replace('/kreya/orders?new=1'); };
      // If the UPI app is left and the phone never reports back, ask the server (it checks Razorpay) when the visitor returns
      let recovered = false;
      const recoverIfPaid = async () => {
        if (recovered) return true;
        try {
          const r: any = await guestApi.myOrders(token);
          const mine = ((r?.orders || r?.data?.orders || []) as any[]).filter((o) => o.checkout_id === checkout?.id || o.id === order?.id);
          if (mine.length && mine.every((o) => o.payment_status === 'paid')) { recovered = true; document.removeEventListener('visibilitychange', onVisible); done(); return true; }
        } catch { /* keep waiting */ }
        return false;
      };
      const onVisible = () => { if (document.visibilityState === 'visible') void recoverIfPaid(); };
      document.addEventListener('visibilitychange', onVisible);
      const verify = (extra: Record<string, unknown>) => guestApi.verifyPayment(token, { checkoutId: checkout?.id, orderId: order?.id, providerOrderId: info.providerOrderId, ...extra });
      if (info.keyId === 'mock_key') { await verify({ providerPaymentId: `mock_pay_${Date.now()}` }); return done(); }
      if (!(await loadRazorpay())) throw new Error('Could not reach the payment page. Check your internet and try again.');
      const rzp = new (window as any).Razorpay({
        key: info.keyId, amount: Math.round(info.amount * 100), currency: info.currency || 'INR', name: "BLINTZY · KREYA'27",
        description: `Food order ${checkout?.checkoutNumber || ''}`, order_id: info.providerOrderId,
        prefill: { name: p!.guest.name, contact: p!.guest.phone },
        theme: { color: '#FF6B00' },
        handler: async (r: any) => {
          try { await verify({ providerPaymentId: r.razorpay_payment_id, providerSignature: r.razorpay_signature }); done(); }
          catch { setErr('Payment was received but we could not confirm it yet. Open "My orders" in a minute; if it is not there, show your payment message at the stall.'); setBusy(false); }
        },
        modal: { ondismiss: () => { void recoverIfPaid().then((paid) => { if (paid) return; document.removeEventListener('visibilitychange', onVisible); setErr('Payment was cancelled or is still being confirmed. If money was deducted, open "My orders" in a minute: it confirms by itself.'); setBusy(false); }); } },
      });
      rzp.on('payment.failed', (r: any) => { setErr(r?.error?.description || 'Payment failed. Please try again.'); setBusy(false); });
      rzp.open();
    } catch (e: any) {
      if (e instanceof GuestApiError && e.status === 401) clearPass();
      setErr(e?.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  const formOk = signedIn || (form.name.trim().length >= 2 && form.college.trim().length >= 2 && /^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')));
  return (
    <main className="px-4 pt-4">
      <Link href="/kreya" className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-600"><ArrowLeft className="h-4 w-4" />Add more</Link>
      <h1 className="mt-2 text-xl font-black text-[#151515]">Your order</h1>
      <section className="mt-3 rounded-2xl border border-zinc-100 bg-white px-3">
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-3 border-b border-zinc-100 py-3 last:border-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-[#151515]">{i.name}</p><p className="truncate text-[11px] text-zinc-500">{i.vendorName}</p></div>
            <div className="flex items-center gap-2 rounded-lg bg-[#FF6B00] px-1.5 py-1 text-white"><button aria-label="Decrease" onClick={() => setQty(i.id, i.qty - 1)} className="p-1"><Minus className="h-3.5 w-3.5" /></button><span className="w-4 text-center text-xs font-black">{i.qty}</span><button aria-label="Increase" disabled={i.qty >= i.max} onClick={() => setQty(i.id, i.qty + 1)} className="p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div>
            <p className="w-14 text-right text-sm font-extrabold text-[#151515]">{rupees(priceOf(i) * i.qty)}</p>
          </div>
        ))}
      </section>
      <div className="mt-3"><DrinkSuggest cartIds={items.map((i) => i.id)} onAdd={(p) => useGuestCart.getState().add(p)} /></div>
      {gone.length > 0 && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{gone.map((g) => g.name).join(', ')} {gone.length > 1 ? 'are' : 'is'} no longer available. Please remove {gone.length > 1 ? 'them' : 'it'}.</p>}

      <div className="mt-4"><FoodCouponBox items={items.map((i) => ({ productId: i.id, quantity: i.qty }))} vendorIds={[...new Set(items.map((i) => (i as any).vendorId).filter(Boolean))] as string[]} applied={coupon} onChange={setCoupon} validate={(c, it) => guestApi.checkCoupon(c, it, method === 'cash' ? 'CASH_AT_COUNTER' : 'ONLINE_UPI')} /></div>

      <section className="mt-4 rounded-2xl border border-zinc-100 bg-white p-4 text-sm">
        <div className="flex justify-between"><span className="text-zinc-600">Items total</span><span className="font-bold">{rupees(subtotal)}</span></div>
        {couponOff > 0 && <div className="mt-1 flex justify-between text-green-700"><span>Coupon {coupon?.code}</span><span className="font-bold">−{rupees(couponOff)}</span></div>}
        <div className="mt-1 flex justify-between"><span className="text-zinc-600">BLINTZY platform fee{stalls.length > 1 ? ` (${stalls.length} stalls)` : ''}</span><span className="font-bold">{fee ? `₹${fee}` : '—'}</span></div>
        <div className="mt-2 flex justify-between border-t border-zinc-100 pt-2 text-base"><span className="font-black">Total payable</span><span className="font-black text-[#FF6B00]">{rupees(payable)}</span></div>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {([['online', 'Pay online', 'UPI / card'], ['cash', 'Pay cash', 'at the stall']] as const).map(([id, t, sub]) => (
          <button key={id} type="button" onClick={() => setMethod(id)} className={`rounded-2xl border px-3 py-3 text-left ${method === id ? 'border-[#FF6B00] bg-orange-50 ring-1 ring-[#FF6B00]' : 'border-zinc-200 bg-white'}`}>
            <span className="block text-sm font-black text-[#151515]">{t}</span><span className="block text-[11px] font-semibold text-zinc-500">{sub}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-zinc-100 bg-white p-4"><KreyaDayPicker value={day} onChange={setDay} /></div>

      <section className="mt-4 rounded-2xl border border-zinc-100 bg-white p-4">
        {signedIn ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 text-sm"><p className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">Ordering as</p><p className="truncate font-black text-[#151515]">{pass!.guest.name}</p><p className="truncate text-xs text-zinc-500">{pass!.guest.college} · {pass!.guest.phone}</p></div>
            <button onClick={() => { setForm({ name: pass!.guest.name, college: pass!.guest.college, phone: pass!.guest.phone }); clearPass(); }} className="shrink-0 text-xs font-black text-[#FF6B00]">Change</button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-sm font-black text-[#151515]">Tell us who is collecting</p>
            <input className={field} placeholder="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={field} placeholder="College name" autoComplete="organization" value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
            <input className={field} placeholder="Mobile number (10 digits)" inputMode="numeric" autoComplete="tel" maxLength={14} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500"><ShieldCheck className="h-3.5 w-3.5 text-green-600" />Only used so the stall can call you if needed. No sign-up, no password.</p>
          </div>
        )}
      </section>

      {paused && <p className="mt-3 rounded-xl bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-700">{pausedMessage}</p>}
      {err && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{err}</p>}
      <button onClick={pay} disabled={busy || paused || !formOk || gone.length > 0} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B00] py-4 text-base font-black text-white shadow-lg disabled:opacity-50">
        {busy ? <><Loader2 className="h-5 w-5 animate-spin" />Please wait…</> : method === 'cash' ? `Place order · pay ${rupees(payable)} cash at stall` : `Pay ${rupees(payable)}`}
      </button>
      <p className="mt-2 text-center text-[11px] text-zinc-500">{method === 'cash' ? 'Cash at the stall uses the event-day price. Your token appears here once the stall accepts your order (within 90 minutes).' : 'Pay online (UPI / card). Then show your 6-digit code at the stall.'}</p>
    </main>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { isKreyaUnlocked } from '@/features/kreya/unlock';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { kreyaApi, KreyaMenuItem, KreyaOrder, KreyaStall } from '@/features/kreya/services/kreyaApi';

export default function KreyaStallPage() {
  const params = useParams<{ stallId: string }>();
  const stallId = params?.stallId || '';
  const router = useRouter();
  useEffect(() => { if (!isKreyaUnlocked()) router.replace('/app/kreya'); }, [router]);

  const [stall, setStall] = useState<KreyaStall | null>(null);
  const [items, setItems] = useState<KreyaMenuItem[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<'CASH_AT_COUNTER' | 'ONLINE_UPI'>('CASH_AT_COUNTER');
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<KreyaOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!stallId) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [sRes, mRes] = await Promise.all([kreyaApi.getStall(stallId), kreyaApi.getStallMenu(stallId)]);
        if (!active) return;
        setStall(sRes?.stall ?? null);
        setItems(mRes?.items ?? []);
      } catch (e: any) {
        if (active) setError(e?.message || 'Unable to load stall menu.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [stallId]);

  const total = useMemo(
    () => items.reduce((sum, it) => sum + (cart[it.id] || 0) * it.price, 0),
    [items, cart]
  );

  const updateQty = (item: KreyaMenuItem, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, Math.min(item.stock, (prev[item.id] || 0) + delta));
      return { ...prev, [item.id]: next };
    });
  };

  const handleCheckout = async () => {
    const selected = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, quantity]) => ({ itemId, quantity }));
    if (selected.length === 0 || submitting) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await kreyaApi.createOrder({
        stallId,
        items: selected,
        paymentMethod,
        idempotencyKey: `kreya_${stallId}_${Date.now()}`,
      });
      setOrder(res.order);
      setCart({});
    } catch (e: any) {
      setError(e?.message || 'Order failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 space-y-6">
      <Link href="/app/kreya" className="inline-flex items-center gap-1.5 font-poppins text-sm font-medium text-zinc-600 hover:text-[#FF6B00]">
        <ArrowLeft className="h-4 w-4" />
        <span>All KREYA&apos;27 Stalls</span>
      </Link>

      {loading && <p className="font-poppins text-sm text-zinc-500">Loading stall menu...</p>}
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 font-poppins text-sm text-red-700">{error}</p>}

      {stall && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="font-poppins text-2xl font-bold text-zinc-900">{stall.name}</h1>
          {stall.description && <p className="mt-1 font-poppins text-sm text-zinc-500">{stall.description}</p>}
        </section>
      )}

      {order && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 font-poppins font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            <span>Order Placed — {order.id}</span>
          </div>
          <p className="font-poppins text-sm text-emerald-900">
            Total: ₹{order.total} · Ticket Code: <strong>{order.ticketCode}</strong>
          </p>
        </section>
      )}

      <div className="space-y-3">
        {items.map((item) => {
          const qty = cart[item.id] || 0;
          const unavailable = !item.isAvailable || item.stock <= 0;
          return (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white p-4">
              <div>
                <h2 className="font-poppins text-base font-semibold text-zinc-900">{item.name}</h2>
                <p className="font-poppins text-sm font-medium text-[#FF6B00]">₹{item.price}</p>
                {unavailable && <span className="font-poppins text-xs text-red-600">Out of stock</span>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={unavailable || qty === 0}
                  onClick={() => updateQty(item, -1)}
                  aria-label={`Remove ${item.name}`}
                  className="rounded-lg border border-zinc-200 p-1.5 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center font-poppins text-sm font-semibold">{qty}</span>
                <button
                  type="button"
                  disabled={unavailable || qty >= item.stock}
                  onClick={() => updateQty(item, 1)}
                  aria-label={`Add ${item.name}`}
                  className="rounded-lg border border-zinc-200 p-1.5 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {total > 0 && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between font-poppins">
            <span className="text-sm text-zinc-600">Payment Method</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'CASH_AT_COUNTER' | 'ONLINE_UPI')}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm"
            >
              <option value="CASH_AT_COUNTER">Cash at Counter</option>
              <option value="ONLINE_UPI">Online UPI</option>
            </select>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleCheckout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] py-3 font-poppins text-sm font-semibold text-white hover:bg-[#e86000] disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{submitting ? 'Placing Order...' : `Place Order · ₹${total}`}</span>
          </button>
        </section>
      )}
    </main>
  );
}

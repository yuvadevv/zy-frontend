'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star, RotateCcw, Loader2 } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';
import { useFoodCart } from '../store/useFoodCart';
import { APP_ROUTES } from '@/constants/routes';

interface Props {
  orderId: string;
  items: any[];
  isCollected: boolean;
  isFinished: boolean; // collected or cancelled
}

/** After pickup: rate the order. After finishing (picked up / cancelled): order the same dishes again. */
export const FoodOrderFollowUp: React.FC<Props> = ({ orderId, items, isCollected, isFinished }) => {
  const router = useRouter();
  const { addItem } = useFoodCart();
  const [rating, setRating] = useState<number | null>(null);
  const [hover, setHover] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isCollected) return;
    workerClient.fetch(`/api/food/orders/${orderId}/rating`)
      .then((res: any) => {
        const r = (res?.data || res)?.rating;
        if (r) { setRating(r); setSaved(true); }
      })
      .catch(() => {});
  }, [orderId, isCollected]);

  const submit = async (value: number) => {
    if (saved || saving) return;
    setRating(value);
    setSaving(true);
    setNote(null);
    try {
      await workerClient.fetch(`/api/food/orders/${orderId}/rating`, { method: 'POST', body: JSON.stringify({ rating: value }) });
      setSaved(true);
      setNote('Thanks for your feedback!');
    } catch (e: any) {
      setNote(e?.message || 'Could not save your rating.');
      setRating(null);
    } finally {
      setSaving(false);
    }
  };

  const reorder = async () => {
    if (reordering) return;
    setReordering(true);
    setNote(null);
    let added = 0;
    let skipped = 0;
    for (const it of items) {
      const pid = it.product_id || it.productId;
      if (!pid) { skipped++; continue; }
      try {
        const res: any = await workerClient.getFoodProductById(pid);
        const product = (res?.data || res)?.product;
        if (product && product.isAvailable !== false && (product.stock === undefined || product.stock > 0)) {
          addItem(product, Math.min(it.quantity || 1, product.stock ?? 10));
          added++;
        } else {
          skipped++;
        }
      } catch {
        skipped++;
      }
    }
    setReordering(false);
    if (added > 0) {
      router.push(APP_ROUTES.FOOD?.CART || '/app/campus-food/cart');
    } else {
      setNote('These dishes are not available right now.');
    }
    if (added > 0 && skipped > 0) setNote(`${skipped} dish(es) were unavailable and skipped.`);
  };

  if (!isFinished) return null;

  return (
    <div className="p-3.5 rounded-2xl bg-white border border-gray-150 flex flex-col gap-3">
      {isCollected && (
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            {saved ? 'Your rating' : 'How was your food?'}
          </span>
          <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                disabled={saved || saving}
                onMouseEnter={() => !saved && setHover(n)}
                onClick={() => submit(n)}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
                className="p-0.5 active:scale-90 transition disabled:cursor-default"
              >
                <Star className={`w-7 h-7 ${(hover || rating || 0) >= n ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        onClick={reorder}
        disabled={reordering}
        className="w-full py-2.5 rounded-xl bg-[#151515] text-white text-xs font-black flex items-center justify-center gap-1.5 active:scale-[0.98] transition disabled:opacity-60"
      >
        {reordering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
        <span>Order these dishes again</span>
      </button>
      {note && <p className="text-[11px] font-bold text-center text-gray-600">{note}</p>}
    </div>
  );
};

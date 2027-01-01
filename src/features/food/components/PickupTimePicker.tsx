'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Zap, Loader2 } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

export type PickupChoice = { type: 'quick'; minutes: number } | { type: 'slot'; slotId: string } | { type: 'day'; date: string };

interface SlotOptions {
  quick: { id: string; minutes: number; label: string; clock: string }[];
  slots: { id: string; label: string; remaining: number | null; full: boolean; pickupAt: number }[];
  serverTime?: number;
}

const NEAR_WINDOW_MS = 5 * 60 * 60 * 1000; // show slots starting within the next 5 hours first

/** Student picks WHEN they will come to collect: in 5 / 15 / 30 minutes, or one of the counter's time slots. */
export function PickupTimePicker({ vendorIds, value, onChange }: { vendorIds: string[]; value: PickupChoice | null; onChange: (c: PickupChoice | null) => void }) {
  const [opts, setOpts] = useState<SlotOptions | null>(null);
  const [showMore, setShowMore] = useState(false);
  const key = vendorIds.join(',');

  const load = useCallback(async () => {
    try {
      const res = await workerClient.getFoodPickupSlots(vendorIds);
      setOpts((res?.data || res) as SlotOptions);
    } catch {
      // keep whatever we had; quick options below still let the student order
    }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000); // slots fill up and start; keep the list honest
    return () => clearInterval(t);
  }, [load]);

  // default choice
  useEffect(() => {
    if (!opts) return;
    if (!value) onChange({ type: 'quick', minutes: 15 });
    else if (value.type === 'slot' && !opts.slots.some((s) => s.id === value.slotId && !s.full)) onChange({ type: 'quick', minutes: 15 });
  }, [opts]); // eslint-disable-line react-hooks/exhaustive-deps

  const now = opts?.serverTime ?? Date.now();
  const nearSlots = (opts?.slots || []).filter((s) => s.pickupAt <= now + NEAR_WINDOW_MS);
  const laterSlots = (opts?.slots || []).filter((s) => s.pickupAt > now + NEAR_WINDOW_MS);
  const selectedLater = value?.type === 'slot' && laterSlots.some((s) => s.id === value.slotId);
  const visibleSlots = showMore || selectedLater ? [...nearSlots, ...laterSlots] : nearSlots;
  const selectedQuick = value?.type === 'quick' ? value.minutes : null;
  const selectedSlot = value?.type === 'slot' ? value.slotId : null;

  return (
    <section className="flex flex-col gap-2.5" aria-label="Pickup time">
      <span className="text-[11px] font-black uppercase tracking-wider text-gray-500 px-0.5 flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5" /> When will you pick up?
      </span>

      {!opts ? (
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 py-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading pickup times…</div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {opts.quick.map((q) => {
              const on = selectedQuick === q.minutes;
              return (
                <button key={q.id} type="button" onClick={() => onChange({ type: 'quick', minutes: q.minutes })}
                  className={`rounded-2xl border px-2 py-3 text-center transition-all ${on ? 'bg-orange-50 border-[#FF6B00] ring-1 ring-[#FF6B00]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                  <span className="flex items-center justify-center gap-1 text-[13px] font-extrabold text-gray-900"><Zap className="w-3.5 h-3.5 text-[#FF6B00]" />{q.minutes} min</span>
                  <span className="block text-[11px] font-semibold text-gray-500 mt-0.5">{q.clock}</span>
                </button>
              );
            })}
          </div>

          {(opts.slots.length > 0) && (
            <div>
              <p className="text-[11px] font-bold text-gray-500 mb-1.5 px-0.5">Or choose a time slot</p>
              <div className="grid grid-cols-2 gap-2">
                {visibleSlots.map((s) => {
                  const on = selectedSlot === s.id;
                  return (
                    <button key={s.id} type="button" disabled={s.full} onClick={() => onChange({ type: 'slot', slotId: s.id })}
                      className={`rounded-2xl border px-3 py-2.5 text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed ${on ? 'bg-orange-50 border-[#FF6B00] ring-1 ring-[#FF6B00]' : 'bg-white border-gray-200 hover:border-gray-300'}`}>
                      <span className="block text-[13px] font-extrabold text-gray-900">{s.label}</span>
                      <span className={`block text-[11px] font-semibold mt-0.5 ${s.full ? 'text-rose-600' : s.remaining != null && s.remaining <= 3 ? 'text-amber-600' : 'text-gray-500'}`}>
                        {s.full ? 'Full' : s.remaining != null ? `${s.remaining} left` : 'Available'}
                      </span>
                    </button>
                  );
                })}
              </div>
              {laterSlots.length > 0 && !showMore && !selectedLater && (
                <button type="button" onClick={() => setShowMore(true)} className="mt-2 w-full rounded-xl border border-dashed border-gray-300 py-2 text-[12px] font-bold text-gray-600 hover:border-[#FF6B00] hover:text-[#FF6B00]">
                  ＋ More slots ({laterSlots.length})
                </button>
              )}
              {nearSlots.length === 0 && !showMore && laterSlots.length > 0 && <p className="text-[11px] text-gray-500 mt-1.5">No slots in the next 5 hours.</p>}
            </div>
          )}
          <p className="text-[11px] text-gray-500 px-0.5">Show your code at the counter in this time. Your food will be ready then.</p>
        </>
      )}
    </section>
  );
}

'use client';

import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { kreyaApi } from '@/features/kreya/services/kreyaApi';
import type { PickupChoice } from './PickupTimePicker';

const FALLBACK = ['2027-01-06', '2027-01-07', '2027-01-08'];

/** KREYA fest: no clock time. The student only taps the fest day they will collect on. */
export function KreyaDayPicker({ value, onChange }: { value: PickupChoice | null; onChange: (c: PickupChoice | null) => void }) {
  const { data } = useQuery({ queryKey: ['kreya-event'], queryFn: kreyaApi.getEvent, staleTime: 60000 });
  const days = (data?.event?.festDays?.length ? data.event.festDays.map((d: any) => d.date as string) : FALLBACK);
  const selected = value?.type === 'day' ? value.date : null;

  useEffect(() => {
    if (selected && days.includes(selected)) return;
    const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const pick = days.find((d: string) => d >= today) || days[days.length - 1];
    if (pick) onChange({ type: 'day', date: pick });
  }, [days.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="flex flex-col gap-2" aria-label="Collect on">
      <span className="flex items-center gap-1.5 px-0.5 text-[11px] font-black uppercase tracking-wider text-gray-500">
        <CalendarDays className="h-3.5 w-3.5" /> Which day will you collect?
      </span>
      <div className="grid grid-cols-3 gap-2">
        {days.map((d: string) => {
          const dt = new Date(d + 'T00:00:00');
          const on = selected === d;
          return (
            <button key={d} type="button" onClick={() => onChange({ type: 'day', date: d })}
              className={`rounded-2xl border px-2 py-2.5 text-center transition-all ${on ? 'border-[#FF6B00] bg-orange-50 ring-1 ring-[#FF6B00]' : 'border-gray-200 bg-white'}`}>
              <span className="block text-[10px] font-bold uppercase text-gray-500">{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <span className="block text-base font-black leading-tight text-gray-900">{dt.getDate()}</span>
              <span className="block text-[11px] font-bold text-[#FF6B00]">{dt.toLocaleDateString('en-IN', { month: 'short' })}</span>
            </button>
          );
        })}
      </div>
      <p className="px-0.5 text-[11px] font-medium text-zinc-500">This is just your plan. You can use it on any fest day until you use it.</p>
    </section>
  );
}

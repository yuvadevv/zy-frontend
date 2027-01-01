'use client';

import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { guestApi } from '../api';
import { useGuestCart } from '../store';

/** A visitor whose pass is gone (other browser, cleared data) gets their orders back with mobile number + name or token. */
export function FindMyOrders() {
  const setPass = useGuestCart((s) => s.setPass);
  const [phone, setPhone] = useState('');
  const [check, setCheck] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ok = /^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')) && check.trim().length >= 3;

  const find = async () => {
    if (!ok || busy) return;
    setBusy(true); setErr('');
    try { setPass(await guestApi.recover({ phone, check })); }
    catch (e: any) { setErr(e?.message || 'Could not find your orders. Please try again.'); }
    finally { setBusy(false); }
  };

  return (
    <section className="mt-5 rounded-2xl border border-zinc-100 bg-white p-4 text-left">
      <p className="flex items-center gap-1.5 text-sm font-black text-[#151515]"><Search className="h-4 w-4 text-[#FF6B00]" />Find my orders</p>
      <p className="mt-0.5 text-xs text-zinc-500">Ordered on another browser or phone? Enter your mobile number and the name you used, or one of your token numbers.</p>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" placeholder="Mobile number (10 digits)" className="mt-3 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm" />
      <input value={check} onChange={(e) => setCheck(e.target.value)} placeholder="Your name, or a token like F02-014" className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-2.5 text-sm" />
      {err && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{err}</p>}
      <button onClick={find} disabled={!ok || busy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] py-2.5 text-sm font-black text-white disabled:opacity-40">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Show my orders
      </button>
    </section>
  );
}

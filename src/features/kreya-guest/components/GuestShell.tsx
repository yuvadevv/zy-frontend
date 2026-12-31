'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Check, Loader2, Receipt, ShoppingBag } from 'lucide-react';
import { useGuestCart, passIsValid } from '../store';
import { rupees } from '@/features/kreya/services/kreyaApi';

/** Frame for the QR (no app, no login) pages: header, "have the app?" hint and the cart bar. */
export function GuestShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const items = useGuestCart((s) => s.items);
  const pass = useGuestCart((s) => s.pass);
  const [mounted, setMounted] = useState(false);
  const [hasAppLogin, setHasAppLogin] = useState(false);
  const [justOrdered, setJustOrdered] = useState(false);
  const router = useRouter();
  useEffect(() => {
    setMounted(true);
    setJustOrdered(new URLSearchParams(window.location.search).get('new') === '1');
    // Only a USABLE app login counts: a token that is still valid, or a refresh cookie that can renew it.
    // A stale cookie must not send a visitor to the login screen instead of the quick order page.
    const m = document.cookie.match(/(?:^|;\s*)bl_auth_token=([^;]+)/);
    let ok = false;
    if (m) {
      try {
        const p = JSON.parse(atob(decodeURIComponent(m[1]).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        ok = !p.exp || p.exp * 1000 > Date.now() + 60000;
      } catch { ok = false; }
      if (!ok) ok = /(?:^|;\s*)bl_refresh_token=/.test(document.cookie) || !!localStorage.getItem('bl_session_refresh_token');
    }
    setHasAppLogin(ok);
  }, []);

  // Someone who already has the app and is signed in: scanning a stall QR sends them to the same stall INSIDE the app.
  // (Visitors without the app never have this cookie, so they stay on this quick 3-step page.)
  const appTarget = (() => {
    if (pathname === '/kreya') return '/app/kreya';
    const m = pathname.match(/^\/kreya\/([^/]+)$/);
    return m && m[1] !== 'checkout' && m[1] !== 'orders' ? `/app/kreya/${m[1]}` : null;
  })();
  const toApp = mounted && hasAppLogin && !!appTarget;
  useEffect(() => { if (toApp && appTarget) router.replace(appTarget); }, [toApp, appTarget, router]);

  // 3 steps: pick food, your details, pay and collect
  const onHome = pathname === '/kreya' || pathname === '/kreya/';
  const onOrders = pathname.startsWith('/kreya/orders');
  // The progress bar only makes sense while ordering. Opening "My orders" must not show every step as already done.
  const showSteps = !onOrders || justOrdered;
  const goBack = () => { if (window.history.length > 1) router.back(); else router.push('/kreya'); };
  const step = pathname.startsWith('/kreya/orders') ? 3 : pathname.startsWith('/kreya/checkout') ? 2 : 1;
  if (toApp) return <div className="flex min-h-screen items-center justify-center gap-2 text-sm font-bold text-zinc-600"><Loader2 className="h-5 w-5 animate-spin text-[#FF6B00]" /> Opening in the BLINTZY app…</div>;
  const count = mounted ? items.reduce((n, i) => n + i.qty, 0) : 0;
  const total = mounted ? items.reduce((n, i) => n + i.qty * i.price, 0) : 0;
  const showBar = count > 0 && !pathname.startsWith('/kreya/checkout') && !pathname.startsWith('/kreya/orders');
  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl bg-[#FAFAF8] pb-28 font-poppins">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
        {!onHome && <button type="button" onClick={goBack} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-[#151515] active:scale-95"><ArrowLeft className="h-4 w-4" /></button>}
        <Link href="/kreya" className="flex items-baseline gap-1.5">
          <span className="text-lg font-black tracking-tight text-[#151515]">BLINTZY</span>
          <span className="rounded-md bg-[#FF6B00] px-1.5 py-0.5 text-[11px] font-black text-white">KREYA&apos;27</span>
        </Link>
        </div>
        <div className="flex items-center gap-2">
          {mounted && passIsValid(pass) && <span className="hidden max-w-[120px] truncate text-xs font-semibold text-zinc-500 sm:block">Hi, {pass!.guest.name.split(' ')[0]}</span>}
          <Link href="/kreya/orders" className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-bold text-[#151515]"><Receipt className="h-3.5 w-3.5" />My orders</Link>
        </div>
      </header>
      {showSteps && <ol className="mx-4 mt-3 flex items-center gap-1.5 text-[11px] font-black" aria-label="Steps">
        {['Pick food', 'Your details', 'Pay & collect'].map((label, i) => {
          const n = i + 1; const done = step > n; const on = step === n;
          return (
            <li key={label} className="flex flex-1 items-center gap-1.5">
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${done ? 'bg-green-500 text-white' : on ? 'bg-[#FF6B00] text-white' : 'bg-zinc-200 text-zinc-500'}`}>{done ? <Check className="h-3 w-3" /> : n}</span>
              <span className={on ? 'text-[#151515]' : 'text-zinc-400'}>{label}</span>
              {n < 3 && <span className="h-px flex-1 bg-zinc-200" />}
            </li>
          );
        })}
      </ol>}
      {children}
      {showBar && (
        <Link href="/kreya/checkout" className="fixed inset-x-0 bottom-3 z-40 mx-auto flex w-[calc(100%-1.5rem)] max-w-3xl items-center justify-between rounded-2xl bg-[#FF6B00] px-4 py-3.5 text-white shadow-xl">
          <span className="flex items-center gap-2 text-sm font-black"><ShoppingBag className="h-5 w-5" />{count} item{count > 1 ? 's' : ''} · {rupees(total)}</span>
          <span className="text-sm font-black">View cart →</span>
        </Link>
      )}
    </div>
  );
}

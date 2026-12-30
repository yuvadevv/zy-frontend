'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowDown, Copy, Download, ExternalLink, Share, X } from 'lucide-react';

const KEY = 'bl_install_dismissed_at';
const HIDE_DAYS = 3;
const HIDDEN_ON = ['/admin', '/vendor', '/install', '/kreya'];

type Kind = 'android' | 'ios' | 'ios-inapp' | null;

function detect(): Kind {
  const ua = navigator.userAgent || '';
  if (process.env.NODE_ENV !== 'production') { const f = new URLSearchParams(window.location.search).get('platform'); if (f === 'ios' || f === 'ios-inapp') return f; } // local preview only
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
  if (standalone) return null;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
  if (ios) {
    // Apps like WhatsApp / Instagram / Gmail open links in their own mini browser: no "Add to Home Screen" there.
    // A real browser (Safari, Chrome, Edge on iPhone) always has the word "Safari" in its identity; mini browsers do not.
    const inApp = !/Safari/i.test(ua) || /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|Twitter|LinkedIn|GSA\/|MicroMessenger|WhatsApp|Telegram/i.test(ua);
    return inApp ? 'ios-inapp' : 'ios';
  }
  return null; // Android / desktop decided by the browser's own install event
}

/** Shows the right "install the app" help at the right time. Android: a real one-tap install. iPhone: a guided card pointing at the Share button. */
export function InstallBanner() {
  const pathname = usePathname() || '';
  const [kind, setKind] = useState<Kind>(null);
  const [prompt, setPrompt] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try { const t = Number(localStorage.getItem(KEY) || 0); if (t && Date.now() - t < HIDE_DAYS * 86400000) return; } catch { /* ignore */ }
    const k = detect();
    setKind(k);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (k) timer = setTimeout(() => setOpen(true), 4000);
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e); setKind('android'); timer = setTimeout(() => setOpen(true), 2500); };
    const onInstalled = () => { setOpen(false); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { if (timer) clearTimeout(timer); window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  if (!open || !kind || HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(p + '/'))) return null;
  const close = () => { setOpen(false); try { localStorage.setItem(KEY, String(Date.now())); } catch { /* ignore */ } };
  const lift = pathname.startsWith('/app') ? 'bottom-20' : 'bottom-3'; // stay clear of the app's bottom menu
  const here = typeof window !== 'undefined' ? window.location.href : '';
  const safariUrl = here.replace(/^https?:\/\//, 'x-safari-https://');

  const doInstall = async () => {
    if (!prompt) return;
    try { await prompt.prompt(); await prompt.userChoice; } catch { /* ignore */ }
    setPrompt(null); close();
  };

  return (
    <div className={`fixed inset-x-0 ${lift} z-[60] mx-auto w-[calc(100%-1.5rem)] max-w-md`} role="dialog" aria-label="Install BLINTZY">
      <div className="relative rounded-2xl border border-orange-100 bg-white p-4 shadow-2xl">
        <button onClick={close} aria-label="Not now" className="absolute right-2.5 top-2.5 rounded-full p-1 text-zinc-400 hover:bg-zinc-100"><X className="h-4 w-4" /></button>
        <div className="flex items-center gap-3 pr-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192x192.png" alt="" className="h-11 w-11 rounded-xl" />
          <div className="min-w-0"><p className="text-sm font-black text-[#151515]">Get the BLINTZY app</p><p className="text-xs text-zinc-500">Faster, one tap from your home screen.</p></div>
        </div>

        {kind === 'android' && (
          <button onClick={doInstall} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] py-3 text-sm font-black text-white"><Download className="h-4 w-4" />Install now</button>
        )}

        {kind === 'ios' && (
          <>
            <ol className="mt-3 space-y-2 text-[13px] font-semibold text-[#151515]">
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF6B00] text-xs font-black text-white">1</span><span>Tap the <b>Share</b> button <Share className="inline h-4 w-4 -translate-y-0.5 text-[#007AFF]" /> at the bottom of Safari. <span className="text-zinc-500">(If you only see <b>•••</b>, tap it first.)</span></span></li>
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF6B00] text-xs font-black text-white">2</span><span>Scroll and tap <b>Add to Home Screen</b></span></li>
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF6B00] text-xs font-black text-white">3</span><span>Tap <b>Add</b>. Done!</span></li>
            </ol>
            <Link href="/install" className="mt-2 inline-block text-xs font-black text-[#FF6B00] underline">See pictures of each step</Link>
            <div className="mt-2 flex justify-center text-[#FF6B00]"><ArrowDown className="h-6 w-6 animate-bounce" aria-hidden /></div>
          </>
        )}

        {kind === 'ios-inapp' && (
          <>
            <p className="mt-3 text-[13px] font-semibold text-[#151515]">You opened this inside another app (WhatsApp, Instagram…). iPhone only allows installing from <b>Safari</b>.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={safariUrl} className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] py-3 text-sm font-black text-white"><ExternalLink className="h-4 w-4" />Open in Safari</a>
              <button onClick={async () => { try { await navigator.clipboard.writeText(here); setCopied(true); } catch { /* ignore */ } }} className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 py-3 text-sm font-black text-[#151515]"><Copy className="h-4 w-4" />{copied ? 'Copied! Paste in Safari' : 'Copy link'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

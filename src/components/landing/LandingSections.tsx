'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight, Utensils, Printer, PartyPopper, Coins, Bus, Store, Clock, KeyRound, CheckCircle2,
  ShoppingBag, CreditCard, Smartphone, Share2, PlusSquare, Users, Sparkles, Download, Zap, ShieldCheck,
} from 'lucide-react';

const ORANGE = '#FF6B00';

const fade = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};
const now = (i = 0) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, ease: 'easeOut' as const, delay: 0.05 + i * 0.09 },
});
const up = (i = 0) => ({
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5, ease: 'easeOut' as const, delay: Math.min(i, 6) * 0.08 },
});

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={fade} className={className}>
      {children}
    </motion.div>
  );
}

function Heading({ eyebrow, title, sub, light = false }: { eyebrow: string; title: React.ReactNode; sub?: string; light?: boolean }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center">
      <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${light ? 'bg-white/10 text-orange-300' : 'bg-orange-50 text-[#FF6B00]'}`}>{eyebrow}</span>
      <h2 className={`mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-[44px] lg:leading-[1.1] ${light ? 'text-white' : 'text-[#171717]'}`}>{title}</h2>
      {sub && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${light ? 'text-white/70' : 'text-[#737373]'}`}>{sub}</p>}
    </Reveal>
  );
}

/* ───────────────────────── HERO ───────────────────────── */
export function LandingHero() {
  return (
    <section className="relative overflow-hidden bg-white pt-28 pb-16 sm:pt-32 lg:pb-24">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-orange-200/40 blur-[120px]" />
        <div className="absolute bottom-0 left-[-10%] h-[420px] w-[420px] rounded-full bg-amber-100/60 blur-[110px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#00000008_1px,transparent_1px)] [background-size:22px_22px]" />
      </div>

      <div className="container relative mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <motion.span {...now(0)} className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#C2410C]">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
            Live at RCE, Eluru · KREYA&apos;27 food stalls open
          </motion.span>

          <motion.h1 {...now(1)} className="mt-6 text-[40px] font-black leading-[1.04] tracking-tight text-[#171717] sm:text-6xl lg:text-[68px]">
            Order food. Print documents.
            <span className="block bg-gradient-to-r from-[#FF6B00] to-[#FF9A3D] bg-clip-text text-transparent">Skip every queue.</span>
          </motion.h1>

          <motion.p {...now(2)} className="mt-6 max-w-xl text-lg leading-relaxed text-[#525252]">
            BLINTZY is the campus app for food and printing. Order from canteens and fest stalls, pay online, and collect with one simple 6-digit code. Earn coins when friends join.
          </motion.p>

          <motion.div {...now(3)} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/app/login" className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF6B00] px-7 py-4 text-base font-extrabold text-white shadow-xl shadow-orange-500/30 transition hover:bg-[#e05e00] active:scale-[0.98]">
              Open BLINTZY <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </Link>
            <Link href="/install" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#E5E5E5] bg-white px-7 py-4 text-base font-extrabold text-[#171717] transition hover:border-[#FF6B00] hover:text-[#FF6B00] active:scale-[0.98]">
              <Download className="h-5 w-5" /> Install the app
            </Link>
          </motion.div>

          <motion.ul {...now(4)} className="mt-9 grid max-w-xl grid-cols-3 gap-3">
            {[
              { i: KeyRound, t: 'One-time', s: '6-digit pickup code' },
              { i: Zap, t: 'Zero queue', s: 'order from your seat' },
              { i: Coins, t: 'Earn coins', s: 'refer & save on food' },
            ].map(({ i: Icon, t, s }) => (
              <li key={t} className="rounded-2xl border border-[#EFEFEF] bg-white/80 p-3.5 shadow-sm backdrop-blur">
                <Icon className="h-5 w-5 text-[#FF6B00]" />
                <p className="mt-2 text-sm font-extrabold text-[#171717]">{t}</p>
                <p className="text-[11px] leading-snug text-[#737373]">{s}</p>
              </li>
            ))}
          </motion.ul>
        </div>

        <PhoneMock />
      </div>
    </section>
  );
}

function PhoneMock() {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      <div className="absolute -inset-6 rounded-[60px] bg-gradient-to-br from-orange-300/50 to-amber-200/30 blur-3xl" />
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} className="relative rounded-[46px] border-[10px] border-[#171717] bg-[#171717] shadow-2xl shadow-orange-900/25">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#171717]" />
        <div className="overflow-hidden rounded-[36px] bg-[#FAFAF9]">
          <div className="bg-gradient-to-br from-[#FF6B00] to-[#FF9A3D] px-5 pb-5 pt-9 text-white">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">RCE presents</p>
            <p className="text-2xl font-black tracking-tight">KREYA&apos;27</p>
            <p className="text-xs font-semibold text-white/85">Food stalls · order from your seat</p>
          </div>
          <div className="space-y-3 p-4">
            {[
              { n: 'Chicken Biryani', s: 'Biryani Hub', p: '₹120' },
              { n: 'Choco Lava Cake', s: 'Chill Zone', p: '₹80' },
            ].map((d) => (
              <div key={d.n} className="flex items-center gap-3 rounded-2xl border border-[#EFEFEF] bg-white p-2.5 shadow-sm">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-orange-50"><Utensils className="h-6 w-6 text-[#FF6B00]" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-[#171717]">{d.n}</p>
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]"><Store className="h-3 w-3" />{d.s}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-[#171717]">{d.p}</p>
                  <span className="mt-1 inline-block rounded-lg bg-[#FF6B00] px-3 py-1 text-[11px] font-black text-white">ADD</span>
                </div>
              </div>
            ))}
            <div className="rounded-2xl bg-[#171717] p-4 text-center text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">Your pickup code</p>
              <p className="mt-1 font-mono text-4xl font-black tracking-[0.22em] text-[#FF9A3D]">482913</p>
              <p className="mt-1 text-[10px] text-white/60">Say it at the counter. Works only once.</p>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }} className="absolute -left-4 top-28 hidden rounded-2xl border border-emerald-100 bg-white px-3.5 py-2.5 shadow-xl sm:flex sm:items-center sm:gap-2 lg:-left-10">
        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        <div><p className="text-xs font-extrabold text-[#171717]">Order ready</p><p className="text-[10px] text-[#737373]">Collect at Biryani Hub</p></div>
      </motion.div>
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }} className="absolute -right-3 bottom-24 hidden rounded-2xl border border-amber-100 bg-white px-3.5 py-2.5 shadow-xl sm:flex sm:items-center sm:gap-2 lg:-right-8">
        <Coins className="h-5 w-5 text-amber-500" />
        <div><p className="text-xs font-extrabold text-[#171717]">+20 coins</p><p className="text-[10px] text-[#737373]">Friend joined</p></div>
      </motion.div>
    </div>
  );
}

/* ───────────────────────── SERVICES ───────────────────────── */
const SERVICES = [
  { icon: Utensils, title: 'Campus Food', text: 'Order from campus canteens, pick a pickup time, pay online and collect with a 6-digit code.', tag: 'Live', cta: 'Order food', href: '/app/login', tint: 'from-orange-50 to-white', ic: 'bg-orange-100 text-[#FF6B00]' },
  { icon: PartyPopper, title: "KREYA'27 Fest Stalls", text: 'Every fest food stall in one place. Combos, coupons and live "items left" counts.', tag: 'Live', cta: 'See stalls', href: '/app/login', tint: 'from-rose-50 to-white', ic: 'bg-rose-100 text-rose-600' },
  { icon: Printer, title: 'Print & Documents', text: 'Upload a PDF, choose colour, sides and binding, and get it delivered to your block.', tag: 'Live', cta: 'Start printing', href: '/app/login', tint: 'from-sky-50 to-white', ic: 'bg-sky-100 text-sky-600' },
  { icon: Coins, title: 'Coins & Referrals', text: 'Invite friends and earn BLINTZY coins. Use coins to pay part of your next food bill.', tag: 'Live', cta: 'Start earning', href: '/app/login', tint: 'from-amber-50 to-white', ic: 'bg-amber-100 text-amber-600' },
  { icon: Bus, title: 'College Bus Tracking', text: 'Routes, stops and timings for daily commuters.', tag: 'Coming soon', cta: '', href: '', tint: 'from-slate-50 to-white', ic: 'bg-slate-100 text-slate-500' },
];

export function LandingServices() {
  return (
    <section id="services" className="bg-[#FAFAF9] py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <Heading eyebrow="What you can do" title={<>One app for <span className="text-[#FF6B00]">everyday campus life</span></>} sub="Food, fest stalls, printing and rewards. Everything is live today except bus tracking." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, idx) => {
            const live = s.tag === 'Live';
            const Card = (
              <motion.div {...up(idx)} className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#EDEDED] bg-gradient-to-br ${s.tint} p-6 shadow-sm transition duration-300 ${live ? 'hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-orange-100' : 'opacity-80'}`}>
                <div className="flex items-start justify-between">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${s.ic}`}><s.icon className="h-6 w-6" /></span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${live ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{s.tag}</span>
                </div>
                <h3 className="mt-5 text-xl font-black tracking-tight text-[#171717]">{s.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#737373]">{s.text}</p>
                {live && <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#FF6B00]">{s.cta}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>}
              </motion.div>
            );
            return live ? <Link key={s.title} href={s.href} className="block">{Card}</Link> : <div key={s.title} className="sm:col-span-2 lg:col-span-2">{Card}</div>;
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── KREYA SPOTLIGHT ───────────────────────── */
export function LandingKreya() {
  return (
    <section id="kreya" className="bg-white py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-[#111] text-white shadow-2xl">
            <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#FF6B00]/30 blur-[110px]" />
            <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-rose-500/20 blur-[100px]" />
            <div className="relative grid items-center gap-10 p-7 sm:p-12 lg:grid-cols-2">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-orange-300"><PartyPopper className="h-3.5 w-3.5" />RCE cultural fest</span>
                <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">KREYA<span className="text-[#FF6B00]">&apos;27</span> food stalls, <span className="text-[#FF9A3D]">zero queue.</span></h2>
                <p className="mt-4 max-w-lg text-base leading-relaxed text-white/70">Browse every stall, add dishes from different stalls to one cart, and pay once. Each stall gets its own order, so food comes out fast.</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    [Store, 'Every stall in one app'],
                    [ShoppingBag, 'Combos & festival coupons'],
                    [Clock, 'Live "items left" counts'],
                    [KeyRound, 'Simple 6-digit pickup code'],
                  ].map(([I, t]: any) => (
                    <li key={t} className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2.5 text-sm font-semibold text-white/90 ring-1 ring-white/10"><I className="h-4 w-4 text-[#FF9A3D]" />{t}</li>
                  ))}
                </ul>
                <Link href="/app/login" className="group mt-8 inline-flex items-center gap-2 rounded-2xl bg-[#FF6B00] px-7 py-4 text-base font-extrabold text-white shadow-xl shadow-orange-600/30 transition hover:bg-[#e05e00]">
                  Order from KREYA&apos;27 <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </Link>
              </div>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/banners/banner_kreya_fest.webp" alt="KREYA'27 fest food stalls at RCE" loading="lazy" className="aspect-[16/10] w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/10" />
                <div className="absolute -bottom-4 left-4 flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[#171717] shadow-xl">
                  <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
                  <span className="text-xs font-extrabold">Stalls open now</span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── HOW IT WORKS ───────────────────────── */
const STEPS = [
  { icon: ShoppingBag, t: 'Pick your food', d: 'Browse canteens or KREYA stalls and add dishes to your cart.' },
  { icon: Clock, t: 'Choose pickup time', d: 'Select 5, 15 or 30 minutes so it is hot when you arrive.' },
  { icon: CreditCard, t: 'Pay online', d: 'Use UPI or card. Apply a coupon or your coins to pay less.' },
  { icon: KeyRound, t: 'Show your code', d: 'Say your 6-digit code at the counter. Staff match it and hand over your food.' },
];

export function LandingHowItWorks() {
  return (
    <section id="how-it-works" className="bg-[#FAFAF9] py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <Heading eyebrow="How it works" title={<>From craving to counter in <span className="text-[#FF6B00]">four steps</span></>} sub="No waiting in line. No cash. Each code works once and is never reused." />
        <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="pointer-events-none absolute left-[12%] right-[12%] top-[34px] hidden h-px bg-gradient-to-r from-transparent via-orange-300 to-transparent lg:block" />
          {STEPS.map((s, i) => (
            <motion.li key={s.t} {...up(i)} className="relative rounded-3xl border border-[#EDEDED] bg-white p-6 text-center shadow-sm">
              <span className="relative mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6B00] to-[#FF9A3D] text-white shadow-lg shadow-orange-300/60">
                <s.icon className="h-7 w-7" />
                <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#171717] text-xs font-black text-white ring-2 ring-white">{i + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-black text-[#171717]">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#737373]">{s.d}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── COINS & REFERRAL ───────────────────────── */
export function LandingCoins() {
  return (
    <section id="coins" className="bg-white py-20 sm:py-24">
      <div className="container mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
        <Reveal>
          <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-amber-700">Coins & referrals</span>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#171717] sm:text-4xl lg:text-[44px] lg:leading-[1.1]">Invite friends. <span className="text-[#FF6B00]">Eat for less.</span></h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-[#737373] sm:text-lg">Share your code. When a friend installs BLINTZY and signs up with it, you both get coins right away. Spend coins on your next food order.</p>
          <ol className="mt-7 space-y-3">
            {[
              [Share2, 'Share your code or the install link'],
              [Smartphone, 'Friend installs the app and signs up with your code'],
              [Coins, 'You both get coins instantly, no order needed'],
              [ShoppingBag, 'Use coins to pay part of your next food bill'],
            ].map(([I, t]: any, i) => (
              <li key={t} className="flex items-center gap-3.5 rounded-2xl border border-[#EDEDED] bg-[#FAFAF9] px-4 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><I className="h-4.5 w-4.5" /></span>
                <span className="text-sm font-bold text-[#171717]"><span className="mr-1.5 text-[#FF6B00]">{i + 1}.</span>{t}</span>
              </li>
            ))}
          </ol>
          <Link href="/app/login" className="group mt-8 inline-flex items-center gap-2 rounded-2xl bg-[#171717] px-7 py-4 text-base font-extrabold text-white transition hover:bg-black">
            Get my referral code <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </Link>
        </Reveal>

        <Reveal>
          <div className="relative rounded-[32px] border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-6 shadow-xl shadow-orange-100/60 sm:p-8">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-black text-[#171717]"><Users className="h-4 w-4 text-[#FF6B00]" />Top referrers</p>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">Campus leaderboard</span>
            </div>
            <div className="mt-8 flex items-end justify-center gap-3">
              {[
                { h: 'h-24', r: 2, g: 'from-slate-200 to-slate-300', c: 'text-slate-700' },
                { h: 'h-32', r: 1, g: 'from-amber-300 to-[#FF6B00]', c: 'text-amber-950' },
                { h: 'h-20', r: 3, g: 'from-orange-200 to-orange-300', c: 'text-orange-900' },
              ].map((p) => (
                <div key={p.r} className="flex w-24 flex-col items-center">
                  <span className={`mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-sm font-black ring-2 ${p.r === 1 ? 'ring-amber-300' : 'ring-slate-200'}`}>{p.r === 1 ? '👑' : '🎓'}</span>
                  <div className={`${p.h} flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b ${p.g} pt-2 text-2xl font-black ${p.c}`}>{p.r}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-[#EFEFEF]"><p className="text-2xl font-black text-[#FF6B00]">20</p><p className="text-[11px] font-semibold text-[#737373]">coins per friend who joins</p></div>
              <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-[#EFEFEF]"><p className="text-2xl font-black text-[#171717]">₹1</p><p className="text-[11px] font-semibold text-[#737373]">worth of coins per referral</p></div>
            </div>
            <p className="mt-3 text-center text-[11px] text-[#A3A3A3]">Rewards are set by BLINTZY and can change. See the app for the current values.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── PRINTING ───────────────────────── */
export function LandingPrint() {
  return (
    <section id="print" className="bg-[#FAFAF9] py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <Heading eyebrow="Print & documents" title={<>Print from your phone, <span className="text-[#FF6B00]">delivered to your block</span></>} sub="Lab records, manuals, assignments and hall tickets. Upload once, see the price, and receive it on campus." />
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { i: Smartphone, t: 'Upload a PDF', d: 'Pick colour or black & white, single or double sided, binding and copies.' },
            { i: ShieldCheck, t: 'Clear pricing', d: 'See the exact price in rupees before you confirm. Files are removed after printing.' },
            { i: Printer, t: 'Delivered to you', d: 'Follow your order from received to printing to delivered, right in the app.' },
          ].map((c, i) => (
            <motion.div key={c.t} {...up(i)} className="rounded-3xl border border-[#EDEDED] bg-white p-6 shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600"><c.i className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-black text-[#171717]">{c.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#737373]">{c.d}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── INSTALL ───────────────────────── */
export function LandingInstall() {
  const ios = ['Open blintzy.com/install in Safari', 'Tap the Share button', 'Tap “Add to Home Screen”', 'Tap “Add”'];
  const android = ['Open blintzy.com/install in Chrome', 'Tap Install BLINTZY', 'Confirm', 'Open from your home screen'];
  return (
    <section id="install" className="bg-white py-20 sm:py-24">
      <div className="container mx-auto max-w-7xl px-6">
        <Heading eyebrow="Get the app" title={<>Install BLINTZY in <span className="text-[#FF6B00]">15 seconds</span></>} sub="No app store needed. It installs straight from your browser and opens like any other app." />
        <div className="grid gap-5 md:grid-cols-2">
          {[
            { name: 'iPhone / iPad', note: 'Use Safari', steps: ios, icon: PlusSquare },
            { name: 'Android', note: 'Use Chrome', steps: android, icon: Smartphone },
          ].map((p) => (
            <Reveal key={p.name}>
              <div className="h-full rounded-3xl border border-[#EDEDED] bg-[#FAFAF9] p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <p className="flex items-center gap-2 text-lg font-black text-[#171717]"><p.icon className="h-5 w-5 text-[#FF6B00]" />{p.name}</p>
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-[11px] font-black text-[#C2410C]">{p.note}</span>
                </div>
                <ol className="grid grid-cols-2 gap-2.5">
                  {p.steps.map((s, i) => (
                    <li key={s} className={`rounded-2xl border-2 p-3 ${i === 0 ? 'border-[#FF6B00] bg-orange-50' : 'border-[#EDEDED] bg-white'}`}>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6B00] text-xs font-black text-white">{i + 1}</span>
                      <p className="mt-2 text-[13px] font-bold leading-snug text-[#171717]">{s}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 text-center">
          <Link href="/install" className="group inline-flex items-center gap-2 rounded-2xl bg-[#FF6B00] px-8 py-4 text-base font-extrabold text-white shadow-xl shadow-orange-500/30 transition hover:bg-[#e05e00]">
            <Sparkles className="h-5 w-5" /> Install now <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function KreyaSectionTitle({ title, sub, href, cta = 'See all' }: { title: React.ReactNode; sub?: string; href?: string; cta?: string }) {
  return (
    <div className="mb-2.5 flex items-end justify-between">
      <div><h2 className="font-poppins text-lg font-black leading-tight text-[#151515]">{title}</h2>{sub && <p className="font-poppins text-[11px] font-medium text-zinc-500">{sub}</p>}</div>
      {href && <Link href={href} className="shrink-0 font-poppins text-xs font-bold text-[#FF6B00]">{cta} <ArrowRight className="inline h-3 w-3" /></Link>}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';

/**
 * Faculty do not queue at the counter. They tell the 6-digit code to their attender (who collects it),
 * or collect from the shop themselves. These two buttons make the "tell your attender" part one tap.
 */
export function FacultyPickupActions({ code, shop, orderNo }: { code: string; shop?: string; orderNo?: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Please collect my food order${shop ? ` from ${shop}` : ''}${orderNo ? ` (order ${orderNo})` : ''}. Pickup code: ${code}. Tell the counter this code.`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  };
  const send = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (typeof navigator !== 'undefined' && (navigator as any).share) {
      (navigator as any).share({ text }).catch(() => window.open(url, '_blank'));
    } else {
      window.open(url, '_blank');
    }
  };
  return (
    <div className="mt-2 grid w-full grid-cols-2 gap-2">
      <button type="button" onClick={copy} className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-[12px] font-black text-white active:scale-95">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied ? 'Copied' : 'Copy code'}
      </button>
      <button type="button" onClick={send} className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] py-2 text-[12px] font-black text-white active:scale-95">
        <MessageCircle className="h-3.5 w-3.5" />Send to attender
      </button>
    </div>
  );
}

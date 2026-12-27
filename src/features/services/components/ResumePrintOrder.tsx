'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Printer, ArrowRight } from 'lucide-react';

type Resume = { href: string; title: string } | null;

/** Shown on Home when a print order was left half-way (e.g. the app restarted while the student was in WhatsApp sending the PDF). */
export function ResumePrintOrder() {
  const [resume, setResume] = useState<Resume>(null);
  useEffect(() => {
    try {
      const fresh = (raw: string | null, maxMs: number) => {
        if (!raw) return null;
        const d = JSON.parse(raw);
        return d && Date.now() - (d.savedAt || 0) <= maxMs ? d : null;
      };
      const cart = fresh(localStorage.getItem('bl_print_cart_v1'), 24 * 3600 * 1000);
      if (cart?.cart?.items?.length) { setResume({ href: '/app/cart', title: 'Your print order is waiting in the cart' }); return; }
      const custom = fresh(localStorage.getItem('bl_upload_draft_custom'), 6 * 3600 * 1000);
      if (custom?.documentId) { setResume({ href: '/app/services/upload', title: `Continue your print: ${custom.fileName || 'document'}` }); return; }
      const hall = fresh(localStorage.getItem('bl_upload_draft_hall_ticket'), 6 * 3600 * 1000);
      if (hall?.documentId) setResume({ href: '/app/services/hall-tickets', title: `Continue your hall ticket print: ${hall.fileName || 'document'}` });
    } catch {}
  }, []);
  if (!resume) return null;
  return (
    <Link href={resume.href} className="flex items-center gap-3 rounded-2xl bg-primary/10 border border-primary/20 px-4 py-3">
      <span className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0"><Printer className="w-4 h-4" /></span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-black text-foreground truncate">{resume.title}</span>
        <span className="block text-xs text-muted-foreground">Tap to finish and pay</span>
      </span>
      <ArrowRight className="w-4 h-4 text-primary shrink-0" />
    </Link>
  );
}

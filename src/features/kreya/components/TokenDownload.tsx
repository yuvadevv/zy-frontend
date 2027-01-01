'use client';

import React from 'react';
import { Download } from 'lucide-react';

export type TokenCard = { stall: string; token: string; code: string; items: string[]; total: number; when?: number; collectOn?: string };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

/** Draws the pickup token as a picture (black, orange, white) and saves it to the phone. */
export async function downloadToken(c: TokenCard) {
  const W = 720; const items = c.items.slice(0, 8);
  const H = 640 + items.length * 44 + (c.collectOn ? 50 : 0);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  const font = (w: number, s: number) => `${w} ${s}px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  ctx.fillStyle = '#151515'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#FF6B00'; ctx.fillRect(0, 0, W, 16);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = font(900, 44); ctx.fillText('BLINTZY', W / 2 - 70, 90);
  ctx.fillStyle = '#FF6B00'; ctx.fillText("KREYA'27", W / 2 + 120, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = font(700, 24); ctx.fillText('FOOD PICKUP TOKEN', W / 2, 135);
  // stall
  ctx.fillStyle = '#ffffff'; ctx.font = font(800, 34);
  let y = 200; for (const l of wrap(ctx, c.stall, W - 80).slice(0, 2)) { ctx.fillText(l, W / 2, y); y += 42; }
  // token
  ctx.fillStyle = '#FF6B00'; ctx.font = font(900, 96); ctx.fillText(c.token, W / 2, y + 70);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = font(700, 22); ctx.fillText('TOKEN', W / 2, y + 104);
  // code box
  const by = y + 135; ctx.fillStyle = '#ffffff'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(60, by, W - 120, 130, 24); else ctx.rect(60, by, W - 120, 130); ctx.fill();
  ctx.fillStyle = '#6b7280'; ctx.font = font(800, 20); ctx.fillText('SHOW THIS 6-DIGIT CODE AT THE STALL', W / 2, by + 36);
  ctx.fillStyle = '#151515'; ctx.font = `900 74px ui-monospace, Menlo, Consolas, monospace`; ctx.fillText(c.code.split('').join(' '), W / 2, by + 108);
  // items
  let iy = by + 190; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = font(600, 28);
  for (const it of items) { ctx.fillText(wrap(ctx, it, W - 120)[0], 60, iy); iy += 44; }
  if (c.items.length > items.length) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(`+ ${c.items.length - items.length} more`, 60, iy); iy += 44; }
  if (c.collectOn) { ctx.fillStyle = '#FF8A2B'; ctx.font = font(800, 28); ctx.fillText(c.collectOn, 60, iy + 6); iy += 50; }
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = font(600, 22);
  const when = c.when ? new Date(c.when).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  ctx.fillText(`${when}`, 60, H - 40); ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = font(900, 30); ctx.fillText(`Paid ₹${c.total}`, W - 60, H - 40);
  const blob: Blob | null = await new Promise((r) => cv.toBlob(r, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `KREYA-token-${c.token}.png`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function TokenDownloadButton({ card, className = '' }: { card: TokenCard; className?: string }) {
  return (
    <button type="button" onClick={() => downloadToken(card)} className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#FF6B00] bg-white px-3 py-2 text-xs font-black text-[#FF6B00] active:scale-95 ${className}`}>
      <Download className="h-3.5 w-3.5" />Download token
    </button>
  );
}

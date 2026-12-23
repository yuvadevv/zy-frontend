'use client';

import React, { useState } from 'react';
import { QrCode, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

interface FoodUpiUtrPanelProps {
  orderId: string;
  amountInr: number;
  upiId?: string;
  initialStatus?: string;
}

export function FoodUpiUtrPanel({
  orderId,
  amountInr,
  upiId = 'blintzy@upi',
  initialStatus,
}: FoodUpiUtrPanelProps) {
  const [utr, setUtr] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(initialStatus || null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = utr.trim().toUpperCase();
    if (clean.length < 6) {
      setError('Please enter a valid UTR / transaction reference number (min 6 characters).');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await workerClient.request(`/api/food/orders/${encodeURIComponent(orderId)}/upi-utr`, {
        method: 'POST',
        body: JSON.stringify({ utr: clean, screenshotUrl: screenshotUrl.trim() || undefined }),
      });
      setStatus('PENDING_VERIFICATION');
    } catch (err: any) {
      setError(err?.message || 'Failed to submit UTR payment reference.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'PENDING_VERIFICATION') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-1.5">
        <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
          <Clock className="h-4 w-4" />
          <span>Payment Pending Admin Verification</span>
        </div>
        <p className="text-xs text-amber-700">
          Your UTR for order <strong>{orderId}</strong> (₹{amountInr}) has been submitted and will be confirmed once verified against the bank statement.
        </p>
      </div>
    );
  }

  if (status === 'APPROVED' || status === 'paid') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-emerald-800 font-semibold text-sm">
        <CheckCircle2 className="h-4 w-4" />
        <span>Payment Approved (₹{amountInr})</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4">
      <div className="flex items-center gap-2">
        <QrCode className="h-5 w-5 text-[#FF6B00]" />
        <h3 className="text-sm font-bold text-zinc-900">Direct UPI Payment &amp; UTR Submission</h3>
      </div>

      <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 text-xs space-y-1">
        <p><strong>UPI ID:</strong> {upiId}</p>
        <p><strong>Payable Amount:</strong> ₹{amountInr}</p>
        <p><strong>Order Reference:</strong> {orderId}</p>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-800">UTR / Reference Number</label>
        <input
          type="text"
          value={utr}
          onChange={(e) => setUtr(e.target.value)}
          placeholder="Enter 12-digit UPI UTR"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-zinc-800">Payment Screenshot URL (optional)</label>
        <input
          type="url"
          value={screenshotUrl}
          onChange={(e) => setScreenshotUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>{submitting ? 'Submitting...' : 'Submit UTR for Verification'}</span>
      </button>
    </form>
  );
}

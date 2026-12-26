'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface FoodPickupQRProps {
  tokenNumber: string;
  pickupOtp: string;
  pickupQrSecret?: string;
  orderNumber?: string;
  size?: number;
}

/**
 * What the student gives at the counter: the 6-digit pickup code (the token is shown once, in the header above).
 * There is no QR scanner at the counters, so the old QR is gone.
 */
export const FoodPickupQR: React.FC<FoodPickupQRProps> = ({ pickupOtp }) => {
  return (
    <div className="flex flex-col items-center bg-white p-5 rounded-3xl border border-gray-100 shadow-sm w-full">
      <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full text-[11px] font-bold mb-3 border border-emerald-200/60">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Your pickup code</span>
      </div>
      <span className="text-4xl font-black font-mono tracking-[0.22em] text-[#FF6B00]">{pickupOtp}</span>
      <span className="text-[11px] text-gray-500 mt-2 text-center">Give this 6-digit code to the counter staff to receive your food.</span>
    </div>
  );
};

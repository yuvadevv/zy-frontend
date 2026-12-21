'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck } from 'lucide-react';

interface FoodPickupQRProps {
  tokenNumber: string;
  pickupOtp: string;
  pickupQrSecret: string;
  orderNumber?: string;
  size?: number;
}

export const FoodPickupQR: React.FC<FoodPickupQRProps> = ({
  tokenNumber,
  pickupOtp,
  pickupQrSecret,
  orderNumber,
  size = 180,
}) => {
  const qrPayload = pickupQrSecret || pickupOtp;

  return (
    <div className="flex flex-col items-center bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
      <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full text-[11px] font-bold mb-3 border border-emerald-200/60">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Token #{tokenNumber}{orderNumber ? ` • ${orderNumber}` : ''}</span>
      </div>

      <div className="p-3 bg-white rounded-2xl border-2 border-gray-100">
        <QRCodeSVG
          value={qrPayload}
          size={size}
          level="M"
          bgColor="#FFFFFF"
          fgColor="#151515"
        />
      </div>

      <div className="mt-4 text-center">
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block">
          Manual Pickup Code
        </span>
        <span className="text-2xl font-black font-mono tracking-[0.22em] text-[#FF6B00]">
          {pickupOtp}
        </span>
      </div>
    </div>
  );
};

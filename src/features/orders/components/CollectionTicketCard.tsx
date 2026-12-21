'use client';

import React from 'react';
import { QrCode, CheckCircle2, Clock, AlertCircle, XCircle, MapPin } from 'lucide-react';

interface CollectionTicketCardProps {
  orderPublicId: string;
  businessType?: 'printing' | 'food' | 'mess';
  fulfilmentMode?: string | null;
  deliveryBlock?: string | null;
  pickupLocation?: string | null;
  vendorName?: string | null;
  amount?: number;
  paymentStatus?: string;
  orderStatus?: string;
  manualCode?: string | null;
  ticketStatus?: 'active' | 'redeemed' | 'revoked' | 'expired' | null;
  redeemedAt?: number | null;
}

export function CollectionTicketCard({
  orderPublicId,
  businessType = 'printing',
  fulfilmentMode,
  deliveryBlock,
  pickupLocation,
  vendorName,
  amount,
  paymentStatus,
  orderStatus,
  manualCode,
  ticketStatus,
  redeemedAt,
}: CollectionTicketCardProps) {
  const isPaid = paymentStatus === 'paid';
  const isCancelled = orderStatus === 'cancelled' || orderStatus === 'refunded';
  const isCollected = ticketStatus === 'redeemed' || orderStatus === 'delivered' || orderStatus === 'collected';
  const isReady = isPaid && !isCollected && !isCancelled && (orderStatus === 'ready' || orderStatus === 'ready_for_pickup' || orderStatus === 'packed' || ticketStatus === 'active');

  const statusConfig = isCancelled
    ? { label: 'CANCELLED / REFUNDED', bg: 'bg-red-50 border-red-300 text-red-900', icon: XCircle, iconColor: 'text-red-600' }
    : isCollected
      ? { label: 'ALREADY COLLECTED', bg: 'bg-red-50 border-red-300 text-red-900', icon: XCircle, iconColor: 'text-red-600' }
      : !isPaid
        ? { label: 'PAYMENT NOT VERIFIED', bg: 'bg-gray-100 border-gray-300 text-gray-800', icon: AlertCircle, iconColor: 'text-gray-600' }
        : isReady
          ? { label: 'READY FOR COLLECTION', bg: 'bg-emerald-50 border-emerald-400 text-emerald-900', icon: CheckCircle2, iconColor: 'text-emerald-600' }
          : { label: 'ORDER BEING PREPARED', bg: 'bg-amber-50 border-amber-300 text-amber-900', icon: Clock, iconColor: 'text-amber-600' };

  const StatusIcon = statusConfig.icon;

  const locationText =
    businessType === 'printing'
      ? fulfilmentMode === 'next_day_block'
        ? `Block ${deliveryBlock || 'A'} (Next-Day Block Delivery)`
        : fulfilmentMode === 'ravi_xerox'
          ? 'Ravi Xerox, beside campus vehicle parking, outside campus'
          : pickupLocation || 'Campus Xerox Shop (Quick Print)'
      : vendorName || 'Campus Counter';

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden font-['Poppins',sans-serif]">
      <div className="bg-[#FF6B00] px-4 py-3 flex items-center justify-between text-white">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wider">BLINTZY Collection Ticket</span>
        </div>
        <span className="text-xs font-mono font-bold">{orderPublicId}</span>
      </div>

      <div className="p-4 space-y-4">
        <div className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 ${statusConfig.bg}`}>
          <StatusIcon className={`w-5 h-5 shrink-0 ${statusConfig.iconColor}`} />
          <span className="text-xs sm:text-sm font-black tracking-wide">{statusConfig.label}</span>
        </div>

        <div className="flex items-start gap-2 text-xs text-gray-700 bg-gray-50 rounded-xl p-3 border border-gray-100">
          <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-gray-500 block uppercase text-[10px]">Collection Location</span>
            <span className="font-bold text-gray-900">{locationText}</span>
          </div>
        </div>

        {isPaid && manualCode && !isCancelled && (
          <div className="rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/40 p-4 text-center space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500 block">
              Manual Verification Code
            </span>
            <p className="text-2xl font-black font-mono tracking-[0.25em] text-[#FF6B00]">
              {manualCode}
            </p>
            {redeemedAt && (
              <p className="text-[11px] text-gray-500">
                Collected on {new Date(redeemedAt).toLocaleString()}
              </p>
            )}
          </div>
        )}

        {typeof amount === 'number' && (
          <div className="flex justify-between items-center text-xs pt-2 border-t border-gray-100">
            <span className="text-gray-500 font-medium">Payment Status</span>
            <span className="font-bold text-gray-900">
              ₹{amount.toFixed(2)} • {isPaid ? 'Paid' : 'Pending'}
            </span>
          </div>
        )}

        <p className="text-[11px] text-center font-semibold text-gray-500">
          Show this ticket to the vendor. Your order can be collected only once.
        </p>
      </div>
    </div>
  );
}

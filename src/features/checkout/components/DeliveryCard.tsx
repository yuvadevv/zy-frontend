// src/features/checkout/components/DeliveryCard.tsx
"use client";
import React from 'react';
import { Package, Clock, MapPin, Edit2 } from 'lucide-react';
import { useStudent } from '@/features/student/providers/StudentProvider';
import { useRouter } from 'next/navigation';
import { getClassroomDeliveryInfo } from '@/features/delivery/utils/classroomDelivery';
import { useDeliverySchedule } from '@/features/delivery/hooks/useDeliverySchedule';
import { useCheckout } from '@/features/checkout/providers/CheckoutProvider';

export const DeliveryCard = () => {
  const { profile, academicRecord } = useStudent();
  const router = useRouter();
  const { deliveryInfo } = useDeliverySchedule();
  let checkoutState: any = null;
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    checkoutState = useCheckout()?.state;
  } catch {
    checkoutState = null;
  }
  if (!checkoutState && typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('blintzy_checkout_session');
      if (saved) checkoutState = JSON.parse(saved);
    } catch {}
  }
  const mode = checkoutState?.fulfilmentMode || 'quick_print';
  const block = checkoutState?.deliveryBlock || 'A';

  const isPickup = mode === 'quick_print' || mode === 'ravi_xerox';
  const sectionTitle = isPickup ? 'Pickup Details' : 'Delivery Details';

  const methodTitle =
    mode === 'quick_print'
      ? 'Campus Quick Print'
      : mode === 'ravi_xerox'
        ? 'Ravi Xerox'
        : 'Next-Day Block Delivery';

  const methodSubtitle =
    mode === 'quick_print'
      ? 'Campus pickup'
      : mode === 'ravi_xerox'
        ? 'Outside-campus shop pickup.'
        : 'Delivery to your selected college block.';

  const locationLabel = isPickup ? 'Pickup Location' : 'Delivery Location';
  const locationValue =
    mode === 'quick_print'
      ? 'Campus Xerox Shop'
      : mode === 'ravi_xerox'
        ? 'Ravi Xerox, beside the campus vehicle parking area, outside campus.'
        : `Block ${block}`;

  const collectionInstructions =
    mode === 'quick_print'
      ? 'Collect your completed printout directly from the Campus Xerox Shop.'
      : mode === 'ravi_xerox'
        ? 'Collect your completed printout directly from Ravi Xerox.'
        : 'Your printed documents will be prepared and delivered to your selected college block for collection.';

  return (
    <div className="bg-white border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3.5 font-['Poppins',sans-serif]">
      {/* Header */}
      <div className="flex justify-between items-center pb-2.5 border-b border-border/50">
        <div className="flex items-center gap-2.5 text-foreground font-bold text-sm tracking-tight">
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0 border border-orange-100">
            <Package className="w-4 h-4" />
          </div>
          <span>{sectionTitle}</span>
        </div>
        <button
          type="button"
          onClick={() => router.push('/app/services/hall-tickets')}
          className="text-xs text-[#FF6B00] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Edit2 className="w-3 h-3" /> Change
        </button>
      </div>

      {/* Fulfilment Mode Summary */}
      <div className="rounded-xl bg-orange-50/70 border border-orange-200/60 px-3.5 py-3">
        <p className="text-sm font-bold text-foreground leading-snug">{methodTitle}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{methodSubtitle}</p>
      </div>

      {/* Location */}
      <div className="flex items-start gap-2.5 rounded-xl bg-muted/30 border border-border/60 px-3.5 py-3">
        <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            {locationLabel}
          </span>
          <p className="text-xs sm:text-sm font-semibold text-foreground mt-0.5 leading-snug">
            {locationValue}
          </p>
        </div>
      </div>

      {/* Collection Instructions */}
      <div className="rounded-xl bg-muted/20 border border-border/50 px-3.5 py-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
          Collection Instructions
        </span>
        <p className="text-xs text-foreground/90 mt-1 leading-relaxed">
          {collectionInstructions}
        </p>
      </div>
    </div>
  );
};

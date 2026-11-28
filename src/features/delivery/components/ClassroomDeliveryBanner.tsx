"use client";
import React from 'react';
import { Package, Clock, Sparkles } from 'lucide-react';
import { getClassroomDeliveryInfo } from '../utils/classroomDelivery';

interface ClassroomDeliveryBannerProps {
  variant?: 'full' | 'compact' | 'badge';
  className?: string;
  customReassurance?: string;
}

export const ClassroomDeliveryBanner = ({
  variant = 'full',
  className = '',
  customReassurance
}: ClassroomDeliveryBannerProps) => {
  const deliveryInfo = getClassroomDeliveryInfo();

  if (variant === 'badge') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-50 text-[#FF6B00] border border-orange-200/60 shadow-xs ${className}`}>
        <Package className="w-3.5 h-3.5 text-[#FF6B00]" />
        <span>{deliveryInfo.targetDay}</span>
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`flex items-center justify-between gap-3 bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-orange-50/80 border border-orange-200/70 rounded-2xl p-3.5 shadow-xs ${className}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Package className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-extrabold text-xs text-gray-900 tracking-tight flex items-center gap-1">
              Classroom Delivery
              <span className="inline-block w-1 h-1 rounded-full bg-orange-500" />
              <span className="text-[#FF6B00]">{deliveryInfo.targetDay}</span>
            </span>
            <span className="text-[11px] text-gray-600 truncate mt-0.5 font-medium">
              Delivered directly to your classroom. No print shop visits.
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'full'
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-orange-50/95 via-white to-amber-50/60 border border-orange-200/80 rounded-2xl p-4 shadow-xs ${className}`}>
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF6B00] to-orange-400 text-white flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/20 mt-0.5">
          <Package className="w-5 h-5" />
        </div>

        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm text-gray-900 tracking-tight">Classroom Delivery</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6B00]">
                Direct to class
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-[#FF6B00] mt-1">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{deliveryInfo.expectedDeliveryLabel}</span>
          </div>

          <p className="text-xs text-gray-600 font-medium leading-relaxed mt-1.5">
            {customReassurance || deliveryInfo.reassurance}
          </p>
        </div>
      </div>
    </div>
  );
};

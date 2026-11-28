"use client";
import React from 'react';
import { Package, Clock, Calendar, MapPin, Sparkles } from 'lucide-react';
import { useDeliverySchedule } from '../hooks/useDeliverySchedule';

interface ClassroomDeliveryBannerProps {
  variant?: 'full' | 'compact' | 'badge' | 'detailed';
  className?: string;
  customReassurance?: string;
}

export const ClassroomDeliveryBanner = ({
  variant = 'full',
  className = '',
  customReassurance
}: ClassroomDeliveryBannerProps) => {
  const { deliveryInfo } = useDeliverySchedule();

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
            <span className="font-extrabold text-xs text-gray-900 tracking-tight flex items-center gap-1.5 flex-wrap">
              <span>Classroom Delivery</span>
              <span className="inline-block w-1 h-1 rounded-full bg-orange-500" />
              <span className="text-[#FF6B00] font-black">{deliveryInfo.targetDay}</span>
              <span className="text-gray-500 font-medium text-[11px]">({deliveryInfo.timeRange})</span>
            </span>
            <span className="text-[11px] text-gray-600 truncate mt-0.5 font-medium">
              {deliveryInfo.deliveryLocation}. No print shop visits.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'detailed') {
    return (
      <div className={`bg-gradient-to-br from-orange-50/95 via-white to-amber-50/70 border border-orange-200/90 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3.5 ${className}`}>
        <div className="flex items-center justify-between pb-2 border-b border-orange-100">
          <div className="flex items-center gap-2 text-foreground font-black text-sm tracking-tight">
            <div className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Package className="w-4 h-4" />
            </div>
            <span>Classroom Delivery</span>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6B00]">
            Direct to Desk
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="bg-white/80 rounded-xl p-3 border border-orange-100 flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Expected Date</span>
              <span className="text-xs sm:text-sm font-extrabold text-gray-900 truncate mt-0.5">{deliveryInfo.formattedDate}</span>
            </div>
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-orange-100 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Expected Time</span>
              <span className="text-xs sm:text-sm font-extrabold text-[#FF6B00] truncate mt-0.5">{deliveryInfo.timeRange}</span>
            </div>
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-orange-100 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Location</span>
              <span className="text-xs sm:text-sm font-extrabold text-gray-900 truncate mt-0.5">{deliveryInfo.deliveryLocation}</span>
            </div>
          </div>
        </div>

        {deliveryInfo.reassurance && (
          <div className="bg-orange-50/60 border border-orange-200/50 rounded-xl px-3 py-2 text-center">
            <p className="text-xs text-orange-950 font-semibold leading-relaxed">
              "{customReassurance || deliveryInfo.reassurance}"
            </p>
          </div>
        )}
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
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-black text-sm text-gray-900 tracking-tight">Classroom Delivery</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6B00]">
                {deliveryInfo.deliveryLocation}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-[#FF6B00] mt-1.5 flex-wrap">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>{deliveryInfo.formattedDate}</span>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{deliveryInfo.timeRange}</span>
            </span>
          </div>

          <p className="text-xs text-gray-600 font-medium leading-relaxed mt-1.5">
            {customReassurance || deliveryInfo.reassurance}
          </p>
        </div>
      </div>
    </div>
  );
};

// src/features/checkout/components/DeliveryCard.tsx
"use client";
import React from 'react';
import { Package, Clock, MapPin, Edit2 } from 'lucide-react';
import { useStudent } from '@/features/student/providers/StudentProvider';
import { useRouter } from 'next/navigation';
import { getClassroomDeliveryInfo } from '@/features/delivery/utils/classroomDelivery';
import { useDeliverySchedule } from '@/features/delivery/hooks/useDeliverySchedule';

export const DeliveryCard = () => {
  const { profile, academicRecord } = useStudent();
  const router = useRouter();
  const { deliveryInfo } = useDeliverySchedule();

  const collegeName = academicRecord?.colleges?.name || 'Campus';
  const branchName = academicRecord?.branches?.name || academicRecord?.branches?.code || 'Department';
  const yearName = academicRecord?.academic_years?.name || 'Year';
  const blockName = academicRecord?.blocks?.name || 'Class Block';
  const sectionName = academicRecord?.sections?.name || 'Section';
  const roomName = academicRecord?.classrooms?.name || 'Room';

  const hasClassroomDetails = Boolean(academicRecord?.classrooms?.name || academicRecord?.sections?.name);

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3.5">
      {/* Header */}
      <div className="flex justify-between items-center pb-2 border-b border-border/50">
        <div className="flex items-center gap-2 text-foreground font-black text-sm tracking-tight">
          <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#FF6B00] flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <span>Delivery Details</span>
        </div>
        <button 
          onClick={() => router.push('/app/profile/edit-delivery')}
          className="text-xs text-[#FF6B00] font-bold hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Edit2 className="w-3 h-3" /> Change
        </button>
      </div>

      {/* Direct Delivery Method & Expected Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="bg-muted/40 rounded-xl p-3 border border-border/40">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
            Delivery Method
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-foreground mt-0.5 block">
            {deliveryInfo.deliveryMethod}
          </span>
        </div>

        <div className="bg-orange-50/80 rounded-xl p-3 border border-orange-200/60">
          <span className="text-[11px] font-bold uppercase tracking-wider text-orange-800/80 block flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#FF6B00]" /> Expected Delivery
          </span>
          <span className="text-xs sm:text-sm font-black text-[#FF6B00] mt-0.5 block">
            {deliveryInfo.targetDay}
          </span>
          <span className="text-[11px] text-orange-900/80 font-bold block mt-0.5">
            {deliveryInfo.timeRange}
          </span>
        </div>
      </div>

      {/* Delivery Location / Classroom Info */}
      <div className="flex flex-col bg-muted/20 p-3.5 rounded-xl border border-border/60">
        <div className="flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Delivery Location:</span>
              <span className="text-xs font-black text-foreground">Your Classroom</span>
            </div>

            <span className="font-semibold text-xs text-foreground mt-1">
              {collegeName} • {branchName} ({yearName})
            </span>
            <span className="text-xs text-muted-foreground mt-0.5">
              {blockName} • Section {sectionName} • Room {roomName}
            </span>

            {!hasClassroomDetails && (
              <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md mt-1.5 inline-block font-medium border border-amber-200/60">
                Tip: Complete your academic profile room details to ensure exact desk delivery.
              </span>
            )}
          </div>
        </div>

        {profile?.delivery_notes && (
          <p className="text-xs text-muted-foreground mt-2.5 bg-background p-2 rounded-lg border border-border/50">
            <span className="font-bold text-foreground">Delivery Notes:</span> {profile.delivery_notes}
          </p>
        )}
      </div>

      {/* Mandatory Reassurance Message */}
      <div className="bg-amber-50/60 border border-amber-200/50 rounded-xl px-3 py-2 text-center">
        <p className="text-xs text-amber-900 font-semibold leading-relaxed">
          "{deliveryInfo.reassurance}"
        </p>
      </div>
    </div>
  );
};

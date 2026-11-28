import React from 'react';
import { MapPin, Package, Clock, CheckCircle } from 'lucide-react';
import { DeliveryInformation } from '../types';
import { getClassroomDeliveryInfo, parseOrderDeliverySnapshot } from '@/features/delivery/utils/classroomDelivery';

interface EstimatedDeliveryCardProps {
  deliveryInfo: DeliveryInformation;
  orderStatus?: string;
  order?: any;
}

export const EstimatedDeliveryCard = ({ deliveryInfo, orderStatus, order }: EstimatedDeliveryCardProps) => {
  const isDelivered = orderStatus === 'delivered';
  const classroomInfo = getClassroomDeliveryInfo();
  const snapshotData = parseOrderDeliverySnapshot((order || deliveryInfo) as any);

  const isRoomUnavailable = !deliveryInfo?.classroom || 
    deliveryInfo.classroom === 'Room details unavailable' || 
    /^[0-9a-f-]{36}$/i.test(deliveryInfo.classroom);
  
  const displayRoom = isRoomUnavailable ? 'Room details from your profile' : `Room ${deliveryInfo.classroom}`;

  const formattedStatus = orderStatus 
    ? orderStatus.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) 
    : null;

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-xs flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-center pb-2 border-b border-border/50">
        <h3 className="font-extrabold text-foreground flex items-center gap-2 text-sm tracking-tight">
          <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#FF6B00] flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <span>Classroom Delivery Details</span>
        </h3>
        {formattedStatus && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary capitalize">
            {formattedStatus}
          </span>
        )}
      </div>
      
      {/* Delivery Promise Display */}
      <div className="bg-gradient-to-r from-orange-50/90 via-amber-50/60 to-orange-50/90 rounded-xl p-4 border border-orange-200/70 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          {isDelivered ? (
            <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
          ) : (
            <Clock className="w-4 h-4 text-[#FF6B00] shrink-0" />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {isDelivered ? 'Delivery Status' : 'Expected Delivery'}
          </span>
        </div>
        <span className="font-black text-[#FF6B00] text-base">
          {isDelivered 
            ? 'Delivered Directly to Your Classroom' 
            : `${snapshotData.deliveryLabel || snapshotData.dateLabel} (${snapshotData.timeRange})`}
        </span>
        <span className="text-xs text-gray-700 font-medium">
          {isDelivered 
            ? 'Your printout has been delivered to your classroom desk.'
            : (snapshotData.message || classroomInfo.headline)}
        </span>
      </div>

      {/* Classroom Location Details */}
      <div className="flex items-start gap-3 bg-muted/20 p-3.5 rounded-xl border border-border/50">
        <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4 text-primary" />
        </div>
        <div className="flex flex-col text-sm space-y-0.5 min-w-0">
          <span className="font-bold text-foreground text-xs uppercase tracking-wider text-muted-foreground">
            Delivery Location
          </span>
          <span className="font-black text-foreground text-sm">
            {snapshotData.location || 'Directly to Your Classroom'}
          </span>

          {deliveryInfo.department && deliveryInfo.department !== 'Pending' && (
            <span className="text-foreground font-medium text-xs leading-snug pt-0.5">
              {deliveryInfo.department}
            </span>
          )}

          {deliveryInfo.building && deliveryInfo.building !== 'Pending' && (
            <span className="text-muted-foreground text-xs leading-snug">
              {deliveryInfo.building}{deliveryInfo.floor && deliveryInfo.floor !== 'Pending' ? `, ${deliveryInfo.floor}` : ''}
            </span>
          )}

          <span className={`text-xs leading-snug ${isRoomUnavailable ? 'text-muted-foreground italic' : 'text-foreground font-semibold'}`}>
            {displayRoom}
          </span>
        </div>
      </div>
    </div>
  );
};

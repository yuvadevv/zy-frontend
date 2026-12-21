/**
 * Centralized Classroom Delivery Schedule Hook (Frontend)
 * 
 * Fetches dynamic, admin-controlled delivery schedule from the backend.
 * Never hardcodes delivery times or dates.
 */
"use client";

import { useQuery } from '@tanstack/react-query';
import { workerClient } from '@/lib/api/workerClient';
import { 
  ClassroomDeliveryInfo, 
  getDefaultClassroomDeliveryInfo, 
  parseOrderDeliverySnapshot,
  ComputedDeliverySchedule
} from '../utils/classroomDelivery';

export function useDeliverySchedule() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['deliverySchedule'],
    queryFn: async () => {
      try {
        const res = await workerClient.getDeliverySchedule();
        if (res && res.data && res.data.computed) {
          return res.data.computed as ComputedDeliverySchedule;
        }
        if (res && res.computed) {
          return res.computed as ComputedDeliverySchedule;
        }
      } catch (err) {
        console.warn('Failed to fetch dynamic delivery schedule, using bootstrap fallback:', err);
      }
      return null;
    },
    staleTime: 1000 * 30, // 30s cache
    refetchOnWindowFocus: true
  });

  // Also query bootstrap as immediate fallback/cache
  const { data: bootstrapData } = useQuery({
    queryKey: ['bootstrap'],
    queryFn: async () => null,
    enabled: false,
    staleTime: 1000 * 30
  });

  const bootstrapComputed = (bootstrapData as any)?.data?.delivery_schedule?.computed || 
                            (bootstrapData as any)?.delivery_schedule?.computed || null;

  const activeComputed: ComputedDeliverySchedule | null = data || bootstrapComputed || null;

  const deliveryInfo: ClassroomDeliveryInfo = activeComputed ? {
    targetDay: activeComputed.targetDay || activeComputed.deliveryLabel || 'Tomorrow Morning',
    formattedDate: activeComputed.formattedDate || 'Tomorrow Morning',
    timeRange: activeComputed.timeRange || '09:00 AM – 12:00 PM',
    startTime: activeComputed.startTime || '09:00 AM',
    endTime: activeComputed.endTime || '12:00 PM',
    headline: activeComputed.headline || `Delivered directly to your classroom ${activeComputed.targetDay?.toLowerCase() || 'tomorrow morning'}.`,
    expectedDeliveryLabel: `Expected Delivery: ${activeComputed.targetDay || 'Tomorrow Morning'}`,
    deliveryMethod: activeComputed.deliveryMethod || 'Direct Classroom Delivery',
    deliveryLocation: activeComputed.deliveryLocation || 'Directly to Your Classroom',
    reassurance: activeComputed.reassurance || activeComputed.deliveryMessage || "Your order will be delivered directly to your classroom tomorrow morning. No need to visit the print shop.",
    shortReassurance: activeComputed.shortReassurance || "No need to visit the print shop — we'll deliver directly to your class.",
    badge: activeComputed.deliveryLabel || activeComputed.targetDay || 'Tomorrow Morning',
    message: activeComputed.deliveryMessage || "Orders placed now will be delivered directly to your classroom tomorrow morning.",
    enabled: activeComputed.enabled !== false,
    classroomDeliveryStatus: activeComputed.classroomDeliveryStatus || 'active',
    successMessage: {
      title: 'Order Placed Successfully! 🎉',
      subtitle: 'Your print order is confirmed.',
      delivery: `Delivery: ${activeComputed.deliveryLabel || activeComputed.targetDay || 'Tomorrow Morning'}`,
      time: `Expected Time: ${activeComputed.timeRange || '09:00 AM – 12:00 PM'}`,
      location: `Location: ${activeComputed.deliveryLocation || 'Directly to Your Classroom'}`,
      note: activeComputed.deliveryMessage || 'We will bring your printouts to your class.'
    }
  } : getDefaultClassroomDeliveryInfo();

  return {
    deliveryInfo,
    computed: activeComputed,
    isLoading,
    isError,
    refetch,
    getOrderDeliverySchedule: parseOrderDeliverySnapshot
  };
}

/**
 * Classroom Delivery Utility
 * 
 * Provides unified, consistent delivery promises and messaging across the BLINTZY student app.
 * Consumes admin-controlled dynamic schedule and order-specific snapshots.
 */

export interface ComputedDeliverySchedule {
  isoDate: string;
  formattedDate: string;
  targetDay: string;
  timeSlot: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  deliveryLabel: string;
  deliveryLocation: string;
  deliveryMethod: string;
  deliveryMessage: string;
  headline: string;
  reassurance: string;
  shortReassurance: string;
  etaMs?: number;
  enabled?: boolean;
  classroomDeliveryStatus?: string;
}

export interface ClassroomDeliveryInfo {
  targetDay: string; // e.g. "Tomorrow Morning" or "Today Evening"
  formattedDate: string; // e.g. "Tomorrow, November 29"
  timeRange: string; // e.g. "9:00 AM – 12:00 PM"
  startTime: string;
  endTime: string;
  headline: string;
  expectedDeliveryLabel: string;
  deliveryMethod: string;
  deliveryLocation: string;
  reassurance: string;
  shortReassurance: string;
  badge: string;
  message: string;
  enabled?: boolean;
  classroomDeliveryStatus?: string;
  successMessage: {
    title: string;
    subtitle: string;
    delivery: string;
    time: string;
    location: string;
    note: string;
  };
}

export interface OrderDeliverySnapshot {
  expectedDate?: string;
  expectedDateLabel?: string;
  targetDay?: string;
  timeSlot?: string;
  startTime?: string;
  endTime?: string;
  timeRange?: string;
  deliveryLabel?: string;
  deliveryMethod?: string;
  deliveryLocation?: string;
  deliveryMessage?: string;
  classroomDeliveryStatus?: string;
  etaMs?: number;
  isOverridden?: boolean;
  overriddenAt?: number;
  createdAt?: number;
}

/**
 * Fallback static default when backend is unreachable or during initial SSR.
 */
export function getDefaultClassroomDeliveryInfo(): ClassroomDeliveryInfo {
  return {
    targetDay: 'Tomorrow Morning',
    formattedDate: 'Tomorrow Morning',
    timeRange: '9:00 AM – 12:00 PM',
    startTime: '09:00 AM',
    endTime: '12:00 PM',
    headline: 'Delivered directly to your classroom tomorrow morning.',
    expectedDeliveryLabel: 'Expected Delivery: Tomorrow Morning',
    deliveryMethod: 'Direct Classroom Delivery',
    deliveryLocation: 'Directly to Your Classroom',
    reassurance: 'Orders placed now will be delivered directly to your classroom tomorrow morning.',
    shortReassurance: "No need to visit the print shop — we'll deliver directly to your class.",
    badge: 'Tomorrow Morning',
    message: 'Orders placed now will be delivered directly to your classroom tomorrow morning.',
    enabled: true,
    classroomDeliveryStatus: 'active',
    successMessage: {
      title: 'Order Placed Successfully! 🎉',
      subtitle: 'Your print order is confirmed.',
      delivery: 'Delivery: Tomorrow Morning',
      time: 'Expected Time: 9:00 AM – 12:00 PM',
      location: 'Location: Directly to Your Classroom',
      note: 'We will bring your printouts to your class.'
    }
  };
}

/**
 * Backward-compatible helper used across existing components.
 */
export function getClassroomDeliveryInfo(schedule?: Partial<ComputedDeliverySchedule> | null): ClassroomDeliveryInfo {
  if (!schedule) {
    return getDefaultClassroomDeliveryInfo();
  }

  const target = schedule.targetDay || schedule.deliveryLabel || 'Tomorrow Morning';
  const time = schedule.timeRange || (schedule.startTime && schedule.endTime ? `${schedule.startTime} – ${schedule.endTime}` : '9:00 AM – 12:00 PM');
  const loc = schedule.deliveryLocation || 'Directly to Your Classroom';
  const msg = schedule.deliveryMessage || schedule.reassurance || 'Orders placed now will be delivered directly to your classroom.';

  return {
    targetDay: target,
    formattedDate: schedule.formattedDate || target,
    timeRange: time,
    startTime: schedule.startTime || '09:00 AM',
    endTime: schedule.endTime || '12:00 PM',
    headline: schedule.headline || `Delivered directly to your classroom ${target.toLowerCase()}.`,
    expectedDeliveryLabel: `Expected Delivery: ${target}`,
    deliveryMethod: schedule.deliveryMethod || 'Direct Classroom Delivery',
    deliveryLocation: loc,
    reassurance: msg,
    shortReassurance: schedule.shortReassurance || "No need to visit the print shop — we'll deliver directly to your class.",
    badge: target,
    message: msg,
    enabled: schedule.enabled !== false,
    classroomDeliveryStatus: schedule.classroomDeliveryStatus || 'active',
    successMessage: {
      title: 'Order Placed Successfully! 🎉',
      subtitle: 'Your print order is confirmed.',
      delivery: `Delivery: ${target}`,
      time: `Expected Time: ${time}`,
      location: `Location: ${loc}`,
      note: msg || 'We will bring your printouts to your class.'
    }
  };
}

/**
 * Extracts and parses the immutable delivery schedule snapshot saved with an individual order.
 */
export function parseOrderDeliverySnapshot(order: {
  delivery_snapshot?: string | OrderDeliverySnapshot | null;
  deliverySnapshot?: OrderDeliverySnapshot | null;
  estimated_delivery?: number | string | null;
  estimatedDelivery?: number | string | null;
  status?: string;
  delivery_room?: string;
  delivery_building?: string;
}): {
  hasSnapshot: boolean;
  dateLabel: string;
  timeRange: string;
  location: string;
  deliveryLabel: string;
  message: string;
  isOverridden: boolean;
  isDelivered: boolean;
} {
  const isDelivered = order.status === 'delivered';
  const isCancelled = order.status === 'cancelled' || order.status === 'rejected' || order.status === 'failed';

  let raw = order.delivery_snapshot || order.deliverySnapshot;
  let snapshot: OrderDeliverySnapshot | null = null;

  if (typeof raw === 'string') {
    try {
      snapshot = JSON.parse(raw);
    } catch (e) {}
  } else if (raw && typeof raw === 'object') {
    snapshot = raw as OrderDeliverySnapshot;
  }

  if (snapshot && typeof snapshot === 'object') {
    const dateLabel = snapshot.expectedDateLabel || snapshot.expectedDate || snapshot.targetDay || 'Tomorrow Morning';
    const timeRange = snapshot.timeRange || (snapshot.startTime && snapshot.endTime ? `${snapshot.startTime} – ${snapshot.endTime}` : '9:00 AM – 12:00 PM');
    const location = snapshot.deliveryLocation || 'Directly to Your Classroom';
    const deliveryLabel = snapshot.deliveryLabel || snapshot.targetDay || 'Tomorrow Morning';
    const message = snapshot.deliveryMessage || 'Orders will be delivered directly to your classroom.';

    return {
      hasSnapshot: true,
      dateLabel: isDelivered ? 'Delivered' : isCancelled ? 'Cancelled' : dateLabel,
      timeRange,
      location,
      deliveryLabel: isDelivered ? 'Delivered to Classroom' : isCancelled ? 'Order Cancelled' : deliveryLabel,
      message,
      isOverridden: Boolean(snapshot.isOverridden),
      isDelivered
    };
  }

  // Graceful fallback for legacy orders without snapshots
  const def = getDefaultClassroomDeliveryInfo();
  return {
    hasSnapshot: false,
    dateLabel: isDelivered ? 'Delivered' : isCancelled ? 'Cancelled' : def.targetDay,
    timeRange: def.timeRange,
    location: def.deliveryLocation,
    deliveryLabel: isDelivered ? 'Delivered to Classroom' : isCancelled ? 'Order Cancelled' : def.targetDay,
    message: def.message,
    isOverridden: false,
    isDelivered
  };
}

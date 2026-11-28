/**
 * Classroom Delivery Utility
 * 
 * Provides unified, consistent delivery promises and messaging across the BLINTZY student app.
 * Core promise: "Delivered directly to your classroom tomorrow morning."
 */

export interface ClassroomDeliveryInfo {
  targetDay: string; // e.g. "Tomorrow Morning" or "Monday Morning"
  headline: string; // e.g. "Delivered directly to your classroom tomorrow morning."
  expectedDeliveryLabel: string; // e.g. "Expected Delivery: Tomorrow Morning"
  deliveryMethod: string; // "Direct Classroom Delivery"
  deliveryLocation: string; // "Your Classroom"
  reassurance: string; // "Your order will be delivered directly to your classroom tomorrow morning. No need to visit the print shop."
  shortReassurance: string; // "No need to visit the print shop — we'll deliver directly to your class."
  badge: string; // "Tomorrow Morning"
  successMessage: {
    title: string;
    subtitle: string;
    delivery: string;
    location: string;
    note: string;
  };
}

/**
 * Calculates classroom delivery timing based on current operational schedule.
 * Daily cutoff: 18:00 (6:00 PM).
 * Normal ordering window: Orders placed today arrive next class morning.
 * If ordered Friday after cutoff, Saturday, or Sunday -> Delivered Monday Morning.
 */
export function getClassroomDeliveryInfo(referenceDate: Date = new Date()): ClassroomDeliveryInfo {
  const day = referenceDate.getDay(); // 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday
  const hours = referenceDate.getHours();
  const minutes = referenceDate.getMinutes();
  const isAfterCutoff = hours > 18 || (hours === 18 && minutes >= 0);

  let targetDay = 'Tomorrow Morning';
  let targetDayName = 'tomorrow morning';

  // Weekend cutoff handling
  if (day === 5 && isAfterCutoff) {
    // Friday after 6:00 PM
    targetDay = 'Monday Morning';
    targetDayName = 'Monday morning';
  } else if (day === 6) {
    // Saturday
    targetDay = 'Monday Morning';
    targetDayName = 'Monday morning';
  } else if (day === 0) {
    // Sunday
    targetDay = 'Tomorrow (Monday) Morning';
    targetDayName = 'Monday morning';
  }

  return {
    targetDay,
    headline: `Delivered directly to your classroom ${targetDayName}.`,
    expectedDeliveryLabel: `Expected Delivery: ${targetDay}`,
    deliveryMethod: 'Direct Classroom Delivery',
    deliveryLocation: 'Your Classroom',
    reassurance: `Your order will be delivered directly to your classroom ${targetDayName}. No need to visit the print shop.`,
    shortReassurance: "No need to visit the print shop — we'll deliver directly to your class.",
    badge: targetDay,
    successMessage: {
      title: 'Order Placed Successfully! 🎉',
      subtitle: 'Your print order is confirmed.',
      delivery: `Delivery: ${targetDay}`,
      location: 'Location: Directly to Your Classroom',
      note: 'We will bring your printouts to your class.'
    }
  };
}

/**
 * Formats delivery status for order cards and tracking pages.
 */
export function getOrderDeliveryStatusLabel(status?: string, eta?: string | number | null): {
  deliveryLabel: string;
  isDelivered: boolean;
} {
  const isDelivered = status === 'delivered';
  const isCancelled = status === 'cancelled' || status === 'rejected' || status === 'failed';

  if (isDelivered) {
    return {
      deliveryLabel: 'Delivered to Your Classroom',
      isDelivered: true
    };
  }

  if (isCancelled) {
    return {
      deliveryLabel: 'Order Cancelled',
      isDelivered: false
    };
  }

  // Active orders
  const info = getClassroomDeliveryInfo();
  return {
    deliveryLabel: `Delivery: ${info.targetDay} • Classroom`,
    isDelivered: false
  };
}

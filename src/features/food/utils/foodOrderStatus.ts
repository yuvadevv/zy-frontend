/**
 * Single source of truth for how a food order's raw backend status is shown to students.
 * Backend values: payment_pending, confirmed, preparing, ready_for_pickup, collected, cancelled
 * (older rows / other clients may use: placed, accepted, ready, completed, picked_up, rejected, uppercase variants).
 */
export type FoodStage = 'awaiting_payment' | 'placed' | 'preparing' | 'ready' | 'collected' | 'cancelled';

export function normalizeFoodStage(raw?: string | null): FoodStage {
  const s = String(raw || '').toLowerCase();
  if (s === 'payment_pending') return 'awaiting_payment';
  if (s === 'preparing') return 'preparing';
  if (s === 'ready' || s === 'ready_for_pickup') return 'ready';
  if (s === 'collected' || s === 'completed' || s === 'picked_up') return 'collected';
  if (s === 'cancelled' || s === 'rejected' || s === 'expired') return 'cancelled';
  return 'placed'; // confirmed / placed / accepted / unknown
}

export const FOOD_STAGE_META: Record<FoodStage, { label: string; hint: string; badge: string }> = {
  awaiting_payment: { label: 'Awaiting Payment', hint: 'Complete the payment to confirm your order.', badge: 'bg-yellow-50 text-yellow-800 border-yellow-300' },
  placed: { label: 'Order Confirmed', hint: 'The counter has received your order and will start cooking soon.', badge: 'bg-blue-50 text-blue-800 border-blue-300' },
  preparing: { label: 'Cooking', hint: 'Your food is being prepared.', badge: 'bg-amber-50 text-amber-800 border-amber-300' },
  ready: { label: 'Ready for Pickup', hint: 'Your order is ready! Give your 6-digit code at the counter.', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  collected: { label: 'Picked Up', hint: 'Order collected. Enjoy your meal!', badge: 'bg-gray-100 text-gray-700 border-gray-300' },
  cancelled: { label: 'Cancelled', hint: 'This order was cancelled.', badge: 'bg-rose-50 text-rose-800 border-rose-300' },
};

/** Index (0-3) of the last completed step in: Placed → Cooking → Ready → Picked Up. -1 = nothing yet. */
export function foodStageStep(stage: FoodStage): number {
  switch (stage) {
    case 'placed': return 0;
    case 'preparing': return 1;
    case 'ready': return 2;
    case 'collected': return 3;
    default: return -1;
  }
}

export const isTerminalFoodStage = (stage: FoodStage) => stage === 'collected' || stage === 'cancelled';

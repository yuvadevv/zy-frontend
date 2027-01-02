import React from 'react';
import { useRouter } from 'next/navigation';
import { UtensilsCrossed, ChevronRight, Store } from 'lucide-react';
import { OrderHistoryItem } from '../types';
import { formatHistoryDate, formatHistoryCurrency } from '../utils/formatters';
import { FOOD_STAGE_META, normalizeFoodStage } from '@/features/food/utils/foodOrderStatus';

export const FoodOrderCard = ({ order }: { order: OrderHistoryItem }) => {
  const router = useRouter();
  const food = order.food!;
  const stage = normalizeFoodStage(food.rawStatus);
  const meta = FOOD_STAGE_META[stage];
  const go = () => router.push(`/app/campus-food/orders/${encodeURIComponent(order.id)}`);
  const shown = food.items.slice(0, 3);
  const more = food.items.length - shown.length;

  return (
    <div
      onClick={go}
      className="bg-white border border-gray-100 rounded-[24px] p-4 min-[380px]:p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-orange-500/50 transition-all cursor-pointer flex flex-col gap-3 group"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
          <UtensilsCrossed className="w-5 h-5 text-orange-500" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {/* name can wrap to two lines; the status goes under it so neither gets squeezed on small phones */}
          <span className="text-[15px] font-bold leading-snug text-gray-900 break-words line-clamp-2">{food.vendorName}</span>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[12px] text-gray-500 font-medium">{formatHistoryDate(order.createdAt)}</span>
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border whitespace-nowrap ${meta.badge}`}>{meta.label}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {shown.map((it, i) => (
          <div key={i} className="text-[14px] text-gray-700 font-medium line-clamp-1">
            <span className="text-gray-400 font-semibold">{it.quantity} ×</span> {it.name}
          </div>
        ))}
        {more > 0 && <span className="text-xs font-semibold text-gray-400">+{more} more item{more > 1 ? 's' : ''}</span>}
      </div>

      <div className="flex flex-col gap-1 bg-orange-50/60 border border-orange-100/90 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800">
        <div className="flex items-center gap-1.5"><Store className="w-3.5 h-3.5 shrink-0 text-orange-500" /><span className="min-w-0 break-words">{food.counter || 'Counter pickup'}</span></div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
          {food.pickupLabel && <span className="text-[11px] text-gray-600">Pickup <strong className="text-gray-900">{food.pickupLabel}</strong></span>}
          {food.token && <span className="text-[11px] text-gray-600 whitespace-nowrap">Token <strong className="text-gray-900">{food.token}</strong></span>}
        </div>
      </div>

      <div className="flex justify-between items-end border-t border-gray-100 pt-3 mt-1">
        <div className="flex flex-col">
          <span className="text-[11px] text-gray-500 uppercase tracking-wider font-bold mb-0.5">Total · #{food.orderNumber}</span>
          <span className="font-black text-gray-900 text-[16px]">{formatHistoryCurrency(order.totalAmount)}</span>
        </div>
        <div className="text-[#FF6B00] text-[14px] font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform py-2 pl-2">
          {stage === 'ready' ? 'Show code' : 'Track'}
          <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
        </div>
      </div>
    </div>
  );
};

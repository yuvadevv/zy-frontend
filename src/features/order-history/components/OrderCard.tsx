import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Package, FileText, ChevronRight } from 'lucide-react';
import { OrderHistoryItem } from '../types';
import { formatHistoryDate, formatHistoryCurrency } from '../utils/formatters';
import { OrderStatusBadge } from './OrderStatusBadge';
import { OrderActionsMenu } from './OrderActionsMenu';
import { FoodOrderCard } from './FoodOrderCard';
import { APP_ROUTES } from '@/constants/routes';
import { getDeliveryInfo, parseOrderDeliverySnapshot } from '@/features/delivery/utils/deliveryInfo';

interface OrderCardProps {
  order: OrderHistoryItem;
}

export const OrderCard = ({ order }: OrderCardProps) => {
  if (order.kind === 'food' && order.food) return <FoodOrderCard order={order} />;
  return <PrintOrderCard order={order} />;
};

const PrintOrderCard = ({ order }: OrderCardProps) => {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const deliverySnapshot = parseOrderDeliverySnapshot(order as any);

  const handleTrack = () => {
    router.push(APP_ROUTES.ORDERS.DETAILS(order.id));
  };

  return (
    <div 
      ref={cardRef}
      onClick={handleTrack}
      className="bg-white border border-gray-100 rounded-[24px] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:border-orange-500/50 transition-all cursor-pointer flex flex-col gap-3 group relative overflow-hidden"
    >
      <div className="flex justify-between items-start pointer-events-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5 text-orange-500" />
          </div>
          <div className="flex flex-col">
            <span className="text-[15px] font-bold text-gray-900">{order.id}</span>
            <span className="text-[12px] text-gray-500 font-medium">{formatHistoryDate(order.createdAt)}</span>
          </div>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="flex flex-col gap-2 mt-1 pointer-events-none">
        {order.documentNames.map((name, i) => (
          <div key={i} className="flex items-start gap-2 text-[14px] text-gray-700 font-medium">
            <FileText className="w-4 h-4 mt-0.5 text-gray-400 shrink-0" strokeWidth={1.5} />
            <span className="line-clamp-1">{name}</span>
          </div>
        ))}
      </div>

      {/* Campus Delivery Info */}
      <div className="flex items-center justify-between bg-orange-50/60 border border-orange-100/90 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-800 pointer-events-none">
        <div className="flex items-center gap-1.5">
          <span>📦</span>
          <span>
            {order.status === 'delivered' 
              ? 'Delivered' 
              : order.status === 'cancelled' || order.status === 'rejected'
              ? 'Cancelled'
              : `Expected: ${deliverySnapshot.deliveryLabel || deliverySnapshot.dateLabel}`}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
          <span>🏫</span>
          <span>{deliverySnapshot.location || 'Your Block'}</span>
        </div>
      </div>

      <div className="flex justify-between items-end border-t border-gray-100 pt-3 mt-1">
        <div className="flex flex-col pointer-events-none">
          <span className="text-[11px] text-gray-500 uppercase tracking-wider font-bold mb-0.5">Total</span>
          <span className="font-black text-gray-900 text-[16px]">{formatHistoryCurrency(order.totalAmount)}</span>
        </div>
        
        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
          <OrderActionsMenu 
            orderId={order.id} 
            order={order}
          />
          <div 
            onClick={handleTrack}
            className="text-[#FF6B00] text-[14px] font-bold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform ml-1 cursor-pointer py-2 pl-2"
          >
            Details
            <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
          </div>
        </div>
      </div>
    </div>
  );
};

'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useFoodCart } from '../store/useFoodCart';
import { APP_ROUTES } from '@/constants/routes';

export const FoodFloatingCartBar: React.FC = () => {
  const router = useRouter();
  const { getTotalCount, getGrandTotal, counterLocation } = useFoodCart();
  const totalCount = getTotalCount();
  const grandTotal = getGrandTotal();

  if (totalCount === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 30 }}
        transition={{ type: 'spring', damping: 20, stiffness: 260 }}
        className="fixed bottom-20 inset-x-0 mx-auto w-[calc(100%-24px)] max-w-[406px] z-40 select-none"
      >
        <button
          onClick={() => router.push(APP_ROUTES.FOOD.CART)}
          className="w-full bg-gradient-to-r from-[#FF6B00] to-[#FF8A2B] text-white px-3.5 py-2.5 rounded-full shadow-[0_10px_28px_rgba(255,107,0,0.40)] border border-white/20 flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
          aria-label="View Food Cart"
        >
          {/* Left: Cart Info & Counter */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div data-cart-target className="w-9 h-9 rounded-full bg-white/25 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
            </div>

            <div className="flex flex-col text-left min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white">
                  {totalCount} {totalCount === 1 ? 'item' : 'items'}
                </span>
                <span className="text-white/60">•</span>
                <span className="text-xs font-black text-white">
                  ₹{grandTotal}
                </span>
              </div>
              <span className="text-[10px] text-white/85 font-medium truncate">
                {counterLocation || 'Counter Pickup'}
              </span>
            </div>
          </div>

          {/* Right: CTA Arrow */}
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FF6B00] bg-white px-3.5 py-1.5 rounded-full shrink-0">
            <span>View Cart</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FF6B00] stroke-[2.5]" />
          </div>
        </button>
      </motion.div>
    </AnimatePresence>
  );
};


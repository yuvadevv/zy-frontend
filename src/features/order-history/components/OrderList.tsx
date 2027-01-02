// src/features/order-history/components/OrderList.tsx
import React, { useRef, useEffect } from 'react';
import { useOrderHistory } from '../hooks/useOrderHistory';
import { OrderCard } from './OrderCard';
import { PaginationLoader, OrderHistorySkeleton } from './OrderHistorySkeleton';
import { OrderHistoryEmptyState } from './OrderHistoryEmptyState';
import { OrderHistoryErrorState } from './OrderHistoryErrorState';
import { NoSearchResultsState } from './NoSearchResultsState';


export const OrderList = () => {
  const { 
    orders, isLoading, isLoadingMore, error, hasMore, loadMore, refresh, 
    search, filter, setSearch, setFilter 
  } = useOrderHistory();
  
  const observerTarget = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoading && !isLoadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isLoading, isLoadingMore, loadMore]);

  if (isLoading && orders.length === 0) {
    return <OrderHistorySkeleton />;
  }

  if (error && orders.length === 0) {
    return <OrderHistoryErrorState error={error} onRetry={refresh} />;
  }

  const hasActiveSearchOrFilter = !!(search?.query || filter?.status || filter?.dateRange);

  if (orders.length === 0) {
    if (hasActiveSearchOrFilter) {
      return <NoSearchResultsState onClear={() => { setSearch(undefined); setFilter(undefined); }} />;
    }
    return <OrderHistoryEmptyState />;
  }

  // KREYA fest orders (collect on a fest day) sit together at the top, everything else follows
  const isFest = (o: any) => o.kind === 'food' && /^collect on/i.test(String(o.food?.pickupLabel || ''));
  const kreya = orders.filter(isFest);
  const others = orders.filter((o) => !isFest(o));

  // Plain block (no drag handler): a drag on this list used to swallow the vertical touch scroll.
  return (
    <div className="relative flex flex-col w-full" ref={containerRef}>
      <div className="flex flex-col gap-4 px-3 min-[380px]:px-5 pb-24 relative">
        {kreya.length > 0 && (
          <section className="flex flex-col gap-3 rounded-[28px] bg-orange-50/70 p-2 min-[380px]:p-3 ring-1 ring-orange-200">
            <div className="flex items-center justify-between px-2 pt-1">
              <h2 className="text-[15px] font-black text-[#151515]">KREYA&apos;27 orders <span className="text-xs font-semibold text-orange-700">({kreya.length})</span></h2>
              <span className="rounded-full bg-[#FF6B00] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">Fest</span>
            </div>
            {kreya.map((order) => <OrderCard key={order.id} order={order} />)}
          </section>
        )}
        {kreya.length > 0 && others.length > 0 && <h2 className="px-1 pt-1 text-[15px] font-black text-[#151515]">Other orders <span className="text-xs font-semibold text-gray-400">({others.length})</span></h2>}
        {others.map((order) => <OrderCard key={order.id} order={order} />)}

        <div ref={observerTarget} className="w-full h-10 flex items-center justify-center">
          {isLoadingMore && <PaginationLoader />}
        </div>
      </div>
    </div>
  );
};

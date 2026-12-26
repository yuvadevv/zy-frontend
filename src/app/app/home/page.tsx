"use client";
import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { DASHBOARD_WIDGETS } from '@/features/home/constants';
import { CurrentOrderHero } from '@/features/home/components/CurrentOrderHero';
import { QuickServicesGrid } from '@/features/home/components/QuickServicesGrid';
import { TodaysHighlights } from '@/features/home/components/TodaysHighlights';
import { AnnouncementCarousel } from '@/features/home/components/AnnouncementCarousel';
import { RecentOrders } from '@/features/home/components/RecentOrders';
import { SupportCard } from '@/features/home/components/SupportCard';
import { WidgetSkeleton, CurrentOrderSkeleton } from '@/features/home/components/HomeSkeleton';
import { DashboardEntry } from '@/features/home/components/DashboardEntry';
import { PromoBanners } from '@/features/home/components/PromoBanners';
import { BusTrackingCard } from '@/features/home/components/BusTrackingCard';
import { CampusFestHero } from '@/features/home/components/CampusFestHero';
import { CampaignCarousel } from '@/features/home/components/CampaignCarousel';
import { CampusFoodPromoBanner } from '@/features/home/components/CampusFoodPromoBanner';
import { CampusFestSpecials } from '@/features/home/components/CampusFestSpecials';
import { MultiServiceLauncher } from '@/features/home/components/MultiServiceLauncher';
import { TopReferrersBoard } from '@/features/referral/components/TopReferrersBoard';
import { KreyaBanner } from '@/features/home/components/KreyaBanner';
import { NotificationOptInBanner } from '@/components/notifications/NotificationOptInBanner';

import { workerClient } from '@/lib/api/workerClient';
import { getDeliveryInfo } from '@/features/delivery/utils/deliveryInfo';
import { mapCurrentOrder, mapQuickService, mapAnnouncement, mapSupportAction } from '@/features/home/mappers';
import { STATIC_QUICK_SERVICES, STATIC_SUPPORT_ACTIONS } from '@/features/home/config/staticServices';

const SectionHeader = ({ title, actionLabel, href }: { title: string, actionLabel?: string, href?: string }) => (
  <div className="flex justify-between items-center mb-2 px-0.5">
    <h2 className="text-[14.5px] font-bold text-[#151515] leading-tight tracking-tight">{title}</h2>
    {actionLabel && (
      <a 
        href={href || '#'}
        className="text-[#FF6B00] font-bold text-[12px] flex items-center group active:opacity-80 transition-opacity"
      >
        <span className="leading-none">{actionLabel}</span>
        <span className="ml-1 transition-transform group-hover:translate-x-0.5">→</span>
      </a>
    )}
  </div>
);

const formatETA = (isoString: string | null | undefined, status?: string) => {
  if (status === 'delivered') return 'Delivered to Class';
  const info = getDeliveryInfo();
  return `${info.targetDay} • Class`;
};

export default function HomeDashboard() {
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [refreshingOrderId, setRefreshingOrderId] = useState<string | null>(null);

  const handleRefreshOrder = async (id: string) => {
    if (refreshingOrderId) return;
    setRefreshingOrderId(id);
    try {
      const res = await workerClient.getOrder(id);
      const updatedOrder = res.order || res;
      if (updatedOrder) {
        setActiveOrders(prev => prev.map(o => (o.public_id || o.id) === id ? { ...o, ...updatedOrder } : o));
      }
    } catch (err) {
      console.error('Failed to refresh order', err);
    } finally {
      setRefreshingOrderId(null);
    }
  };

  useEffect(() => {
    async function fetchOrders(retryCount = 0) {
      try {
        const ordersRes = await workerClient.getOrders();
        const ordersList = ordersRes.orders || ordersRes;
        if (Array.isArray(ordersList)) {
          const sortedList = [...ordersList].sort((a: any, b: any) => {
            const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
            const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
            return timeB - timeA;
          });
          const active = sortedList.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled' && o.status !== 'failed');
          setActiveOrders(active);
          setRecentOrders(sortedList);
        }
        setHasError(false);
      } catch (err: any) {
        // Any failure to fetch orders (network, timeout, 503 firewall, or fresh token delay)
        // should cleanly default to an empty orders view rather than a jarring red error banner
        console.warn('Orders currently unavailable, defaulting to empty list:', err?.message || err);
        setActiveOrders([]);
        setRecentOrders([]);
        setHasError(false);
      }
    }

    async function fetchDashboardData() {
      try {
        const contentRes = await workerClient.getContent('announcement').catch(() => ({ content: [] }));
        const announcementsList = contentRes.content || contentRes;
        if (Array.isArray(announcementsList)) {
          setAnnouncements(announcementsList);
        }
      } catch (e) {
        console.error('Failed to fetch announcements', e);
      } finally {
        setIsLoading(false);
      }
    }

    fetchOrders();
    fetchDashboardData();
  }, []);

  const activeWidgets = DASHBOARD_WIDGETS.filter(w => w.enabled).sort((a, b) => a.priority - b.priority);

  const renderWidget = (widgetId: string) => {
    if (widgetId === 'current_order' && !isLoading && activeOrders.length === 0) return null;
    if (widgetId === 'recent_orders' && !isLoading && recentOrders.length === 0) return null;
    switch (widgetId) {
      case 'service_launcher':
        return (
          <>
            <section><MultiServiceLauncher /></section>
            <section><KreyaBanner /></section>
            <section><TopReferrersBoard compact /></section>
          </>
        );
      case 'campus_fest_hero':
        return <section><CampusFestHero /></section>;
      case 'campaign_carousel':
        return <section><CampaignCarousel /></section>;
      case 'campus_food_promo':
        return <section><CampusFoodPromoBanner /></section>;
      case 'campus_fest_specials':
        return <CampusFestSpecials />;
      case 'promo_banners':
        return <section><PromoBanners hasActiveOrders={activeOrders.length > 0} /></section>;
      case 'bus_tracking':
        return <section><BusTrackingCard /></section>;
      case 'current_order':
        return (
          <Suspense fallback={<CurrentOrderSkeleton />}>
            <section>
              {isLoading ? <CurrentOrderSkeleton /> : <CurrentOrderHero 
                 orders={activeOrders.map(o => ({
                   id: o.public_id || o.id,
                   status: o.status,
                   documentName: o.items?.[0]?.document_filename || o.items?.[0]?.manual_title || `Order ${o.public_id || o.id}`,
                   progress: o.status === 'received' ? 10 : o.status === 'printing' ? 40 : o.status === 'ready_for_pickup' ? 90 : 50,
                   estimatedDeliveryTime: formatETA(o.estimated_delivery, o.status),
                   amount: o.grand_total || 0,
                   date: o.created_at ? new Date(o.created_at).toISOString() : new Date().toISOString()
                 }))}
                 onRefresh={handleRefreshOrder}
                 refreshingOrderId={refreshingOrderId}
              />}
            </section>
          </Suspense>
        );
      case 'quick_services':
        return (
          <Suspense fallback={<WidgetSkeleton />}>
            <section>
              <SectionHeader title="Quick Services" actionLabel="View All" href="/app/services" />
              <QuickServicesGrid services={STATIC_QUICK_SERVICES.data.map(mapQuickService)} />
            </section>
          </Suspense>
        );
      case 'todays_highlights':
        return (
          <Suspense fallback={<WidgetSkeleton />}>
            <section>
              <SectionHeader title="Today's Highlights" />
              <TodaysHighlights />
            </section>
          </Suspense>
        );
      case 'announcements':
        return (
          <Suspense fallback={<WidgetSkeleton />}>
            <section>
              <SectionHeader title="Announcements" actionLabel="See All" href="/app/notifications" />
              <AnnouncementCarousel announcements={announcements.length > 0 ? announcements.map(a => {
                let meta = a.metadata;
                if (typeof meta === 'string') {
                  try { meta = JSON.parse(meta); } catch(e) {}
                }
                return {
                  id: a.id,
                  tag: 'Alert',
                  title: a.title,
                  date: new Date(a.created_at || Date.now()).toLocaleDateString(),
                  pinned: a.type === 'banner',
                  priority: a.type === 'banner' ? 1 : 0,
                  category: meta?.announcement_type || a.theme || a.type || 'system',
                  description: a.description || meta?.subtitle || ''
                };
              }) : []} />
            </section>
          </Suspense>
        );
      case 'recent_orders':
        return (
          <Suspense fallback={<WidgetSkeleton />}>
            <section>
              <SectionHeader title="Recent Orders" actionLabel="History" href="/app/orders" />
              <RecentOrders orders={recentOrders.map(o => ({
                 id: o.public_id || o.id,
                 status: o.status,
                 documentName: o.items?.[0]?.document_filename || o.items?.[0]?.manual_title || `Order ${o.public_id || o.id}`,
                 type: o.items?.[0]?.item_type || 'custom',
                 total: `₹${o.grand_total || 0}`,
                 date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Today',
                 eta: o.status === 'delivered' ? 'Delivered' : getDeliveryInfo().targetDay
              }))} />
            </section>
          </Suspense>
        );
      case 'support':
        return (
          <Suspense fallback={<WidgetSkeleton />}>
            <section>
              <SupportCard />
            </section>
          </Suspense>
        );
      default:
        return null;
    }
  };

  return (
    <DashboardEntry>
      <div className="flex flex-col gap-4 w-full">
        <IncompleteProfilePopup />
        <NotificationOptInBanner />
        {hasError && (
          <div className="mx-1 px-4 py-3 bg-red-50 text-red-600 rounded-xl flex items-center justify-between shadow-sm">
            <span className="text-sm font-semibold">Couldn't load your orders.</span>
            <button onClick={() => window.location.reload()} className="text-sm font-bold bg-white px-3 py-1.5 rounded-lg shadow-sm hover:bg-gray-50">Retry</button>
          </div>
        )}
        {activeWidgets.map(widget => {
          const widgetContent = renderWidget(widget.id);
          if (!widgetContent) return null;
          return (
            <React.Fragment key={widget.id}>
              {widgetContent}
            </React.Fragment>
          );
        })}
      </div>
    </DashboardEntry>
  );
}

function IncompleteProfilePopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    workerClient
      .request('/api/student/profile')
      .then((res) => {
        if (!active) return;
        const p = res?.profile || res;
        if (p && !p.roll_number && !p.academic_profile?.roll_number) {
          setOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
        <h3 className="text-lg font-bold text-[#151515]">Complete Your Profile</h3>
        <p className="text-sm text-gray-600">
          Please complete your academic profile (branch, year, section, and roll number) to unlock all campus services.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-2 text-sm font-semibold text-gray-600 rounded-xl hover:bg-gray-100"
          >
            Later
          </button>
          <Link
            href="/app/profile/edit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#FF6B00] rounded-xl hover:bg-orange-600"
          >
            Complete Profile
          </Link>
        </div>
      </div>
    </div>
  );
}

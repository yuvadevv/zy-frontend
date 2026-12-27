"use client";

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { AppHeader } from './AppHeader';
import { BottomNavigation } from './BottomNavigation';
import dynamic from 'next/dynamic';
import { NotificationPermissionPopup } from '@/components/notifications/NotificationPermissionPopup';
// Loaded after the page is interactive: it is only needed when a referral reward arrives
const CoinCelebration = dynamic(() => import('@/features/coins/components/CoinCelebration').then((m) => m.CoinCelebration), { ssr: false });

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user: authUser, isLoading: authLoading } = useAuthSession();
  // The server lets slow-refresh sessions through so the app opens fast; if the session turns out to be dead, go to login.
  useEffect(() => {
    const publicAppRoute = pathname === '/app/login' || pathname.startsWith('/app/otp');
    if (!authLoading && !authUser && !publicAppRoute) {
      // Clear the server-side login cookies first. Otherwise the server still thinks we are signed in, bounces /login
      // back to /app/home, and the screen flashes on and off in a loop.
      const go = () => window.location.replace('/login');
      fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clear: true }) })
        .then(go, go);
    }
  }, [authLoading, authUser, pathname]);
  const isOnboarding = pathname === '/app/onboarding';
  const isFoodRoute = pathname.startsWith('/app/campus-food');
  const isProductDetailPage = isFoodRoute && 
    pathname !== '/app/campus-food' &&
    pathname !== '/app/campus-food/stall' &&
    pathname.replace(/\/$/, '') !== '/app/campus-food/orders';

  const getPageTitle = (path: string) => {
    if (path.includes('/home')) return 'Home';
    if (path === '/app/campus-food/stall') return 'Private Food Stall';
    if (path.includes('/campus-food')) return 'Campus Food';
    if (path.includes('/orders')) return 'Orders';
    if (path.includes('/profile')) return 'Profile';
    if (path.includes('/notifications')) return 'Notifications';
    if (path.includes('/manuals')) return 'Manuals';
    if (path.includes('/hall-tickets')) return 'Hall Tickets';
    if (path.includes('/upload')) return 'Custom Upload';
    if (path.includes('/bus-tracking')) return 'Bus Tracking';
    if (path.includes('/services')) return 'Services';
    if (path.includes('/cart')) return 'Shopping Cart';
    if (path.includes('/checkout')) return 'Secure Checkout';
    if (path.includes('/settings')) return 'Settings';
    if (path.includes('/support')) return 'Support';
    if (path.includes('/offers')) return 'Offers & Discounts';
    if (path.includes('/campus-fest')) return 'Campus Fest';
    if (path.includes('/app/coins')) return 'My Coins';
    if (path.includes('/refer')) return 'Refer & Earn';
    if (path.includes('/leaderboard')) return 'Leaderboards';
    return 'BLINTZY';
  };

  const pageTitle = getPageTitle(pathname);

  return (
    <div className={`mx-auto flex min-h-screen w-full max-w-[430px] flex-col ${isFoodRoute ? 'bg-white' : 'bg-[#FF6B00]'} shadow-2xl relative overflow-x-clip`}>
      {!isOnboarding && !isFoodRoute && <AppHeader title={pageTitle} />}
      {!isOnboarding ? (
        <main className={`flex-1 w-full bg-white ${isFoodRoute ? 'pt-safe pt-2' : 'rounded-t-[28px] -mt-4 pt-4'} relative z-10 px-3.5 pb-28 sm:pb-32`}>
          {children}
        </main>
      ) : (
        children
      )}
      {!isOnboarding && !isProductDetailPage && <BottomNavigation />}
      {authUser?.id && <CoinCelebration studentId={authUser.id} />}
      {authUser?.id && !isOnboarding && <NotificationPermissionPopup />}
    </div>
  );
}

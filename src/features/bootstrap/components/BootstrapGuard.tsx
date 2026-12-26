"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { fetchBootstrapConfig, isTestingEnvironment } from "../services/bootstrapService";
import { SplashScreen } from "./SplashScreen";
import { MaintenanceScreen } from "./MaintenanceScreen";
import { ComingSoonScreen } from "./ComingSoonScreen";
import { ForceUpdateScreen } from "./ForceUpdateScreen";
import { NoInternetScreen } from "./NoInternetScreen";
import { FoodLockedScreen } from "./FoodLockedScreen";

const BOOTSTRAP_CACHE_KEY = "bl_bootstrap_cfg_v1";
const BOOTSTRAP_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
// Never keep the user staring at the splash screen longer than this when the config request is slow.
const SPLASH_MAX_WAIT_MS = 1200;

type BootstrapResult = Awaited<ReturnType<typeof fetchBootstrapConfig>>;

function readCachedBootstrap(): BootstrapResult | null {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.v?.data || Date.now() - parsed.t > BOOTSTRAP_CACHE_MAX_AGE_MS) return null;
    return parsed.v as BootstrapResult;
  } catch {
    return null;
  }
}

export function BootstrapGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOffline, setIsOffline] = React.useState(false);
  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); };
  }, []);

  // Last known config (stale-while-revalidate): the app opens instantly from the cache and is
  // re-validated in the background, instead of blocking every launch on a network round-trip.
  const [cached, setCached] = React.useState<BootstrapResult | null>(null);
  const [waitedTooLong, setWaitedTooLong] = React.useState(false);
  React.useEffect(() => {
    setCached(readCachedBootstrap());
    const t = setTimeout(() => setWaitedTooLong(true), SPLASH_MAX_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  const { data: fetched, isLoading } = useQuery({
    queryKey: ["bootstrap"],
    queryFn: async () => {
      const result = await fetchBootstrapConfig();
      try {
        localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify({ t: Date.now(), v: result }));
      } catch {}
      return result;
    },
    staleTime: 1000 * 15, // 15 seconds caching
    refetchInterval: 1000 * 60 * 2, // Polling every 2 minutes
    retry: 1,
  });
  const data = fetched ?? cached ?? undefined;

  const [dismissedComingSoon, setDismissedComingSoon] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('dismissedComingSoon') === 'true') {
      setDismissedComingSoon(true);
    }
  }, []);

  const isAdminOrVendor = pathname?.startsWith('/admin') || pathname?.startsWith('/vendor');

  const isPublicRoute = !pathname?.startsWith('/app') && !isAdminOrVendor;

  const handleDismiss = () => {
    setDismissedComingSoon(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dismissedComingSoon', 'true');
    }
    if (!isPublicRoute) {
      window.location.href = '/';
    }
  };

  if (isOffline) return <NoInternetScreen />;
  if (!data && isLoading && !waitedTooLong) {
    if (isPublicRoute) return <>{children}</>;
    return <SplashScreen />;
  }
  // No config available (slow or failed request): let the app open instead of hanging on the splash forever.
  // Maintenance / force-update screens still apply as soon as a config arrives or is cached.
  if (data?.data.maintenance && !isAdminOrVendor) return <MaintenanceScreen />;
  if (data?.data.coming_soon && !isAdminOrVendor) {
    if (isPublicRoute && dismissedComingSoon) {
      return <>{children}</>;
    }
    return <ComingSoonScreen onDismiss={handleDismiss} />;
  }
  if (data?.data.force_update && !isAdminOrVendor) return <ForceUpdateScreen />;

  const isTesting = isTestingEnvironment();
  const isFoodLocked = data?.data 
    ? Boolean(data.data.is_food_locked_for_current_client) 
    : !isTesting;

  // Only the campus-food browse screens are locked. Dish, cart, checkout and order pages stay open so KREYA'27 fest
  // orders work; the server still refuses any cart that contains locked campus-counter dishes.
  const isCampusBrowse = pathname === '/app/campus-food' || pathname === '/app/campus-food/' || pathname === '/app/campus-food/stall';
  if (isCampusBrowse && isFoodLocked && !isAdminOrVendor) {
    return <FoodLockedScreen message={data?.data?.food_service_lock_message} />;
  }
  return <>{children}</>;
}

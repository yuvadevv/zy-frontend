import { workerClient } from '@/lib/api/workerClient';

export interface BootstrapConfig {
  maintenance: boolean;
  maintenance_message?: string;
  coming_soon: boolean;
  minimum_version: string;
  latest_version: string;
  force_update: boolean;
  feature_flags: Record<string, boolean>;
  support: string;
  server_time: string;
  orders_enabled: boolean;
  printing_orders_enabled: boolean;
  food_orders_enabled: boolean;
  kreya_orders_enabled: boolean;
  kreya_orders_paused_message?: string;
  orders_paused_message: string;
  food_service_enabled: boolean;
  food_service_main_locked: boolean;
  food_service_testing_allowed: boolean;
  food_service_status: 'active' | 'locked';
  food_service_lock_message?: string;
  is_food_locked_for_current_client: boolean;
  social_links?: {
    twitter?: string;
    linkedin?: string;
    instagram?: string;
  };
}

export function isTestingEnvironment(): boolean {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === 'testing' || 
           process.env.VERCEL_GIT_COMMIT_REF === 'testing';
  }
  const host = window.location.hostname.toLowerCase();
  const search = window.location.search.toLowerCase();

  // Explicit URL query overrides (allows testing both states easily anywhere)
  if (search.includes('branch=testing') || search.includes('test_food=true')) return true;
  if (search.includes('branch=main') || search.includes('lock_food=true') || search.includes('preview_lock=true')) return false;

  // Check if deployed on testing branch
  if (host.includes('git-testing') || host.includes('-testing') || host.includes('testing.')) return true;
  if (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === 'testing') return true;

  // Production main branch
  if (host.includes('blintzy.com') || host.includes('blintzy.in') || host.includes('blintzy-main')) return false;

  // Localhost simulation: allows developers to toggle simulated branch in localStorage
  const simBranch = typeof window !== 'undefined' ? localStorage.getItem('bl_simulate_branch') : null;
  if (simBranch === 'main') return false;
  if (simBranch === 'testing') return true;

  // Default for local development
  return host.includes('localhost') || host.includes('127.0.0.1');
}

export async function fetchBootstrapConfig(): Promise<{ success: boolean; data: BootstrapConfig }> {
  const isTesting = isTestingEnvironment();

  try {
    const rawResponse = await workerClient.getPlatformStatus();
    const response = rawResponse.data || rawResponse;

    const isMaintenance = typeof response.maintenance_mode === 'object' && response.maintenance_mode !== null
      ? Boolean((response.maintenance_mode as any).enabled)
      : Boolean(response.maintenance_mode);

    const isComingSoon = typeof response.coming_soon === 'object' && response.coming_soon !== null
      ? Boolean((response.coming_soon as any).enabled)
      : Boolean(response.coming_soon);

    // Order Acceptance & Stop Orders
    let ordersEnabled = true;
    if (response.orders_enabled !== undefined) {
      ordersEnabled = Boolean(response.orders_enabled);
    } else if (response.service_timings?.orders_enabled !== undefined) {
      ordersEnabled = Boolean(response.service_timings.orders_enabled);
    }

    let printingOrdersEnabled = true;
    if (response.printing_orders_enabled !== undefined) {
      printingOrdersEnabled = Boolean(response.printing_orders_enabled);
    } else if (response.service_timings?.printing_orders_enabled !== undefined) {
      printingOrdersEnabled = Boolean(response.service_timings.printing_orders_enabled);
    }

    let foodOrdersEnabled = true;
    if (response.food_orders_enabled !== undefined) {
      foodOrdersEnabled = Boolean(response.food_orders_enabled);
    } else if (response.service_timings?.food_orders_enabled !== undefined) {
      foodOrdersEnabled = Boolean(response.service_timings.food_orders_enabled);
    }

    const kreyaOrdersEnabled = response.kreya_orders_enabled === undefined ? true : Boolean(response.kreya_orders_enabled);

    const ordersPausedMessage = response.orders_paused_message ||
      response.service_timings?.orders_paused_message ||
      'We are temporarily not accepting new orders right now. Please check back soon!';

    let foodServiceEnabled = true;
    if (response.food_service_enabled !== undefined) {
      foodServiceEnabled = Boolean(response.food_service_enabled);
    } else if (response.service_timings?.food_service_enabled !== undefined) {
      foodServiceEnabled = Boolean(response.service_timings.food_service_enabled);
    }

    let foodServiceMainLocked = true;
    if (response.food_service_main_locked !== undefined) {
      foodServiceMainLocked = Boolean(response.food_service_main_locked);
    } else if (response.service_timings?.food_service_main_locked !== undefined) {
      foodServiceMainLocked = Boolean(response.service_timings.food_service_main_locked);
    }

    // Determine lock for THIS client:
    // 1. If master switch disabled -> locked everywhere (both main & testing)
    // 2. Else if food_service_main_locked is explicitly false -> unlocked everywhere (live)
    // 3. Else if on testing environment -> UNLOCKED (allowed for testing)
    // 4. Else (main branch / production) -> LOCKED
    let isFoodLockedForCurrentClient = false;
    if (!foodServiceEnabled) {
      isFoodLockedForCurrentClient = true;
    } else if (!foodServiceMainLocked) {
      isFoodLockedForCurrentClient = false;
    } else if (isTesting) {
      isFoodLockedForCurrentClient = false;
    } else {
      isFoodLockedForCurrentClient = true;
    }

    const foodLockMessage = response.food_service_lock_message || 
      response.service_timings?.food_service_lock_message || 
      'Campus Food ordering is launching soon! Please check back later.';

    return {
      success: true,
      data: {
        maintenance: isMaintenance,
        maintenance_message: response.maintenance_message,
        coming_soon: isComingSoon,
        minimum_version: "1.0.0",
        latest_version: "1.0.0",
        force_update: false,
        feature_flags: {},
        support: response.support_email || "",
        server_time: new Date().toISOString(),
        orders_enabled: ordersEnabled,
        printing_orders_enabled: printingOrdersEnabled,
        food_orders_enabled: foodOrdersEnabled,
        kreya_orders_enabled: kreyaOrdersEnabled,
        kreya_orders_paused_message: response.kreya_orders_paused_message || undefined,
        orders_paused_message: ordersPausedMessage,
        food_service_enabled: foodServiceEnabled,
        food_service_main_locked: foodServiceMainLocked,
        food_service_testing_allowed: foodServiceEnabled,
        food_service_status: isFoodLockedForCurrentClient ? 'locked' : 'active',
        food_service_lock_message: foodLockMessage,
        is_food_locked_for_current_client: isFoodLockedForCurrentClient,
        social_links: response.social_links || {}
      }
    };
  } catch (err) {
    console.warn('Failed to fetch platform status (fallback active):', err);
    // On main fallback -> locked; On testing fallback -> unlocked
    const isFoodLockedForCurrentClient = !isTesting;

    return {
      success: false,
      data: {
        maintenance: false,
        maintenance_message: "",
        coming_soon: false,
        minimum_version: "1.0.0",
        latest_version: "1.0.0",
        force_update: false,
        feature_flags: {},
        support: "",
        server_time: new Date().toISOString(),
        orders_enabled: true,
        printing_orders_enabled: true,
        food_orders_enabled: true,
        kreya_orders_enabled: true,
        orders_paused_message: 'We are temporarily not accepting new orders right now. Please check back soon!',
        food_service_enabled: true,
        food_service_main_locked: true,
        food_service_testing_allowed: true,
        food_service_status: isFoodLockedForCurrentClient ? 'locked' : 'active',
        food_service_lock_message: 'Campus Food ordering is launching soon! Please check back later.',
        is_food_locked_for_current_client: isFoodLockedForCurrentClient,
        social_links: {}
      }
    };
  }
}

import { getDeviceId } from '@/lib/deviceId';
import { SessionManager } from '@/utils/SessionManager';

const rawWorkerUrl = process.env.NEXT_PUBLIC_WORKER_URL || 'http://127.0.0.1:8787';
// Force localhost instead of 127.0.0.1 so that HttpOnly cookies set on localhost are sent
const WORKER_URL = rawWorkerUrl.replace('127.0.0.1', 'localhost');

// --- Request sharing -------------------------------------------------------------------------------------------
// Several components ask for the same thing while a page opens (platform status x5, leaderboard x4, banners x4...).
// 1) identical GETs that are already in flight share ONE network call
// 2) a few public, slow-changing endpoints are also remembered for a few seconds
const inFlight = new Map<string, Promise<any>>();
const recent = new Map<string, { t: number; v: any }>();
const SHORT_CACHE_MS = 8000;
const SHORT_CACHE_PATHS = ['/api/platform/status', '/api/content', '/api/referrals/leaderboard', '/api/kreya27/event', '/api/food/vendors'];
const clone = (v: any) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));

export const workerClient = {
  async fetch(endpoint: string, options: RequestInit = {}, requireAuth = true): Promise<any> {
    const method = (options.method || 'GET').toUpperCase();
    if (method !== 'GET' || options.body || options.signal) return this._fetchRaw(endpoint, options, requireAuth);
    const key = `${requireAuth ? 'a' : 'p'}|${endpoint}`;
    const cacheable = SHORT_CACHE_PATHS.some((p) => endpoint.startsWith(p));
    if (cacheable) {
      const hit = recent.get(key);
      if (hit && Date.now() - hit.t < SHORT_CACHE_MS) return clone(hit.v);
    }
    let pending = inFlight.get(key);
    if (!pending) {
      pending = this._fetchRaw(endpoint, options, requireAuth)
        .then((v: any) => { if (cacheable) recent.set(key, { t: Date.now(), v }); return v; })
        .finally(() => { inFlight.delete(key); });
      inFlight.set(key, pending);
    }
    return pending.then(clone);
  },

  async _fetchRaw(endpoint: string, options: RequestInit = {}, requireAuth = true) {
    const headers = new Headers(options.headers || {});

    // Don't set Content-Type if we are sending FormData (browser needs to set it with boundary)
    const isFormData = options.body instanceof FormData || (options.body && options.body.constructor && options.body.constructor.name === 'FormData');
    if (!isFormData && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (requireAuth) {
      const token = await SessionManager.getValidToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }
    { const did = getDeviceId(); if (did) headers.set('X-Device-Id', did); }

    let response: Response;
    try {
      const controller = new AbortController();
      const timeoutMs = (options as any)?.timeoutMs || 30000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      let signal: AbortSignal = controller.signal;
      if (options.signal) {
        if (typeof AbortSignal !== 'undefined' && 'any' in AbortSignal) {
          signal = (AbortSignal as any).any([options.signal, controller.signal]);
        } else {
          options.signal.addEventListener('abort', () => controller.abort());
          signal = controller.signal;
        }
      }

      try {
        response = await fetch(`${WORKER_URL}${endpoint}`, {
          cache: 'no-store',
          credentials: 'include',
          ...options,
          signal,
          headers
        });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (networkErr: any) {
      if (networkErr?.name === 'AbortError') {
        throw new Error('Backend request timed out (campus network firewall or high latency)');
      }
      throw new Error(networkErr?.message || 'Failed to connect to backend server');
    }

    if (response.status === 401 && requireAuth) {
      const refreshed = await SessionManager.refreshSession();
      if (refreshed.token) {
        headers.set('Authorization', `Bearer ${refreshed.token}`);
        try {
          response = await fetch(`${WORKER_URL}${endpoint}`, {
            cache: 'no-store',
            credentials: 'include',
            ...options,
            headers
          });
        } catch {}
      }
    }

    const data = await response.json().catch(() => ({
      error: `Server responded with status ${response.status} (non-JSON response). The backend API endpoint may be unreachable or blocked.`
    }));

    if (!response.ok) {
      throw new Error(data.error?.message || data.error || 'Worker API error');
    }

    return data;
  },

  async request(endpoint: string, options: RequestInit = {}, requireAuth = true) {
    return this.fetch(endpoint, options, requireAuth);
  },

  async getCustomFileDownloadUrl(fileId: string) {
    const res = await this.fetch(`/api/custom-files/${fileId}/download`);
    const blob = await (res as unknown as Response).blob();
    return URL.createObjectURL(blob);
  },

  async fetchBlob(endpoint: string, options: RequestInit = {}, requireAuth = true) {
    const headers = new Headers(options.headers || {});

    if (requireAuth) {
      const token = await SessionManager.getValidToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }
    { const did = getDeviceId(); if (did) headers.set('X-Device-Id', did); }

    let response = await fetch(`${WORKER_URL}${endpoint}`, {
      cache: 'no-store',
      credentials: 'include',
      ...options,
      headers
    });

    if (response.status === 401 && requireAuth) {
      const refreshed = await SessionManager.refreshSession();
      if (refreshed.token) {
        headers.set('Authorization', `Bearer ${refreshed.token}`);
        response = await fetch(`${WORKER_URL}${endpoint}`, {
          cache: 'no-store',
          credentials: 'include',
          ...options,
          headers
        });
      }
    }

    if (!response.ok) {
      let errorMessage = 'Worker API error';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error?.message || errorData.error || errorMessage;
      } catch (e) {
        // Not JSON
        errorMessage = `HTTP error ${response.status}`;
      }
      throw new Error(errorMessage);
    }

    return await response.blob();
  },

  async getPlatformStatus() {
    return this.fetch('/api/platform/status', {}, false);
  },

  async getDeliverySchedule() {
    return this.fetch('/api/public/delivery-schedule', {}, false);
  },

  async getPublicPricingSettings() {
    return this.fetch('/api/public/settings/pricing', {}, false);
  },

  async getBindingPricingRules() {
    return this.fetch('/api/pricing/binding', {}, false);
  },

  async getCodeTantraSettings() {
    return this.fetch('/api/public/settings/code-tantra', {}, false);
  },

  async getFaqs() {
    return this.fetch('/api/faqs', {}, false);
  },

  async getContent(type?: string) {
    const query = type ? `?type=${type}` : '';
    return this.fetch(`/api/content${query}`, {}, false);
  },

  async getManualFilters() {
    return this.fetch('/api/manuals/filters', {}, false);
  },

  async getManuals(params: Record<string, string> = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `/api/manuals?${query}` : '/api/manuals';
    return this.fetch(endpoint, {}, false);
  },

  async getManual(id: string) {
    return this.fetch(`/api/manuals/${id}`, {}, false);
  },

  async getManualFileBlob(id: string) {
    return this.fetchBlob(`/api/manuals/${id}/file`, {}, true);
  },

  // Document Endpoints (Auth Required)
  async uploadDocument(file: File, documentType: 'hall_ticket' | 'custom', pageCount: string, documentId?: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    formData.append('pageCount', pageCount);
    if (documentId) {
      formData.append('documentId', documentId);
    }

    return this.fetch('/api/documents', {
      method: 'POST',
      body: formData
    });
  },

  async getDocument(id: string) {
    return this.fetch(`/api/documents/${id}`);
  },

  async deleteDocument(id: string) {
    return this.fetch(`/api/documents/${id}`, {
      method: 'DELETE'
    });
  },

  async createOversizedRequest(payload: any) {
    return this.fetch('/api/custom-files/oversized-requests', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Orders Endpoints (Auth Required)
  async createOrder(
    items: unknown[],
    deliveryDetails: unknown,
    couponCode?: string | null,
    offerCode?: string | null,
    fulfilmentMode?: string,
    deliveryBlock?: string | null
  ) {
    return this.fetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ items, deliveryDetails, couponCode, offerCode, fulfilmentMode, deliveryBlock })
    });
  },

  async getOrders() {
    return this.fetch('/api/orders');
  },

  async getOffers() {
    return this.fetch('/api/offers');
  },

  async calculatePricing(payload: any) {
    return this.fetch('/api/orders/calculate-pricing', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getOrder(id: string) {
    return this.fetch(`/api/orders/${id}`);
  },

  async confirmDocument(id: string) {
    return this.fetch(`/api/orders/${id}/confirm-document`, {
      method: 'POST'
    });
  },

  async finalConfirmOrder(id: string) {
    return this.fetch(`/api/orders/${id}/final-confirm`, {
      method: 'POST'
    });
  },

  // Payments Endpoints (Auth Required)
  async createPayment(orderId: string) {
    return this.fetch('/api/payments/create', {
      method: 'POST',
      body: JSON.stringify({ orderId })
    });
  },

  async verifyPayment(providerOrderId: string, providerPaymentId: string, providerSignature?: string) {
    return this.fetch('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ providerOrderId, providerPaymentId, providerSignature })
    });
  },

  // Refunds
  async getRefundHistory() {
    return this.fetch('/api/refunds');
  },

  // Notifications
  async getNotifications() {
    return this.fetch('/api/notifications');
  },

  async markNotificationRead(id: string) {
    return this.fetch(`/api/notifications/${id}/read`, {
      method: 'POST'
    });
  },

  // Referrals
  async getReferralDetails() {
    return this.fetch('/api/referrals/me');
  },

  async attributeReferral(referralCode: string) {
    return this.fetch('/api/referrals/attribute', {
      method: 'POST',
      body: JSON.stringify({ referral_code: referralCode })
    });
  },

  async getReferralLeaderboard(type: 'connectors' | 'qualified' = 'connectors', limit = 50) {
    return this.fetch(`/api/referrals/leaderboard?type=${type}&limit=${limit}`, {}, false);
  },

  // BLINTZY Coins
  async getCoins() {
    return this.fetch('/api/coins/me');
  },

  async getAmbassadorStatus() {
    return this.fetch('/api/referrals/ambassador-status', {}, false);
  },

  async subscribeAmbassadorNotification(email?: string) {
    return this.fetch('/api/referrals/ambassador-notify', {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {})
    });
  },

  async validateReferralCode(code: string) {
    return this.fetch(`/api/referrals/validate/${encodeURIComponent(code)}`, {}, false);
  },

  // Campus Food Ordering & Public Discovery Endpoints
  async getFoodProducts(params?: { vendorId?: string; categoryId?: string; dietary?: string; search?: string; scope?: 'campus' | 'kreya27' | 'all' }) {
    const query = new URLSearchParams();
    if (params?.scope && params.scope !== 'campus') query.set('scope', params.scope);
    if (params?.vendorId) query.set('vendorId', params.vendorId);
    if (params?.categoryId) query.set('categoryId', params.categoryId);
    if (params?.dietary) query.set('dietary', params.dietary);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return this.fetch(`/api/food/products${qs ? `?${qs}` : ''}`, {}, false);
  },

  async getFoodProductById(id: string) {
    return this.fetch(`/api/food/products/${encodeURIComponent(id)}`, {}, false);
  },

  async getFoodCategories() {
    return this.fetch('/api/food/categories', {}, false);
  },

  // Campus Food Ordering & Payment Endpoints
  async previewFoodOrder(items: Array<{ productId: string; quantity: number; cookingNotes?: string }>, vendorId?: string, paymentMethod?: string) {
    return this.fetch('/api/food/orders/preview', {
      method: 'POST',
      body: JSON.stringify({ items, vendorId, paymentMethod })
    }, false);
  },

  async payFoodOrder(orderId: string) {
    return this.fetch(`/api/food/orders/${encodeURIComponent(orderId)}/pay`, { method: 'POST', body: JSON.stringify({}) }, true);
  },

  async validateFoodCoupon(code: string, items: Array<{ productId: string; quantity: number }>) {
    return this.fetch('/api/food/coupons/validate', { method: 'POST', body: JSON.stringify({ code, items }) }, true);
  },

  async getFoodCoupons(vendorIds: string[]) {
    const qs = vendorIds.length ? `?vendorIds=${encodeURIComponent(vendorIds.join(','))}` : '';
    return this.fetch(`/api/food/coupons${qs}`, {}, false);
  },

  async getFoodPickupSlots(vendorIds: string[]) {
    const qs = vendorIds.length ? `?vendorIds=${encodeURIComponent(vendorIds.join(','))}` : '';
    return this.fetch(`/api/food/pickup-slots${qs}`, {}, false);
  },

  async createFoodOrder(payload: {
    items: Array<{ productId: string; quantity: number; cookingNotes?: string }>;
    vendorId?: string;
    paymentMethod: 'ONLINE_UPI' | 'CASH_AT_COUNTER';
    idempotencyKey?: string;
    studentName?: string;
    studentPhone?: string;
    pickupSlot?: { type: 'quick'; minutes: number } | { type: 'slot'; slotId: string } | { type: 'day'; date: string };
    useCoins?: boolean;
    couponCode?: string;
  }) {
    return this.fetch('/api/food/orders/create', {
      method: 'POST',
      body: JSON.stringify(payload)
    }, true);
  },

  async verifyFoodPayment(payload: {
    orderId?: string;
    checkoutId?: string;
    providerOrderId: string;
    providerPaymentId: string;
    providerSignature?: string;
  }) {
    return this.fetch('/api/food/orders/verify-payment', {
      method: 'POST',
      body: JSON.stringify(payload)
    }, true);
  },

  async getFoodOrders() {
    return this.fetch('/api/food/orders', {}, true);
  },

  async getFoodOrder(id: string) {
    return this.fetch(`/api/food/orders/${id}`, {}, true);
  },

  async cancelFoodOrder(id: string) {
    return this.fetch(`/api/food/orders/${id}/cancel`, { method: 'POST' }, true);
  },

  async reportFoodOrderIssue(id: string, payload: { issueType: string; description: string }) {
    return this.fetch(`/api/food/orders/${id}/issue`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }, true);
  },

  async verifyFoodPickup(id: string, credential: string) {
    return this.fetch(`/api/food/orders/${id}/verify-pickup`, {
      method: 'POST',
      body: JSON.stringify({ credential })
    }, false);
  },

  // Vendor Operations & Kitchen Management
  async getVendorFoodDashboard(vendorId: string) {
    return this.fetch(`/api/food/vendor/dashboard?vendorId=${encodeURIComponent(vendorId)}`, {}, false);
  },

  async getVendorFoodOrders(vendorId: string, status = 'all') {
    return this.fetch(`/api/food/vendor/orders?vendorId=${encodeURIComponent(vendorId)}&status=${encodeURIComponent(status)}`, {}, false);
  },

  async updateVendorFoodOrderStatus(orderId: string, status: string, vendorId: string) {
    return this.fetch(`/api/food/vendor/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, vendorId })
    }, false);
  },

  async getVendorFoodMenu(vendorId: string, mealType = 'all') {
    return this.fetch(`/api/food/vendor/menu?vendorId=${encodeURIComponent(vendorId)}&mealType=${encodeURIComponent(mealType)}`, {}, false);
  },

  async createVendorFoodMenuItem(payload: {
    vendorId: string;
    name: string;
    description?: string;
    price: number;
    categoryId: string;
    dietary: 'veg' | 'non-veg' | 'egg';
    image?: string;
    stock?: number;
    mealType?: string;
  }) {
    return this.fetch('/api/food/vendor/menu', {
      method: 'POST',
      body: JSON.stringify(payload)
    }, false);
  },

  async updateVendorFoodMenuItem(id: string, payload: any) {
    return this.fetch(`/api/food/vendor/menu/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }, false);
  },

  async toggleVendorFoodItemAvailability(id: string, isAvailable: boolean, vendorId: string) {
    return this.fetch(`/api/food/vendor/menu/${encodeURIComponent(id)}/toggle-availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable, vendorId })
    }, false);
  },

  async updateVendorFoodStock(productId: string, newStock: number, vendorId: string, reason?: string) {
    return this.fetch('/api/food/vendor/inventory/update-stock', {
      method: 'PATCH',
      body: JSON.stringify({ productId, newStock, vendorId, reason })
    }, false);
  },

  async verifyVendorFoodPickup(credential: string, vendorId: string) {
    return this.fetch('/api/food/vendor/verify-pickup', {
      method: 'POST',
      body: JSON.stringify({ credential, vendorId })
    }, false);
  },

  // Push Notifications API
  async subscribePush(payload: {
    fcmToken: string;
    platform?: string;
    deviceInfo?: string;
    preferences?: any;
  }) {
    return this.fetch('/api/notifications/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(payload)
    }, true);
  },

  async pushStatus(fcmToken: string) {
    return this.fetch(`/api/notifications/push/status?token=${encodeURIComponent(fcmToken)}`, {}, true);
  },

  async unsubscribePush(fcmToken?: string) {
    return this.fetch('/api/notifications/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ fcmToken })
    }, true);
  },

  async getPushPreferences() {
    return this.fetch('/api/notifications/push/preferences', {}, true);
  },

  async updatePushPreferences(preferences: any) {
    return this.fetch('/api/notifications/push/preferences', {
      method: 'PUT',
      body: JSON.stringify({ preferences })
    }, true);
  }
};


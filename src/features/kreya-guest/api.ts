import type { GuestPass } from './store';

// Same address the app uses to reach the BLINTZY backend
const BASE = (process.env.NEXT_PUBLIC_WORKER_URL || 'http://127.0.0.1:8787').replace('127.0.0.1', 'localhost');

export class GuestApiError extends Error {
  code: string; status: number;
  constructor(message: string, code: string, status: number) { super(message); this.code = code; this.status = status; }
}

async function call(path: string, opts: { method?: string; body?: unknown; token?: string } = {}) {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new GuestApiError('No internet. Please check your connection and try again.', 'NETWORK', 0);
  }
  let json: any = null;
  try { json = await res.json(); } catch { /* not json */ }
  if (!res.ok || json?.success === false) {
    throw new GuestApiError(json?.error?.message || json?.message || 'Something went wrong. Please try again.', json?.error?.code || 'ERROR', res.status);
  }
  return json?.data ?? json;
}

export const guestApi = {
  register: (b: { name: string; college: string; phone: string }): Promise<GuestPass> => call('/api/kreya27/guest', { method: 'POST', body: b }),
  preview: (items: Array<{ productId: string; quantity: number }>, paymentMethod?: string) => call('/api/food/orders/preview', { method: 'POST', body: { items, paymentMethod } }),
  createOrder: (token: string, body: unknown) => call('/api/food/orders/create', { method: 'POST', body, token }),
  verifyPayment: (token: string, body: unknown) => call('/api/food/orders/verify-payment', { method: 'POST', body, token }),
  recover: (b: { phone: string; check: string }): Promise<GuestPass> => call('/api/kreya27/guest/recover', { method: 'POST', body: b }),
  coupons: (ids: string[]) => call(`/api/food/coupons${ids.length ? `?vendorIds=${encodeURIComponent(ids.join(','))}` : ''}`),
  checkCoupon: (code: string, items: Array<{ productId: string; quantity: number }>, paymentMethod?: string) => call('/api/food/coupons/check', { method: 'POST', body: { code, items, paymentMethod } }),
  myOrders: (token: string) => call('/api/food/orders', { token }),
};

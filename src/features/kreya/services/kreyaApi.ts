import { workerClient } from '@/lib/api/workerClient';

export interface KreyaEvent {
  id: string;
  name: string;
  startsAt: number;
  endsAt: number;
  isActive: boolean;
}

export interface KreyaStall {
  id: string;
  name: string;
  category?: string;
  description?: string;
  status: string;
  approvalStatus: string;
}

export interface KreyaMenuItem {
  id: string;
  stallId: string;
  name: string;
  description?: string;
  price: number;
  stock: number;
  isAvailable: boolean;
}

export interface KreyaOrder {
  id: string;
  stallId: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  ticketCode: string;
  createdAt: number;
}

export const kreyaApi = {
  getEvent: (): Promise<{ event: KreyaEvent }> => workerClient.request('/api/kreya/event', {}, false),
  listStalls: (category?: string): Promise<{ stalls: KreyaStall[] }> =>
    workerClient.request(
      category ? `/api/kreya/stalls?category=${encodeURIComponent(category)}` : '/api/kreya/stalls',
      {},
      false
    ),
  getStall: (stallId: string): Promise<{ stall: KreyaStall }> =>
    workerClient.request(`/api/kreya/stalls/${encodeURIComponent(stallId)}`, {}, false),
  getStallMenu: (stallId: string): Promise<{ items: KreyaMenuItem[] }> =>
    workerClient.request(`/api/kreya/stalls/${encodeURIComponent(stallId)}/menu`, {}, false),
  createOrder: (payload: {
    stallId: string;
    items: { itemId: string; quantity: number }[];
    paymentMethod: 'CASH_AT_COUNTER' | 'ONLINE_UPI';
    idempotencyKey: string;
  }): Promise<{ order: KreyaOrder; idempotent: boolean }> =>
    workerClient.request('/api/kreya/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listMyOrders: (): Promise<{ orders: KreyaOrder[] }> => workerClient.request('/api/kreya/orders'),
  getOrder: (orderId: string): Promise<{ order: KreyaOrder }> =>
    workerClient.request(`/api/kreya/orders/${encodeURIComponent(orderId)}`),
  getOrderTicket: (orderId: string): Promise<{ ticket: { ticketCode: string; orderId: string; status: string } }> =>
    workerClient.request(`/api/kreya/orders/${encodeURIComponent(orderId)}/ticket`),
  submitUtrPayment: (orderId: string, payload: { utr: string; screenshotUrl?: string }): Promise<{ payment: { id: string; status: string; utr: string } }> =>
    workerClient.request(`/api/kreya/orders/${encodeURIComponent(orderId)}/upi-utr`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { FoodProduct, FoodCartItem, FoodOrder, FoodPaymentMethod, CustomizationOption, FoodVendorGroup } from '../types';

interface FoodCartState {
  items: FoodCartItem[];
  vendorId: string | null;
  vendorName: string | null;
  counterLocation: string | null;

  // Conflict modal state (deprecated/no-op in unified multi-counter cart)
  conflictItem: FoodProduct | null;
  isConflictModalOpen: boolean;

  // Cart Drawer open/close state
  isCartDrawerOpen: boolean;

  // Active / Last placed order
  activeOrder: FoodOrder | null;
  orderHistory: FoodOrder[];

  // Actions
  addItem: (product: FoodProduct, quantity?: number, selectedOptions?: Record<string, CustomizationOption>, notes?: string) => void;
  confirmVendorSwitch: () => void;
  cancelVendorSwitch: () => void;
  updateQuantity: (cartItemId: string, newQuantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  placeOrder: (paymentMethod: FoodPaymentMethod) => FoodOrder;
  setActiveOrder: (order: FoodOrder) => void;
  clearActiveOrder: () => void;

  // Computeds
  syncAvailability: (live: Array<{ id: string; stock?: number; isAvailable?: boolean; price?: number }>) => { removed: string[]; reduced: string[] };
  getItemQuantity: (productId: string) => number;
  getTotalCount: () => number;
  getSubtotal: () => number;
  getGrandTotal: () => number;
  getVendorGroups: () => FoodVendorGroup[];
}

/** Most portions of one dish a student may hold: never more than what is in stock, never more than 10. */
export const MAX_PER_ITEM = 10;
export function maxQuantityFor(product: Pick<FoodProduct, 'stock' | 'isAvailable'>): number {
  if (product.isAvailable === false) return 0;
  if (typeof product.stock === 'number') return Math.max(0, Math.min(MAX_PER_ITEM, product.stock));
  return MAX_PER_ITEM;
}

export const useFoodCart = create<FoodCartState>()(
  persist(
    (set, get) => ({
      items: [],
      vendorId: null,
      vendorName: null,
      counterLocation: null,
      conflictItem: null,
      isConflictModalOpen: false,
      isCartDrawerOpen: false,
      activeOrder: null,
      orderHistory: [],

      addItem: (product, quantity = 1, selectedOptions, notes) => {
        const { items } = get();

        // Calculate unit price with options
        let extraOptionsPrice = 0;
        if (selectedOptions) {
          Object.values(selectedOptions).forEach((opt) => {
            extraOptionsPrice += opt.extraPrice || 0;
          });
        }
        const unitPrice = product.price + extraOptionsPrice;

        // Generate cart item key based on product id
        const cartItemId = `${product.id}`;

        const existingIndex = items.findIndex((item) => item.id === cartItemId);
        const maxQty = maxQuantityFor(product);
        if (maxQty <= 0) return; // sold out / switched off: nothing can be added

        let newItems: FoodCartItem[];
        if (existingIndex > -1) {
          newItems = [...items];
          const newQty = Math.min(maxQty, newItems[existingIndex].quantity + quantity);
          newItems[existingIndex] = {
            ...newItems[existingIndex],
            quantity: newQty,
            totalPrice: newQty * unitPrice,
            // a new instruction replaces the old one; adding again without one keeps what was already asked
            notes: notes && notes.trim() ? notes.trim().slice(0, 150) : newItems[existingIndex].notes,
          };
        } else {
          const startQty = Math.min(maxQty, quantity);
          const newItem: FoodCartItem = {
            id: cartItemId,
            productId: product.id,
            product,
            quantity: startQty,
            selectedOptions,
            notes: notes ? notes.trim().slice(0, 150) || undefined : undefined,
            unitPrice,
            totalPrice: unitPrice * startQty,
          };
          newItems = [...items, newItem];
        }

        set({
          items: newItems,
          vendorId: product.vendorId,
          vendorName: product.vendorName,
          counterLocation: product.counterLocation,
          isConflictModalOpen: false,
          conflictItem: null,
        });
      },

      confirmVendorSwitch: () => {
        set({ isConflictModalOpen: false, conflictItem: null });
      },

      cancelVendorSwitch: () => {
        set({ isConflictModalOpen: false, conflictItem: null });
      },

      updateQuantity: (cartItemId, newQuantity) => {
        const { items } = get();
        if (newQuantity <= 0) {
          get().removeItem(cartItemId);
          return;
        }

        const newItems = items.map((item) => {
          if (item.id === cartItemId) {
            const qty = Math.min(newQuantity, maxQuantityFor(item.product));
            return {
              ...item,
              quantity: qty,
              totalPrice: item.unitPrice * qty,
            };
          }
          return item;
        });

        set({ items: newItems });
      },

      removeItem: (cartItemId) => {
        const { items } = get();
        const newItems = items.filter((item) => item.id !== cartItemId);
        if (newItems.length === 0) {
          set({
            items: [],
            vendorId: null,
            vendorName: null,
            counterLocation: null,
          });
        } else {
          set({ items: newItems });
        }
      },

      clearCart: () => {
        set({
          items: [],
          vendorId: null,
          vendorName: null,
          counterLocation: null,
          conflictItem: null,
          isConflictModalOpen: false,
        });
      },

      openCartDrawer: () => set({ isCartDrawerOpen: true }),
      closeCartDrawer: () => set({ isCartDrawerOpen: false }),

      placeOrder: (paymentMethod) => {
        const { items, vendorId, vendorName, counterLocation, orderHistory } = get();
        const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
        const platformFee = 0;
        const tax = 0;
        const grandTotal = subtotal;

        const randomNum = Math.floor(100 + Math.random() * 900);
        const tokenNumber = `#F-${randomNum}`;
        const orderId = `BLZ-FOOD-${Date.now().toString().slice(-6)}`;

        const order: FoodOrder = {
          orderId,
          tokenNumber,
          vendorId: vendorId || 'unknown',
          vendorName: vendorName || 'Campus Counter',
          counterLocation: counterLocation || 'Main Counter',
          items: [...items],
          subtotal,
          platformFee,
          tax,
          grandTotal,
          paymentMethod,
          paymentStatus: paymentMethod === 'ONLINE_UPI' ? 'PAID' : 'PENDING_AT_COUNTER',
          status: 'PLACED',
          createdAt: Date.now(),
          estimatedPickupMinutes: 10,
        };

        set({
          activeOrder: order,
          orderHistory: [order, ...orderHistory],
          items: [],
          vendorId: null,
          vendorName: null,
          counterLocation: null,
          isCartDrawerOpen: false,
        });

        return order;
      },

      setActiveOrder: (order) => {
        const { orderHistory } = get();
        set({
          activeOrder: order,
          orderHistory: [
            order,
            ...orderHistory.filter(
              (o) =>
                (o.id || o.orderId || o.orderNumber) !==
                (order.id || order.orderId || order.orderNumber)
            ),
          ],
          items: [],
          vendorId: null,
          vendorName: null,
          counterLocation: null,
          isCartDrawerOpen: false,
        });
      },

      clearActiveOrder: () => set({ activeOrder: null }),

      // Re-check every cart line against live stock; drop sold-out dishes, cut quantities that are too high
      syncAvailability: (live) => {
        const byId = new Map(live.map((p) => [p.id, p]));
        const removed: string[] = [];
        const reduced: string[] = [];
        const next: FoodCartItem[] = [];
        for (const item of get().items) {
          const p = byId.get(item.productId);
          if (!p) { next.push(item); continue; } // not in the list (e.g. paused counter): server re-checks at checkout
          const product = { ...item.product, stock: p.stock ?? item.product.stock, isAvailable: p.isAvailable ?? item.product.isAvailable };
          const max = maxQuantityFor(product);
          if (max <= 0) { removed.push(item.product.name); continue; }
          const qty = Math.min(item.quantity, max);
          if (qty < item.quantity) reduced.push(`${item.product.name} (only ${max} left)`);
          next.push({ ...item, product, quantity: qty, totalPrice: item.unitPrice * qty });
        }
        if (removed.length || reduced.length || next.length !== get().items.length) {
          set(next.length === 0
            ? { items: [], vendorId: null, vendorName: null, counterLocation: null }
            : { items: next });
        } else {
          set({ items: next });
        }
        return { removed, reduced };
      },

      getItemQuantity: (productId) => {
        const item = get().items.find((i) => i.productId === productId);
        return item ? item.quantity : 0;
      },

      getTotalCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.totalPrice, 0);
      },

      getGrandTotal: () => {
        return get().getSubtotal();
      },

      getVendorGroups: () => {
        const { items } = get();
        const groupsMap = new Map<string, FoodVendorGroup>();

        for (const item of items) {
          const vId = item.product.vendorId || 'vendor_canteen_stall';
          const vName = item.product.vendorName || 'Campus Canteen Stall';
          const vLocation = item.product.counterLocation || 'Counter 1 (Main Food Court)';

          if (!groupsMap.has(vId)) {
            groupsMap.set(vId, {
              vendorId: vId,
              vendorName: vName,
              counterLocation: vLocation,
              items: [],
              subtotal: 0,
            });
          }

          const group = groupsMap.get(vId)!;
          group.items.push(item);
          group.subtotal += item.totalPrice;
        }

        return Array.from(groupsMap.values());
      },
    }),
    {
      name: 'blintzy_food_cart_v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        vendorId: state.vendorId,
        vendorName: state.vendorName,
        counterLocation: state.counterLocation,
        activeOrder: state.activeOrder,
        orderHistory: state.orderHistory,
      }),
    }
  )
);


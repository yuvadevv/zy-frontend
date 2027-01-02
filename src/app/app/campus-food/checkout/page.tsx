'use client';

import { foodHome } from '@/features/food/utils/foodOrigin';
import { FoodCouponBox, AppliedCoupon } from '@/features/food/components/FoodCouponBox';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ChevronLeft, 
  Store, 
  Clock, 
  CreditCard, 
  ShieldCheck, 
  AlertCircle,
  ArrowRight,
  User,
  MapPin,
  Sparkles,
  Loader2,
  Lock,
  Building2,
  GraduationCap,
  Calendar,
  Layers,
  Hash,
  ExternalLink,
  PauseCircle,
  Coins,
  Minus,
  Plus,
  Trash2
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchBootstrapConfig } from '@/features/bootstrap/services/bootstrapService';
import { useFoodCart, maxQuantityFor } from '@/features/food/store/useFoodCart';
import { DrinkSuggest } from '@/features/kreya/components/DrinkSuggest';
import { getProductFallbackImage } from '@/features/food/config/sampleMenu';
import { usePickupChoice } from '@/features/food/store/usePickupChoice';
import { PickupTimePicker } from '@/features/food/components/PickupTimePicker';
import { KreyaDayPicker } from '@/features/food/components/KreyaDayPicker';
import { useFoodLiveSync } from '@/features/food/hooks/useFoodLiveSync';
import { useStudent } from '@/features/student/providers/StudentProvider';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { cleanStudentName } from '@/features/food/components/FoodStudentHeader';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { FoodPaymentMethod } from '@/features/food/types';
import { APP_ROUTES } from '@/constants/routes';
import { workerClient } from '@/lib/api/workerClient';

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function FoodCheckoutPage() {
  const router = useRouter();
  const { 
    items, 
    getSubtotal, 
    getGrandTotal,
    getVendorGroups,
    setActiveOrder,
    placeOrder,
    clearCart,
    updateQuantity,
    addItem
  } = useFoodCart();

  const { notice: stockNotice, dismiss: dismissStockNotice } = useFoodLiveSync(15000);
  const student = useStudent();
  const profile = student?.profile;
  const academicRecord = student?.academicRecord;
  const isProfileCompleted = Boolean(student?.isProfileCompleted);

  // Always call the LATEST handler after the profile popup finishes (an old closure still thinks the profile is incomplete and reopens the popup)
  const latestConfirmOrder = React.useRef<() => void>(() => {});
  const handleOpenAcademicModal = (onSuccess?: () => void) => {
    if (student && typeof student.openAcademicModal === 'function') {
      student.openAcademicModal(onSuccess);
    } else {
      router.push('/app/profile/edit');
    }
  };
  const { user } = useAuthSession();

  const [paymentMethod, setPaymentMethod] = useState<FoodPaymentMethod>('ONLINE_UPI');
  const [serverUnit, setServerUnit] = useState<Record<string, number>>({}); // price per dish the server charges for the chosen payment
  const { choice: pickupChoice, setChoice: setPickupChoice } = usePickupChoice();
  // Fest (KREYA) orders: no pickup clock time, just the fest day; a short page: cart -> pay -> token
  const [isKreya, setIsKreya] = useState(false);
  useEffect(() => { setIsKreya(sessionStorage.getItem('bl_food_origin') === 'kreya'); }, []);
  useEffect(() => { if (isKreya && pickupChoice && pickupChoice.type !== 'day') setPickupChoice(null); }, [isKreya]); // eslint-disable-line react-hooks/exhaustive-deps
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // The server said ordering is paused for these counters (the app-wide flags cannot always tell food from fest stalls)
  const [serverPaused, setServerPaused] = useState(false);

  const { data: bootstrapData } = useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrapConfig,
    staleTime: 1000 * 15,
  });

  const flagsEnabled = bootstrapData?.data 
    ? (bootstrapData.data.orders_enabled !== false && (bootstrapData.data.food_orders_enabled !== false || bootstrapData.data.kreya_orders_enabled !== false)) 
    : true;
  const isOrdersEnabled = flagsEnabled && !serverPaused;
  const ordersPausedMessage = bootstrapData?.data?.orders_paused_message || 'We are temporarily not accepting new orders right now. Please check back soon!';

  // BLINTZY Coins: optional discount using coins earned from referrals
  const [useCoins, setUseCoins] = useState(false);
  const [coupon, setCoupon] = useState<AppliedCoupon>(null);
  const { data: coinData } = useQuery({
    queryKey: ['coins'],
    queryFn: () => workerClient.getCoins(),
    staleTime: 1000 * 20,
  });

  // Live verified backend preview state
  const [verifiedTotal, setVerifiedTotal] = useState<number | null>(null);
  const [platformFee, setPlatformFee] = useState(0);
  const [isCalculatingPreview, setIsCalculatingPreview] = useState(false);

  // Idempotency: generate unique key per checkout session
  const idempotencyKeyRef = useRef<string>(`foid_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
  const isRequestInFlight = useRef(false);
  // Set the moment an order is placed: the cart is emptied on purpose, so do NOT bounce back to the food home
  const orderPlaced = useRef(false);

  // If cart is empty, redirect back to campus food
  useEffect(() => {
    if (items.length === 0 && !isRequestInFlight.current && !orderPlaced.current) {
      router.replace(foodHome());
    }
  }, [items, router]);

  // Part 5: Student Details strictly read-only from authenticated student profile / DB
  const rawName = profile?.full_name || (user as any)?.user_metadata?.full_name || (user as any)?.user_metadata?.name || '';
  const studentName = cleanStudentName(rawName, user?.email) || '';
  const phoneNumber = profile?.phone_number || (user as any)?.phone || (user as any)?.user_metadata?.phone || (user as any)?.user_metadata?.phone_number || '';
  const rollNumber = academicRecord?.roll_number || '';
  const branchName = academicRecord?.branches?.name || academicRecord?.branch_id || '';
  const academicYear = academicRecord?.academic_years?.name || (academicRecord?.academic_years as any)?.label || academicRecord?.academic_year_id || '';
  const sectionName = academicRecord?.sections?.name || (academicRecord?.section_id ? `Section ${academicRecord.section_id}` : '');
  const blockName = academicRecord?.blocks?.name || academicRecord?.block_id || '';

  const isFaculty = (academicRecord as any)?.user_type === 'faculty' || (profile as any)?.user_type === 'faculty';
  const hasMissingProfileFields = !isProfileCompleted;

  const vendorGroups = getVendorGroups();

  // 1. Authoritative Backend Pricing Preview Check
  useEffect(() => {
    let isMounted = true;

    async function checkBackendPricing() {
      if (items.length === 0) return;
      try {
        setIsCalculatingPreview(true);
        const payload = items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          cookingNotes: i.notes,
        }));

        const res = await workerClient.previewFoodOrder(payload, undefined, paymentMethod);
        const previewData = res.data || res;
        if (isMounted && previewData.grandTotal !== undefined) {
          setVerifiedTotal(previewData.grandTotal);
          setPlatformFee(Number(previewData.platformFee) || 0);
          const u: Record<string, number> = {};
          for (const g of previewData.vendorGroups || []) for (const it of g.items || []) u[it.productId] = Number(it.unitPrice);
          setServerUnit(u);
        }
      } catch (err: any) {
        console.warn('Backend preview check fallback to local computation:', err);
      } finally {
        if (isMounted) setIsCalculatingPreview(false);
      }
    }

    checkBackendPricing();

    return () => {
      isMounted = false;
    };
  }, [items, paymentMethod]);

  const clientSubtotal = getSubtotal();
  const baseBill = verifiedTotal ?? getGrandTotal();
  const couponDiscount = coupon ? Math.min(coupon.discount, Math.max(0, baseBill - 1)) : 0;
  const baseTotal = Math.round((baseBill - couponDiscount) * 100) / 100;

  // Same rule the server enforces: at most coin_max_percent of the bill, never the whole bill (Rs 1 stays payable)
  const coinBalance: number = Number((coinData as any)?.data?.balance ?? (coinData as any)?.balance ?? 0);
  const coinRules: any = (coinData as any)?.data?.settings ?? (coinData as any)?.settings ?? null;
  const coinValue = Number(coinRules?.coin_value_rupees) || 1;
  const coinsAllowed = (() => {
    if (isKreya || !coinRules?.coins_enabled || coinBalance <= 0 || baseTotal <= 1) return 0; // coins are not used at KREYA
    const maxDiscount = Math.min(baseTotal - 1, Math.floor((baseTotal * (coinRules.coin_max_percent || 0)) / 100));
    return Math.max(0, Math.min(coinBalance, Math.floor(maxDiscount / coinValue + 1e-9)));
  })();
  const coinsApplied = useCoins ? coinsAllowed : 0;
  const coinDiscount = Math.round(coinsApplied * coinValue * 100) / 100;
  const displayTotal = Math.round((baseTotal - coinDiscount + platformFee) * 100) / 100;

  // 2. Secure Order Confirmation & Payment Gateway Flow
  const handleConfirmOrder = async () => {
    if (items.length === 0 || isSubmitting || isRequestInFlight.current) return;

        if (!isProfileCompleted) {
      handleOpenAcademicModal(() => {
        latestConfirmOrder.current();
      });
      return;
    }

if (!isOrdersEnabled) {
      setErrorMessage(ordersPausedMessage);
      return;
    }

    isRequestInFlight.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const itemsPayload = items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        cookingNotes: i.notes || undefined,
      }));

      // Step 1: Create Order on Backend (Authoritative Server Pricing + Idempotency)
      const createRes = await workerClient.createFoodOrder({
        items: itemsPayload,
        paymentMethod,
        // day/time and payment method are part of the key: changing them must make a NEW order, not return the earlier one
        idempotencyKey: idempotencyKeyRef.current + `_${paymentMethod}_${pickupChoice ? (pickupChoice.type === 'day' ? pickupChoice.date : JSON.stringify(pickupChoice)) : 'x'}` + (coinsApplied > 0 ? '_c' : '') + (coupon ? `_${coupon.code}` : ''),
        useCoins: coinsApplied > 0,
        couponCode: coupon?.code,
        studentName,
        studentPhone: phoneNumber,
        pickupSlot: pickupChoice || undefined,
      });

      const resData = createRes.data || createRes;
      const orderData = resData.order || resData.orders?.[0];
      const checkoutData = resData.checkout;

      if (!orderData && !checkoutData) {
        throw new Error(createRes.error?.message || 'Failed to initialize food order.');
      }

      // Target redirect route
      const destinationId = checkoutData?.id || orderData?.id || orderData?.order_number || orderData?.orderNumber;

      // Case A: Pay at Counter (CASH_AT_COUNTER)
      if (paymentMethod === 'CASH_AT_COUNTER' || !resData.requiresPayment) {
        orderPlaced.current = true; clearCart();
        const orderPayload = {
          ...(orderData || {}),
          checkout_id: checkoutData?.id,
          checkoutId: checkoutData?.id,
          checkout: checkoutData,
          childOrders: resData.orders || [orderData],
        };
        if (orderData) {
          setActiveOrder(orderPayload);
        }
        try {
          if (typeof window !== 'undefined') {
            const serialized = JSON.stringify({
              order: orderPayload,
              checkout: checkoutData,
              childOrders: resData.orders || [orderData],
            });
            sessionStorage.setItem('bl_last_food_order', serialized);
            localStorage.setItem('bl_last_food_order', serialized);
          }
        } catch { }
        router.replace(APP_ROUTES.FOOD.ORDER_CONFIRMATION(destinationId));
        return;
      }

      // Case B: Pay Online (ONLINE_UPI)
      const paymentInfo = resData.payment;

      if (!paymentInfo) {
        throw new Error('Payment gateway order information missing from server response.');
      }

      // Subcase B1: Development Mock Mode
      if (paymentInfo.keyId === 'mock_key') {
        await new Promise((resolve) => setTimeout(resolve, 600));

        await workerClient.verifyFoodPayment({
          checkoutId: checkoutData?.id,
          orderId: orderData?.id,
          providerOrderId: paymentInfo.providerOrderId,
          providerPaymentId: `mock_pay_${Date.now()}`,
        });
        orderPlaced.current = true; clearCart();

        const verifiedOrder = {
          ...orderData,
          checkout_id: checkoutData?.id,
          checkoutId: checkoutData?.id,
          checkout: checkoutData,
          childOrders: resData.orders || [orderData],
          payment_status: 'paid',
          paymentStatus: 'PAID',
        };

        if (verifiedOrder) setActiveOrder(verifiedOrder);
        try {
          if (typeof window !== 'undefined') {
            const serialized = JSON.stringify({
              order: verifiedOrder,
              checkout: checkoutData,
              childOrders: resData.orders || [orderData],
            });
            sessionStorage.setItem('bl_last_food_order', serialized);
            localStorage.setItem('bl_last_food_order', serialized);
          }
        } catch { }
        router.replace(APP_ROUTES.FOOD.ORDER_CONFIRMATION(destinationId));
        return;
      }

      // Subcase B2: Production / Test Razorpay Gateway
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        throw new Error('Could not connect to payment gateway. Please check your internet connection.');
      }

      // If the UPI app is left and the phone never reports back, the server still knows (it asks Razorpay). Ask it when the
      // student comes back to this page, and again when the payment window closes, and go to the confirmation if it is paid.
      let recovered = false;
      const recoverIfPaid = async () => {
        if (recovered) return true;
        try {
          const r: any = await workerClient.getFoodOrder(String(orderData?.id || checkoutData?.id));
          const d = r?.data || r;
          const list = [d?.order, ...(d?.childOrders || [])].filter(Boolean);
          if (list.length && list.every((o: any) => String(o.payment_status || o.paymentStatus).toLowerCase() === 'paid')) {
            recovered = true;
            document.removeEventListener('visibilitychange', onVisible);
            orderPlaced.current = true; clearCart();
            router.replace(APP_ROUTES.FOOD.ORDER_CONFIRMATION(destinationId));
            return true;
          }
        } catch { /* keep waiting */ }
        return false;
      };
      const onVisible = () => { if (document.visibilityState === 'visible') void recoverIfPaid(); };
      document.addEventListener('visibilitychange', onVisible);

      const options = {
        key: paymentInfo.keyId,
        amount: Math.round(paymentInfo.amount * 100), // paise
        currency: paymentInfo.currency || 'INR',
        name: 'BLINTZY Campus Food',
        description: `Campus Dining Pickup Order - ${checkoutData?.checkoutNumber || 'Unified Checkout'}`,
        order_id: paymentInfo.providerOrderId,
        handler: async function (response: any) {
          try {
            // Strictly verify signature on server before confirming order
            await workerClient.verifyFoodPayment({
              checkoutId: checkoutData?.id,
              orderId: orderData?.id,
              providerOrderId: paymentInfo.providerOrderId,
              providerPaymentId: response.razorpay_payment_id,
              providerSignature: response.razorpay_signature,
            });
            orderPlaced.current = true; clearCart();

            const verifiedOrder = {
              ...orderData,
              checkout_id: checkoutData?.id,
              checkoutId: checkoutData?.id,
              checkout: checkoutData,
              childOrders: resData.orders || [orderData],
              payment_status: 'paid',
              paymentStatus: 'PAID',
            };

            if (verifiedOrder) setActiveOrder(verifiedOrder);
            try {
              if (typeof window !== 'undefined') {
                const serialized = JSON.stringify({
                  order: verifiedOrder,
                  checkout: checkoutData,
                  childOrders: resData.orders || [orderData],
                });
                sessionStorage.setItem('bl_last_food_order', serialized);
                localStorage.setItem('bl_last_food_order', serialized);
              }
            } catch { }
            router.replace(APP_ROUTES.FOOD.ORDER_CONFIRMATION(destinationId));
          } catch (verifyErr: any) {
            console.error('Server signature verification failed:', verifyErr);
            setErrorMessage('Payment was received, but server signature verification failed. Please show your UPI confirmation at the counter.');
            setIsSubmitting(false);
            isRequestInFlight.current = false;
          }
        },
        prefill: {
          name: studentName,
          contact: phoneNumber,
          email: user?.email || '',
        },
        theme: {
          color: '#FF6B00',
        },
        modal: {
          ondismiss: function () {
            void recoverIfPaid().then((paid) => {
              if (paid) return;
              document.removeEventListener('visibilitychange', onVisible);
              setErrorMessage('Payment was cancelled or is still being confirmed. If money was deducted, open My Orders in a minute: it confirms by itself.');
              setIsSubmitting(false);
              isRequestInFlight.current = false;
            });
          },
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (resp: any) {
        setErrorMessage(resp.error?.description || 'Payment failed. Please try another UPI app and pay again.');
        setIsSubmitting(false);
        isRequestInFlight.current = false;
      });

      rzp.open();
    } catch (err: any) {
      if (/not accepting new orders|ORDERS_STOPPED|paused/i.test(String(err?.message || ''))) {
        setServerPaused(true);
        setErrorMessage(null);
      } else {
        console.error('Order Submission Error:', err);
      }
      if (!/not accepting new orders|ORDERS_STOPPED|paused/i.test(String(err?.message || ''))) setErrorMessage(err.message || 'Failed to place food order. Please try again.');
      setIsSubmitting(false);
      isRequestInFlight.current = false;
    }
  };
  latestConfirmOrder.current = handleConfirmOrder;

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="w-full flex flex-col pb-36 select-none relative min-h-screen bg-white">
      {stockNotice && (
        <div className="mt-2 mb-1 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[12px] font-semibold text-amber-900 flex items-start justify-between gap-2">
          <span>{stockNotice}</span>
          <button onClick={dismissStockNotice} className="shrink-0 font-black text-amber-700" aria-label="Dismiss">✕</button>
        </div>
      )}
      {/* 1. TOP HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-150 -mx-3.5 px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => router.push(isKreya ? '/app/kreya' : APP_ROUTES.FOOD.CART)}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-[#151515] active:scale-95 transition flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Back to Cart"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
          <div>
            <h1 className="text-base font-black text-[#151515] tracking-tight">
              {isKreya ? 'Your order' : 'Order Checkout'}
            </h1>
            <span className="text-[10.5px] font-bold text-gray-400">
              {isKreya ? 'Add more · pay · get your token' : 'Verified Campus Food Collection'}
            </span>
          </div>
        </div>
      </header>

      {/* Orders Paused Banner */}
      {!isOrdersEnabled && (
        <div className="mt-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5 shadow-xs">
          <PauseCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-xs uppercase tracking-wider text-amber-900">Orders Temporarily Paused</h4>
            <p className="mt-0.5 leading-relaxed text-amber-800 font-medium">{ordersPausedMessage}</p>
          </div>
        </div>
      )}

      {/* Error or Cancellation Banner */}
      {errorMessage && (
        <div className="mt-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 leading-relaxed font-medium">
            {errorMessage}
          </div>
        </div>
      )}

      {/* 2. BODY CONTENT */}
      <div className="flex flex-col gap-4 pt-3">
        {isKreya && (
          <>
            <section className="rounded-2xl border border-zinc-100 bg-white px-3">
              {items.map((ci) => {
                const fb = getProductFallbackImage(ci.product.id, ci.product.categoryId, ci.product.name);
                const src = ci.product.image && typeof ci.product.image === 'string' && ci.product.image.trim() ? ci.product.image.trim() : fb;
                return (
                  <div key={ci.id} className="flex items-center gap-3 border-b border-zinc-100 py-3 last:border-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-12 w-12 rounded-xl object-cover" onError={(e) => { (e.target as HTMLImageElement).src = fb; }} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-[#151515]">{ci.product.name}</p><p className="truncate text-[11px] text-zinc-500">{ci.product.vendorName}</p></div>
                    <div className="flex items-center gap-2 rounded-lg bg-[#FF6B00] px-1.5 py-1 text-white">
                      <button aria-label="Decrease" onClick={() => updateQuantity(ci.id, ci.quantity - 1)} className="p-1">{ci.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}</button>
                      <span className="w-4 text-center text-xs font-black">{ci.quantity}</span>
                      <button aria-label="Increase" disabled={ci.quantity >= maxQuantityFor(ci.product)} onClick={() => updateQuantity(ci.id, ci.quantity + 1)} className="p-1 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                    <p className="w-14 text-right text-sm font-extrabold text-[#151515]">₹{serverUnit[ci.productId] !== undefined ? serverUnit[ci.productId] * ci.quantity : ci.totalPrice}</p>
                  </div>
                );
              })}
            </section>
            <DrinkSuggest cartIds={items.map((i) => i.productId)} onAdd={(p) => addItem(p, 1)} />
          </>
        )}

        {/* Multi-Counter Context Cards (Part 3) */}
        <section className={`${isKreya ? 'hidden ' : ''}flex flex-col gap-2.5`}>
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              Counters for this Order ({vendorGroups.length})
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Direct Pickup
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {vendorGroups.map((group) => (
              <div 
                key={group.vendorId}
                className="p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200/90 shadow-2xs flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shadow-2xs shrink-0">
                    <Store className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-xs font-black text-[#151515] truncate">
                      {group.vendorName}
                    </span>
                    <span className="text-[10.5px] font-bold text-orange-950 truncate">
                      {group.counterLocation}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="text-xs font-black text-[#151515]">
                    ₹{group.subtotal}
                  </span>
                  <span className="text-[10px] font-semibold text-gray-500">
                    {group.items.length} {group.items.length === 1 ? 'dish' : 'dishes'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className={`${isKreya ? 'hidden ' : ''}p-2.5 rounded-xl bg-gray-50 border border-gray-200/70 text-[10.5px] text-gray-600 flex items-center gap-1.5 font-medium`}>
            <Clock className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
            <span>Separate tokens will be generated for each counter for fast, zero-confusion collection.</span>
          </div>
        </section>

        {/* Part 5: Authenticated Student Information (6 Verified Read-Only Fields) */}
        {false && isKreya && isProfileCompleted && (
          <section className="flex items-center justify-between gap-2 rounded-2xl border border-gray-200 bg-white px-3.5 py-2.5">
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-black text-[#151515]">{studentName || 'Campus Student'}</p>
              <p className="truncate text-[11px] font-semibold text-gray-500">{phoneNumber || 'No mobile added'}{rollNumber ? ` · ${rollNumber}` : ''}</p>
            </div>
            <button type="button" onClick={() => handleOpenAcademicModal()} className="shrink-0 text-xs font-bold text-[#FF6B00]">Edit</button>
          </section>
        )}

        <section className={`${isKreya && isProfileCompleted ? 'hidden ' : ''}p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs flex flex-col gap-3`}>
          <div className="flex items-center justify-between pb-2 border-b border-gray-150">
            <div className="flex items-center gap-1.5 font-black text-xs text-[#151515]">
              <User className="w-4 h-4 text-[#FF6B00]" />
              <span>{isFaculty ? 'Faculty Identity (Read-Only)' : 'Student Identity (Read-Only)'}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <Lock className="w-2.5 h-2.5" />
              <span>Database Verified</span>
            </span>
          </div>

          {/* Missing fields guidance notice */}
          {!isProfileCompleted ? (
            <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200 text-orange-950 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span className="font-bold">Academic details required before ordering</span>
              </div>
              <button 
                type="button"
                onClick={() => handleOpenAcademicModal()}
                className="font-bold text-white bg-[#FF6B00] hover:bg-orange-600 px-3 py-1.5 rounded-xl shadow-xs shrink-0 text-xs transition-colors"
              >
                Complete Profile
              </button>
            </div>
          ) : (
            <div className="flex justify-end -mt-1 -mb-1">
              <button 
                type="button"
                onClick={() => handleOpenAcademicModal()}
                className="font-bold text-[#FF6B00] hover:underline text-xs flex items-center gap-1"
              >
                <span>Edit Details</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* 6 Grid Fields */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {/* 1. Full Student Name */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Full Name
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {studentName || 'Campus Student'}
              </span>
            </div>

            {/* 2. Registered Mobile Number */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Registered Mobile
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {phoneNumber || 'Not configured'}
              </span>
            </div>

            {/* 3. Roll Number */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                <Hash className="w-2.5 h-2.5" />
                <span>{isFaculty ? 'Employee ID' : 'Roll Number'}</span>
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {rollNumber || 'Not specified'}
              </span>
            </div>

            {/* 4. Branch */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                <Building2 className="w-2.5 h-2.5" />
                <span>{isFaculty ? 'Department' : 'Branch'}</span>
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {branchName || 'Not specified'}
              </span>
            </div>

            {/* 5. Academic Year / Class */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5" />
                <span>{isFaculty ? 'Block' : 'Academic Year'}</span>
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {isFaculty ? (blockName || 'Not specified') : (academicYear || 'Current Year')}
              </span>
            </div>

            {/* 6. Section */}
            <div className="flex flex-col p-2.5 rounded-xl bg-gray-50 border border-gray-200/70">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-2.5 h-2.5" />
                <span>{isFaculty ? 'Account' : 'Section'}</span>
              </span>
              <span className="font-extrabold text-[#151515] mt-0.5 truncate">
                {isFaculty ? 'Faculty' : (sectionName || 'General')}
              </span>
            </div>
          </div>
        </section>

        {isFaculty && (
          <div className="rounded-2xl border border-violet-200 bg-violet-50 p-3 text-[12px] font-semibold leading-relaxed text-violet-900">
            <b>Faculty order.</b> After you pay you get a 6-digit code. Tell it to your attender so they can collect it, or pick it up yourself at the shop.
          </div>
        )}

        {/* Pickup time */}
        {isKreya
          ? <KreyaDayPicker value={pickupChoice} onChange={setPickupChoice} />
          : <PickupTimePicker vendorIds={vendorGroups.map((g) => g.vendorId)} value={pickupChoice} onChange={setPickupChoice} />}

        {isKreya && (
          <div className="grid grid-cols-2 gap-2">
            {([['ONLINE_UPI', 'Pay online', 'UPI / card'], ['CASH_AT_COUNTER', 'Pay cash', 'at the stall']] as const).map(([id, t, sub]) => (
              <button key={id} type="button" onClick={() => setPaymentMethod(id)} className={`rounded-2xl border px-3 py-3 text-left ${paymentMethod === id ? 'border-[#FF6B00] bg-orange-50 ring-1 ring-[#FF6B00]' : 'border-zinc-200 bg-white'}`}>
                <span className="block text-sm font-black text-[#151515]">{t}</span><span className="block text-[11px] font-semibold text-zinc-500">{sub}</span>
              </button>
            ))}
          </div>
        )}
        {isKreya && <p className="-mt-2 text-center text-[11px] text-zinc-500">{paymentMethod === 'CASH_AT_COUNTER' ? 'Cash at the stall uses the event-day price. You pay cash at the stall. Your token and code appear here once the stall accepts your order (within 90 minutes).' : 'Pay online (UPI / card). Then show your 6-digit code at the stall.'}</p>}

        {/* 3. Payment Method Selection (Part 4) */}
        <section className={`${isKreya ? 'hidden ' : ''}flex flex-col gap-2.5`}>
          <span className="text-[11px] font-black uppercase tracking-wider text-gray-500 px-0.5">
            Select Payment Method
          </span>

          <div className="grid grid-cols-1 gap-2.5">
            {/* Option A: Online UPI (Recommended) */}
            <button
              type="button"
              onClick={() => setPaymentMethod('ONLINE_UPI')}
              className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                paymentMethod === 'ONLINE_UPI'
                  ? 'bg-orange-50/90 border-[#FF6B00] shadow-2xs ring-1 ring-[#FF6B00]'
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                paymentMethod === 'ONLINE_UPI'
                  ? 'bg-[#FF6B00] text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                <CreditCard className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#151515]">
                    Pay Online (Instant UPI)
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#FF6B00] text-white">
                    Instant
                  </span>
                </div>
                <p className="text-[10.5px] text-gray-500 font-medium mt-0.5 leading-snug">
                  GPay, PhonePe, Paytm or UPI Apps. Single combined payment for all counters.
                </p>
              </div>
            </button>

          </div>
          <p className="text-[10.5px] font-semibold text-gray-500 text-center">
            Orders paid online cannot be cancelled or refunded once the payment is done.
          </p>
        </section>

        {/* Coupon */}
        <FoodCouponBox
          items={items.map((i) => ({ productId: i.productId, quantity: i.quantity }))}
          vendorIds={Array.from(new Set(items.map((i: any) => i.product?.vendorId).filter(Boolean))) as string[]}
          applied={coupon}
          onChange={setCoupon}
        />

        {/* Coins */}
        {!isKreya && coinRules?.coins_enabled && coinBalance <= 0 && (
          <Link href="/app/refer" className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 active:scale-[0.99] transition">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Coins className="w-[18px] h-[18px]" />
            </div>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-xs font-black text-[#151515]">You have 0 coins</p>
              <p className="text-[10.5px] font-semibold text-amber-900/80 mt-0.5">Invite friends to earn coins and save on orders</p>
            </div>
            <span className="text-[11px] font-black text-[#FF6B00] shrink-0">Earn coins</span>
          </Link>
        )}
        {!isKreya && coinRules?.coins_enabled && coinBalance > 0 && (
          <section className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Coins className="w-[18px] h-[18px]" />
            </div>
            <div className="flex-1 min-w-0 leading-tight">
              <p className="text-xs font-black text-[#151515]">
                {coinsAllowed > 0 ? `Use ${coinsAllowed} coins · save ₹${Math.round(coinsAllowed * coinValue * 100) / 100}` : 'Coins can’t be used on this order'}
              </p>
              <p className="text-[10.5px] font-semibold text-amber-900/80 mt-0.5">
                You have {coinBalance} coins · up to {coinRules.coin_max_percent}% of an order
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={useCoins}
              disabled={coinsAllowed <= 0}
              onClick={() => setUseCoins((v) => !v)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 disabled:opacity-40 ${useCoins ? 'bg-[#FF6B00]' : 'bg-gray-300'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${useCoins ? 'translate-x-5' : ''}`} />
            </button>
          </section>
        )}

        {/* 4. Order Summary Card */}
        <section className="p-4 rounded-2xl bg-white border border-gray-200 shadow-2xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
            <span>Items total</span>
            <span>₹{Math.round(baseTotal * 100) / 100}</span>
          </div>
          {platformFee > 0 && items.length > 0 && (
            <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
              <span>BLINTZY platform fee</span>
              <span>₹{platformFee}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-xs pb-2 border-b border-gray-150">
            <span className="font-black text-[#151515]">Total Payable{couponDiscount > 0 && <span className="ml-1.5 text-[11px] font-bold text-[#FF6B00]">(coupon −₹{couponDiscount})</span>}</span>
            <div className="flex items-center gap-1.5">
              {isCalculatingPreview && (
                <Loader2 className="w-3 h-3 text-[#FF6B00] animate-spin" />
              )}
              <span className="text-base font-black text-[#151515]">
                ₹{displayTotal}
              </span>
            </div>
          </div>

          {coinDiscount > 0 && (
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700">
              <span>Coins applied ({coinsApplied})</span>
              <span>− ₹{coinDiscount}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-[11px] text-gray-500 font-medium">
            <span>Items Count: {items.length}</span>
            <span />
          </div>
        </section>
      </div>

      {/* 5. STICKY BOTTOM ACTION BAR */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] p-3.5 flex-wrap bg-white/95 backdrop-blur-xl border-t border-gray-200/90 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] z-40 flex items-center justify-between gap-3">
        {!isOrdersEnabled && (
          <p className="w-full -mt-0.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">Orders are paused right now. You can still browse the menu.</p>
        )}
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">
            {paymentMethod === 'CASH_AT_COUNTER' ? 'Pay cash at stall' : 'Pay Online'}
          </span>
          <span className="text-xl sm:text-2xl font-black text-[#151515] tracking-tight mt-0.5">
            ₹{displayTotal}
          </span>
        </div>

        <button
          onClick={handleConfirmOrder}
          disabled={isSubmitting || items.length === 0 || !isOrdersEnabled || !pickupChoice}
          className={`flex-1 max-w-[240px] py-3.5 px-5 rounded-2xl transition-all text-white text-xs sm:text-sm font-black shadow-md flex items-center justify-center gap-2 ${
            !isOrdersEnabled 
              ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed shadow-none' 
              : 'bg-[#FF6B00] hover:bg-orange-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-orange-500/25 cursor-pointer'
          }`}
        >
          {!isOrdersEnabled ? (
            <>
              <PauseCircle className="w-4 h-4" />
              <span>Orders Paused</span>
            </>
          ) : !isProfileCompleted ? (
            <>
              <span>Complete Profile to Order</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          ) : isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin stroke-[2.5]" />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <span>{paymentMethod === 'ONLINE_UPI' ? 'Pay & Place Order' : 'Place order'}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}

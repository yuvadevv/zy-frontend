'use client';

import { foodHome } from '@/features/food/utils/foodOrigin';
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  ChevronLeft, 
  Store, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  ChefHat, 
  Utensils, 
  Receipt, 
  ArrowRight,
  HelpCircle,
  X,
  Send,
  Loader2,
  Building2,
  QrCode,
  Layers
} from 'lucide-react';
import { FoodOrderFollowUp } from '@/features/food/components/FoodOrderFollowUp';
import { TokenDownloadButton } from '@/features/kreya/components/TokenDownload';
import { isInstantStall } from '@/features/kreya/instant';
import { normalizeFoodStage, FOOD_STAGE_META, foodStageStep, isTerminalFoodStage } from '@/features/food/utils/foodOrderStatus';
import { workerClient } from '@/lib/api/workerClient';
import { useFoodCart } from '@/features/food/store/useFoodCart';
import { DietaryBadge } from '@/features/food/components/DietaryBadge';
import { APP_ROUTES } from '@/constants/routes';
import { useIsFaculty } from '@/features/faculty/useIsFaculty';
import { FacultyPickupActions } from '@/features/faculty/FacultyPickupActions';

const loadRazorpayScript = (): Promise<boolean> => new Promise((resolve) => {
  if (typeof window !== 'undefined' && (window as any).Razorpay) { resolve(true); return; }
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = () => resolve(true);
  script.onerror = () => resolve(false);
  document.body.appendChild(script);
});

function resolveFallbackOrder(targetId: string, memOrder: any) {
  // 1. Check memory active order
  if (memOrder) {
    const isMatch =
      !targetId ||
      memOrder.id === targetId ||
      memOrder.orderId === targetId ||
      memOrder.orderNumber === targetId ||
      memOrder.order_number === targetId ||
      memOrder.checkout_id === targetId ||
      memOrder.checkoutId === targetId ||
      memOrder.checkout?.id === targetId ||
      memOrder.checkout?.checkout_number === targetId ||
      (memOrder.childOrders && memOrder.childOrders.some((c: any) => c.id === targetId || c.order_number === targetId));

    if (isMatch) {
      return {
        order: memOrder,
        checkout: memOrder.checkout || null,
        childOrders: memOrder.childOrders && memOrder.childOrders.length > 0 ? memOrder.childOrders : [memOrder],
      };
    }
  }

  // 2. Check storage (sessionStorage first, then localStorage)
  if (typeof window !== 'undefined') {
    const sources = [
      sessionStorage.getItem('bl_last_food_order'),
      localStorage.getItem('bl_last_food_order'),
    ];

    for (const raw of sources) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const rootOrder = parsed.order || parsed;
        const checkout = parsed.checkout || rootOrder?.checkout || null;
        const childOrders = parsed.childOrders || (rootOrder?.childOrders && rootOrder.childOrders.length > 0 ? rootOrder.childOrders : [rootOrder]);

        const isMatch =
          !targetId ||
          rootOrder?.id === targetId ||
          rootOrder?.orderId === targetId ||
          rootOrder?.orderNumber === targetId ||
          rootOrder?.order_number === targetId ||
          rootOrder?.checkout_id === targetId ||
          rootOrder?.checkoutId === targetId ||
          checkout?.id === targetId ||
          checkout?.checkout_number === targetId ||
          (childOrders && childOrders.some((c: any) => c.id === targetId || c.order_number === targetId));

        if (isMatch && rootOrder) {
          return {
            order: rootOrder,
            checkout,
            childOrders: childOrders && childOrders.length > 0 ? childOrders : [rootOrder],
          };
        }
      } catch { }
    }
  }

  return null;
}

export default function FoodOrderConfirmationPage() {
  const isFaculty = useIsFaculty();
  const params = useParams();
  const router = useRouter();
  const orderId = (params?.id as string) || '';

  const { activeOrder } = useFoodCart();

  const [orderData, setOrderData] = useState<any>(() => {
    const cached = resolveFallbackOrder(orderId, activeOrder);
    // A cached copy saved before payment completed would flash "Awaiting Payment" - show the loader and use the live copy instead
    const list: any[] = cached?.childOrders?.length ? cached.childOrders : cached?.order ? [cached.order] : [];
    const stale = list.some((c) => String(c?.order_status || c?.orderStatus || '').toLowerCase() === 'payment_pending');
    return stale ? null : cached;
  });
  const [loading, setLoading] = useState(() => !orderData);
  const [error, setError] = useState<string | null>(null);

  // Help & Support Modal State (Part 12)
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [issueType, setIssueType] = useState('missing_item');
  const [issueDescription, setIssueDescription] = useState('');
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);
  const [issueSuccessMessage, setIssueSuccessMessage] = useState<string | null>(null);
  const [issueErrorMessage, setIssueErrorMessage] = useState<string | null>(null);

  // 1. Fetch live order details from backend
  const fetchOrder = React.useCallback(async (attempt = 1) => {
    if (!orderId) return;
    try {
      if (!orderData) setLoading(true);
      setError(null);

      const res = await workerClient.getFoodOrder(orderId);
      const resData = res.data || res;

      if (resData.order || resData.checkout || resData.childOrders) {
        setOrderData(resData);
      } else {
        setOrderData({ order: resData });
      }
    } catch (err: any) {
      console.warn(`Backend fetch failed (attempt ${attempt}/3):`, err);

      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        return fetchOrder(attempt + 1);
      }

      // Check fallback order if we don't have orderData yet
      const fallback = resolveFallbackOrder(orderId, activeOrder);
      if (fallback) {
        setOrderData(fallback);
      } else if (!orderData) {
        setError(err?.message || 'Order details could not be loaded. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, activeOrder, orderData]);

  useEffect(() => {
    fetchOrder(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  // Live status: re-check every 8s while the tab is visible, until every counter's order is finished.
  const orderDataRef = React.useRef(orderData);
  orderDataRef.current = orderData;
  useEffect(() => {
    if (!orderId) return;
    const allFinished = () => {
      const d = orderDataRef.current;
      const list: any[] = d?.childOrders?.length ? d.childOrders : d?.order ? [d.order] : [];
      return list.length > 0 && list.every((c) => isTerminalFoodStage(normalizeFoodStage(c.order_status || c.orderStatus)));
    };
    const silentRefresh = async () => {
      if (document.visibilityState !== 'visible' || allFinished()) return;
      try {
        const res = await workerClient.getFoodOrder(orderId);
        const resData = res.data || res;
        setOrderData(resData.order || resData.checkout || resData.childOrders ? resData : { order: resData });
      } catch {}
    };
    const timer = setInterval(silentRefresh, 8000);
    const onVisible = () => { if (document.visibilityState === 'visible') silentRefresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [orderId]);

  // Student cancels an order before the kitchen starts
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);
  // Pay an unpaid order online (opens Razorpay)
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payMessage, setPayMessage] = useState<string | null>(null);
  const handlePayOnline = async (childId: string) => {
    if (payingId) return;
    setPayingId(childId); setPayMessage(null);
    try {
      const res: any = await workerClient.payFoodOrder(childId);
      const d = res?.data || res;
      const pay = d.payment;
      fetchOrder(1); // the bill may have come down to the pre-order price: show it
      const verify = async (r: any) => {
        await workerClient.verifyFoodPayment({ checkoutId: d.checkoutId || undefined, orderId: d.orderId, providerOrderId: pay.providerOrderId, providerPaymentId: r.razorpay_payment_id, providerSignature: r.razorpay_signature });
        await fetchOrder(1);
      };
      if (pay.keyId === 'mock_key') { await verify({ razorpay_payment_id: `mock_pay_${Date.now()}` }); return; }
      if (!(await loadRazorpayScript())) throw new Error('Could not connect to the payment gateway. Please check your internet.');
      const rzp = new (window as any).Razorpay({
        key: pay.keyId, amount: Math.round(pay.amount * 100), currency: pay.currency || 'INR', name: 'BLINTZY', description: 'Food order payment', order_id: pay.providerOrderId,
        handler: async (r: any) => { try { await verify(r); } catch (e: any) { setPayMessage(e?.message || 'Payment received, but we could not confirm it. Please check again in a moment.'); } finally { setPayingId(null); } },
        theme: { color: '#FF6B00' },
        modal: { ondismiss: () => { setPayMessage('Payment was not completed. You can try again.'); setPayingId(null); } },
      });
      rzp.on('payment.failed', (r: any) => { setPayMessage(r?.error?.description || 'Payment failed. Please try again.'); setPayingId(null); });
      rzp.open();
    } catch (e: any) {
      setPayMessage(e?.message || 'Could not start the payment. Please try again.');
      setPayingId(null);
    }
  };
  const handleCancelOrder = async (childId: string, orderNumber: string) => {
    if (cancellingId) return;
    const ok = window.confirm(`Cancel order #${orderNumber}?`);
    if (!ok) return;
    setCancellingId(childId);
    setCancelMessage(null);
    try {
      await workerClient.cancelFoodOrder(childId);
      await fetchOrder(1);
      setCancelMessage('Order cancelled.');
    } catch (err: any) {
      setCancelMessage(err?.message || 'Could not cancel this order.');
      await fetchOrder(1);
    } finally {
      setCancellingId(null);
    }
  };

  // Support Issue Submission
  const handleReportIssue = async (targetOrderRef: string) => {
    if (!issueDescription.trim() || isSubmittingIssue) return;
    setIsSubmittingIssue(true);
    setIssueSuccessMessage(null);
    setIssueErrorMessage(null);

    try {
      const res = await workerClient.reportFoodOrderIssue(targetOrderRef, {
        issueType,
        description: issueDescription.trim()
      });
      const resData = res.data || res;
      setIssueSuccessMessage(resData.message || 'Your issue has been logged. Our campus team will assist you.');
      setIssueDescription('');
      setTimeout(() => {
        setIsHelpModalOpen(false);
        setIssueSuccessMessage(null);
      }, 2500);
    } catch (err: any) {
      setIssueErrorMessage(err.message || 'Failed to submit issue. Please speak directly to the counter supervisor.');
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-white flex flex-col items-center justify-center p-6 gap-3 select-none">
        <div className="w-10 h-10 border-3 border-orange-200 border-t-[#FF6B00] rounded-full animate-spin" />
        <span className="text-xs font-bold text-gray-500">
          Loading order and pickup tokens...
        </span>
      </div>
    );
  }

  if (error && !orderData) {
    return (
      <div className="w-full min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center gap-4 select-none">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-base font-black text-gray-900">Order Not Found</h2>
          <p className="text-xs text-gray-500 mt-1 max-w-xs">{error}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => fetchOrder(1)}
            className="px-4 py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-black shadow-xs hover:bg-[#e05e00] active:scale-95 transition"
          >
            Retry Loading Order
          </button>
          <button
            onClick={() => router.push(foodHome())}
            className="px-4 py-2.5 rounded-xl bg-[#151515] text-white text-xs font-black active:scale-95 transition"
          >
            Back to Food Menu
          </button>
        </div>
      </div>
    );
  }

  // Resolve child orders (Multi-Counter Support - Part 3 & 10)
  const childOrders: any[] = orderData?.childOrders && orderData.childOrders.length > 0
    ? orderData.childOrders
    : orderData?.order
      ? [orderData.order]
      : [];

  const parentCheckout = orderData?.checkout;
  const isMultiCounter = childOrders.length > 1;

  const mainReference = parentCheckout?.checkout_number || childOrders[0]?.order_number || childOrders[0]?.orderNumber || orderId;

  return (
    <div className="w-full flex flex-col pb-36 select-none relative min-h-screen bg-white">
      {/* 1. TOP HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-150 -mx-3.5 px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => router.push('/app/campus-food/orders')}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-[#151515] active:scale-95 transition flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Back to Orders"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
          <div>
            <h1 className="text-base font-black text-[#151515] tracking-tight">
              {isMultiCounter ? 'Unified Order Tracking' : 'Order Details'}
            </h1>
            <span className="text-[10.5px] font-bold text-gray-400 font-mono">
              Ref: {mainReference}
            </span>
          </div>
        </div>

        {/* Help & Support Button (Part 12) */}
        <button
          onClick={() => setIsHelpModalOpen(true)}
          className="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 active:scale-95 transition text-xs font-bold text-gray-700 flex items-center gap-1.5 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>Support</span>
        </button>
      </header>

      {/* Multi-Counter Overview Notice if multiple counters */}
      {isMultiCounter && (
        <div className="mt-3 p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200/90 flex items-center justify-between text-xs text-orange-950 shadow-2xs">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="font-extrabold">{childOrders.length} Campus Counters</span>
              <span className="text-[10.5px] text-gray-600">Show the token and pickup code at each counter.</span>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#FF6B00] border border-orange-300">
            Split Pickup
          </span>
        </div>
      )}

      {/* 2. CHILD ORDERS (Renders each counter independently) */}
      <div className="flex flex-col gap-6 pt-3">
        {childOrders.map((child, index) => {
          const cOrderNumber = child.order_number || child.orderNumber || child.id;
          const cTokenNumber = child.token_number || child.tokenNumber || 'Token Pending';
          const cVendorName = child.vendor_name || child.vendorName || 'Campus Canteen Stall';
          const cCounterLocation = child.counter_location || child.counterLocation || 'Campus Counter';
          const cPaymentMethod = child.payment_method || child.paymentMethod || parentCheckout?.payment_method || 'ONLINE_UPI';
          const cPaymentStatus = child.payment_status || child.paymentStatus || parentCheckout?.payment_status || 'pending';
          const cOrderStatus = (child.order_status || child.orderStatus || 'confirmed').toLowerCase();
          const stage = normalizeFoodStage(cOrderStatus);
          // Fest (KREYA) orders only show two states: Cooking, then Ready
          const isFest = /^collect on/i.test(String(child.pickup_slot_label || child.pickupSlotLabel || ''));
          // drinks & juices stall: nothing to cook, so it is Ready right away
          const shownStage = isFest && isInstantStall(cVendorName) && (stage === 'placed' || stage === 'preparing') ? 'ready' : stage;
          const stageMeta = isFest && shownStage === 'placed' ? FOOD_STAGE_META.preparing : FOOD_STAGE_META[shownStage];
          const stageStep = foodStageStep(shownStage);
          const isCancelled = stage === 'cancelled';
          const isAwaitingPayment = stage === 'awaiting_payment';
          const cPickupOtp = child.pickup_otp || child.pickupOtp || '000000';
          const cPickupQrSecret = child.pickup_qr_secret || child.pickupQrSecret || cOrderNumber;
          const cGrandTotal = child.grand_total ?? child.grandTotal ?? 0;
          const cItems = child.items || [];

          const isCollected = stage === 'collected';
          const isReady = stage === 'ready';
          const isPaid = cPaymentStatus === 'paid' || cPaymentStatus === 'PAID';

          return (
            <div 
              key={child.id || index} 
              className="flex flex-col gap-3.5 p-4 rounded-3xl bg-white border border-gray-200 shadow-2xs relative"
            >
              {/* Counter Index & Vendor Title */}
              <div className="flex items-center justify-between pb-2.5 border-b border-gray-150">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center font-black text-xs shadow-2xs">
                    {index + 1}
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-black text-[#151515]">
                      {cVendorName}
                    </span>
                    <span className="text-[10.5px] font-bold text-gray-500">
                      {cCounterLocation}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${stageMeta.badge} ${isReady ? 'animate-pulse' : ''}`}
                >
                  {stageMeta.label}
                </span>
              </div>

              {/* One simple 6-digit pickup code (unique, works once) */}
              <div className={`p-4 rounded-2xl text-white flex flex-col items-center justify-center gap-1 shadow-md ${isCollected ? 'bg-zinc-500' : 'bg-[#151515]'}`}>
                <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">
                  {isCollected ? 'Pickup code (used)' : isFaculty ? 'Faculty pickup code' : 'Your pickup code'}
                </span>
                <span className={`text-4xl sm:text-5xl font-black font-mono tracking-[0.18em] ${isCollected ? 'text-zinc-300 line-through' : 'text-[#FF6B00]'}`}>
                  {isCancelled || isAwaitingPayment ? '——' : cPickupOtp}
                </span>
                <span className="text-[11px] text-zinc-300 font-semibold mt-0.5 text-center">
                  {isCancelled ? 'Order cancelled' : isAwaitingPayment ? (cPaymentMethod === 'CASH_AT_COUNTER' ? `Pay ₹${cGrandTotal} cash at the stall. Your code appears once the stall accepts it.` : 'Your code appears after payment') : isCollected ? 'Already picked up. This code cannot be used again.' : isFaculty ? 'The code works only once.' : 'Tell this code at the counter. It works only once.'}
                </span>
                {isFaculty && !isCancelled && !isAwaitingPayment && !isCollected && (
                  <div className="mt-2 w-full rounded-xl bg-white/10 p-3 text-center">
                    <p className="text-[13px] font-black text-white">Tell this code to your attender</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-zinc-300">They can collect it at <b className="text-orange-300">{cVendorName}</b>, or you can pick it up yourself at the shop.</p>
                    <FacultyPickupActions code={cPickupOtp} shop={cVendorName} orderNo={cOrderNumber} />
                  </div>
                )}
                {!isCancelled && !isAwaitingPayment && !isCollected && (
                  <TokenDownloadButton className="mt-2" card={{ stall: String(cVendorName), token: String(cTokenNumber), code: String(cPickupOtp), items: cItems.map((it: any) => `${it.quantity}× ${it.product_name || it.productName || it.name || ''}`), total: Number(cGrandTotal) || 0, when: Number(child.created_at || child.createdAt) || undefined, collectOn: isFest ? String(child.pickup_slot_label || child.pickupSlotLabel || '') : undefined }} />
                )}
                <span className="text-[10.5px] text-zinc-400 font-mono mt-0.5">
                  Order ID: {cOrderNumber}
                </span>
              </div>

              {/* Order Status Timeline (Part 10: Actual Backend Status) */}
              <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/80 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-gray-700">
                  <span className="flex items-center gap-1.5">
                    <ChefHat className="w-4 h-4 text-[#FF6B00]" />
                    <span>Order Progress</span>
                  </span>
                  <span className="text-[10px] font-mono text-gray-400">
                    {stageMeta.label}
                  </span>
                </div>

                {isCancelled ? (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-800">
                    This order was cancelled.
                  </div>
                ) : (
                  <>
                    {isFest ? (<>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[0, 1].map((i) => (<div key={i} className={`h-2 rounded-full transition-colors duration-500 ${i === 0 ? (stageStep >= 0 ? 'bg-[#FF6B00]' : 'bg-gray-200') : (stageStep >= 2 ? 'bg-emerald-500' : 'bg-gray-200')}`} />))}
                      </div>
                      <div className="grid grid-cols-2 text-center text-[11px] font-black">
                        <span className={stageStep >= 0 && stageStep < 2 ? 'text-[#FF6B00]' : 'text-gray-400'}>Cooking</span>
                        <span className={stageStep >= 2 ? 'text-emerald-700' : 'text-gray-400'}>Ready</span>
                      </div>
                    </>) : (<>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className={`h-1.5 rounded-full transition-colors duration-500 ${i <= stageStep ? (i === 3 ? 'bg-emerald-500' : 'bg-[#FF6B00]') : 'bg-gray-200'}`} />
                      ))}
                    </div>
                    <div className="grid grid-cols-4 text-center text-[9px] font-bold text-gray-500">
                      {['1. Placed', '2. Cooking', '3. Ready', '4. Picked Up'].map((label, i) => (
                        <span key={label} className={i <= stageStep ? (i >= 2 ? 'text-emerald-700 font-black' : 'text-[#151515]') : ''}>{label}</span>
                      ))}
                    </div>
                    </>)}
                    <p className="text-[11px] font-semibold text-gray-600 text-center pt-0.5">{stageMeta.hint}</p>
                  </>
                )}
              </div>

              {isAwaitingPayment && !isPaid && !isCancelled && (
                <div className="flex flex-col gap-1.5">
                  <button onClick={() => handlePayOnline(child.id)} disabled={payingId === child.id} className="w-full rounded-xl bg-[#FF6B00] py-3 text-sm font-black text-white shadow-sm active:scale-[0.98] transition disabled:opacity-60">
                    {payingId === child.id ? 'Opening payment…' : cPaymentMethod === 'CASH_AT_COUNTER' ? 'Pay online instead (pre-order price until 6 Jan)' : `Pay online ₹${cGrandTotal}`}
                  </button>
                  {payMessage && index === 0 && <p className="text-center text-[11px] font-bold text-rose-700">{payMessage}</p>}
                </div>
              )}

              {cPaymentMethod === 'CASH_AT_COUNTER' && (isAwaitingPayment || (stage === 'placed' && !isPaid)) && (
                <button
                  onClick={() => handleCancelOrder(child.id, String(cOrderNumber))}
                  disabled={cancellingId === child.id}
                  className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 text-xs font-black active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
                >
                  {cancellingId === child.id ? 'Cancelling…' : 'Cancel this order'}
                </button>
              )}
              {cancelMessage && index === 0 && (
                <p className="text-[11px] font-bold text-center text-gray-600">{cancelMessage}</p>
              )}

              {child.pickup_slot_label && !isCancelled && (
                <div className="flex items-center justify-center gap-1.5 text-[12px] font-extrabold text-orange-800 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
                  <span aria-hidden>🕒</span> Come to pick up: {child.pickup_slot_label}
                </div>
              )}
              {isFest && !isCancelled && !isCollected && (
                <p className="text-center text-[11px] font-semibold text-zinc-500">The day is just your plan. You can use it on any fest day until you use it.</p>
              )}

              {/* Pickup code is the card above */}
              {isCancelled || isAwaitingPayment || !isCollected ? null : (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center gap-2 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>This order has been verified and picked up. Credentials locked.</span>
                </div>
              )}

              <FoodOrderFollowUp orderId={child.id} items={cItems} isCollected={isCollected} isFinished={isCollected || isCancelled} />

              {/* Items in this counter order */}
              <div className="p-3.5 rounded-2xl bg-white border border-gray-150 flex flex-col gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                  Dishes for {cVendorName} ({cItems.length})
                </span>

                <div className="divide-y divide-gray-100">
                  {cItems.map((item: any, itIdx: number) => {
                    const name = item.product_name || item.name || item.product?.name || `Dish ${itIdx + 1}`;
                    const qty = item.quantity || 1;
                    const itemTotal = item.item_total ?? item.itemTotal ?? item.totalPrice ?? (item.unitPrice ? item.unitPrice * qty : 0);
                    const dietary = item.dietary || item.product?.dietary || 'veg';

                    return (
                      <div key={itIdx} className="py-2 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <DietaryBadge type={dietary} size="sm" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#151515] truncate">
                              {qty}x {name}
                            </span>
                            {item.cooking_notes && (
                              <span className="text-[10px] text-gray-400 italic truncate">
                                "{item.cooking_notes}"
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-extrabold text-[#151515] shrink-0">
                          ₹{itemTotal}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-700">
                  <span>Counter Total</span>
                  <span className="font-black text-[#151515]">₹{cGrandTotal}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. HELP & SUPPORT MODAL (Part 12) */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl flex flex-col gap-3 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-gray-150">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#151515]">Help & Support</h3>
                  <span className="text-[10.5px] font-medium text-gray-400">Order: {mainReference}</span>
                </div>
              </div>
              <button
                onClick={() => setIsHelpModalOpen(false)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {issueSuccessMessage ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-col items-center text-center gap-2 my-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                <span className="font-bold">{issueSuccessMessage}</span>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-[#151515]">Issue Type</label>
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-semibold bg-gray-50 focus:bg-white focus:outline-none focus:border-[#FF6B00]"
                  >
                    <option value="missing_item">Missing or Incorrect Item</option>
                    <option value="payment_issue">Payment / UPI Problem</option>
                    <option value="pickup_issue">Counter Pickup Delay / OTP Issue</option>
                    <option value="food_quality">Food Quality or Preparation</option>
                    <option value="cancellation_query">Cancellation Query</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 text-xs">
                  <label className="font-bold text-[#151515]">Describe the problem</label>
                  <textarea
                    rows={3}
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="Provide specific details so counter staff can assist quickly..."
                    className="w-full p-2.5 rounded-xl border border-gray-200 text-xs font-medium bg-gray-50 focus:bg-white focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>

                {issueErrorMessage && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                    {issueErrorMessage}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => setIsHelpModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleReportIssue(childOrders[0]?.id || orderId)}
                    disabled={isSubmittingIssue || !issueDescription.trim()}
                    className="flex-1 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-1.5"
                  >
                    {isSubmittingIssue ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3 h-3" />
                        <span>Submit Issue</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. STICKY BOTTOM RETURN BAR */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] p-3.5 bg-white/95 backdrop-blur-xl border-t border-gray-200/90 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] z-40 flex items-center justify-between gap-3">
        <button
          onClick={() => router.push(foodHome())}
          className="flex-1 py-3 px-4 rounded-xl bg-[#151515] hover:bg-black active:scale-98 transition text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs cursor-pointer"
        >
          <span>Return to Campus Food</span>
          <ArrowRight className="w-4 h-4 stroke-[2.2]" />
        </button>
      </div>
    </div>
  );
}

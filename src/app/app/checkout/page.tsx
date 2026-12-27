"use client";
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { APP_ROUTES } from '@/constants/routes';
import { useCart } from '@/features/cart/providers/CartProvider';
import { CheckoutProvider, useCheckout } from '@/features/checkout/providers/CheckoutProvider';
import { usePlaceOrder } from '@/features/checkout/hooks/usePlaceOrder';
import { AppHeader } from '@/features/app-shell/components/AppHeader';
import { CheckoutHeader } from '@/features/checkout/components/CheckoutHeader';
import { DeliveryCard } from '@/features/checkout/components/DeliveryCard';
import { PaymentMethodCard } from '@/features/checkout/components/PaymentMethodCard';
import { OrderNotesCard } from '@/features/checkout/components/OrderNotesCard';
import { OrderSummaryCard } from '@/features/checkout/components/OrderSummaryCard';
import { TermsCard } from '@/features/checkout/components/TermsCard';
import { StickyCheckoutBar } from '@/features/checkout/components/StickyCheckoutBar';
import { SuccessAnimation } from '@/features/checkout/components/SuccessAnimation';
import { OrderPolicyCard } from '@/features/checkout/components/OrderPolicyCard';
import { BottomSheet } from '@/design-system/components/feedback/BottomSheet/BottomSheet';
import { useQuery } from '@tanstack/react-query';
import { workerClient } from '@/lib/api/workerClient';
import { fetchBootstrapConfig } from '@/features/bootstrap/services/bootstrapService';
import { PauseCircle, AlertCircle } from 'lucide-react';
import { useStudent } from '@/features/student/providers/StudentProvider';
import { useDeliverySchedule } from '@/features/delivery/hooks/useDeliverySchedule';

const CheckoutPageContent = () => {
  const router = useRouter();
  const { cart, status: cartStatus, coupon, offer, deliveryDetails, applyOffer, clearCart } = useCart();
  const [formError, setFormError] = React.useState<string | null>(null);
  const { state, setDeliveryDetails, setPaymentMethodId, setCouponCode, setStudentNotes, setTermsAccepted, setFulfilmentMode, setDeliveryBlock, isValid, clearSession } = useCheckout();
  const { placeOrder, isPlacingOrder, error: orderError } = usePlaceOrder();
  const student = useStudent();
  const isProfileCompleted = Boolean(student?.isProfileCompleted);
  // Always call the LATEST handler after the profile popup finishes (an old closure still thinks the profile is incomplete and reopens the popup)
  const latestPlaceOrder = React.useRef<() => void>(() => {});
  const handleOpenAcademicModal = (onSuccess?: () => void) => {
    if (student && typeof student.openAcademicModal === 'function') {
      student.openAcademicModal(onSuccess);
    } else {
      router.push('/app/profile/edit');
    }
  };
  
  const { computed: schedule } = useDeliverySchedule();
  const [successOrderId, setSuccessOrderId] = React.useState<string | null>(null);
  const [confirmedCart, setConfirmedCart] = React.useState<any>(null);
  const [confirmedMode, setConfirmedMode] = React.useState<string | null>(null);

  const { data: bootstrapData } = useQuery({
    queryKey: ['bootstrap'],
    queryFn: fetchBootstrapConfig,
    staleTime: 1000 * 15,
  });

  const isOrdersEnabled = bootstrapData?.data 
    ? (bootstrapData.data.orders_enabled !== false && bootstrapData.data.printing_orders_enabled !== false) 
    : true;
  const ordersPausedMessage = bootstrapData?.data?.orders_paused_message || 'We are temporarily not accepting new orders right now. Please check back soon!';

  useEffect(() => {
    if (orderError && (orderError.includes('PROFILE_COMPLETION_REQUIRED') || orderError.includes('academic details'))) {
      handleOpenAcademicModal(() => {
        latestPlaceOrder.current();
      });
    }
  }, [orderError, student?.openAcademicModal]);

  // If cart is empty, redirect back to cart
  useEffect(() => {
    if (cartStatus === 'loading' && (!cart || cart.items.length === 0)) return; // still restoring the saved cart
    if (!cart || cart.items.length === 0) {
      if (!successOrderId) {
        router.replace(APP_ROUTES.CART);
      }
    }
  }, [cart, cartStatus, router, successOrderId]);

  const { data: pricingResponse, isFetching: isPricingFetching } = useQuery({
    queryKey: ['checkout_pricing', cart?.items, state.fulfilmentMode, state.deliveryDetails?.mode, coupon, offer],
    queryFn: () => workerClient.calculatePricing({
      items: cart?.items.map(i => ({
        id: i.id,
        serviceType: i.serviceType,
        manualId: i.referenceId,
        documentId: ['hall_ticket', 'custom', 'code_tantra_files'].includes(i.serviceType) ? i.referenceId : undefined,
        pages: i.printOptions?.pages || (i.printOptions as any)?.totalPages || (i as any).config?.pages || (i as any).meta?.totalPages || 0,
        printOptions: {
          ...i.printOptions,
          copies: i.quantity
        }
      })) || [],
      fulfilmentMode: state.fulfilmentMode || 'quick_print',
      deliveryMethod: state.fulfilmentMode === 'next_day_block' ? 'delivery' : 'pickup',
      couponCode: state.couponCode || coupon || undefined,
      offerCode: (state.couponCode || coupon) ? 'NONE' : (offer || undefined)
    }),
    enabled: !!cart && cart.items.length > 0
  });

  const displayCart = cart && cart.items.length > 0 ? cart : (confirmedCart || cart);
  const backendSummary = pricingResponse?.summary;
  const finalTotal = backendSummary ? backendSummary.grandTotal : (displayCart?.summary.total || 0);

  const handlePlaceOrder = async () => {
    if (!cart) return;
    setFormError(null);
    if (!isOrdersEnabled) {
      setFormError(ordersPausedMessage);
      return;
    }
    // never leave the button silently dead: say what is missing
    if (!state.paymentMethodId) {
      setFormError('Please choose a payment method.');
      return;
    }
    if (!state.termsAccepted) {
      setFormError('Please tick "I agree to the Terms of Service and Privacy Policy" to place your order.');
      return;
    }
    if (!isProfileCompleted) {
      handleOpenAcademicModal(() => {
        latestPlaceOrder.current();
      });
      return;
    }
    
    // Merge checkout state with cart provider state for delivery, coupon, and offer
    const finalCheckoutState = {
      ...state,
      couponCode: state.couponCode || coupon || null,
      offerCode: (state.couponCode || coupon) ? null : (offer || null),
      fulfilmentMode: state.fulfilmentMode || 'quick_print',
      deliveryBlock: state.fulfilmentMode === 'next_day_block' ? (state.deliveryBlock || 'A') : undefined,
      deliveryDetails: {
        ...(state.deliveryDetails || {}),
        mode: state.fulfilmentMode === 'next_day_block' ? 'CAMPUS' : 'PICKUP',
        locationName:
          state.fulfilmentMode === 'ravi_xerox'
            ? 'Ravi Xerox — Beside Campus Vehicle Parking'
            : state.fulfilmentMode === 'next_day_block'
              ? `Block ${state.deliveryBlock || 'A'} Collection Point`
              : 'Campus Quick Print — Campus Xerox Shop',
        building: deliveryDetails?.building,
        roomNumber: deliveryDetails?.roomNumber,
        deliverySnapshot: schedule || undefined
      } as any
    };

    const response = await placeOrder({
      cartId: cart.cartId,
      cartItems: cart.items,
      checkoutState: finalCheckoutState,
      idempotencyKey: Math.random().toString(36).substring(7)
    }, finalTotal);

    if (!response.success) {
      if (!/PROFILE_COMPLETION_REQUIRED|academic details/.test(response.errorMessage || '')) setFormError(response.errorMessage || 'Could not place the order. Please try again.');
      return;
    }
    if (response.success && response.orderId) {
      setConfirmedCart(cart);
      setConfirmedMode(finalCheckoutState.fulfilmentMode || null);
      clearSession();
      setSuccessOrderId(response.orderId);
      clearCart();
    }
  };
  latestPlaceOrder.current = handlePlaceOrder;

  if (!displayCart || displayCart.items.length === 0) {
    return <div className="p-8 text-center text-muted-foreground">Cart is empty...</div>;
  }

  // Override summary with backend values if available
  const cartWithBackendPricing = {
    ...displayCart,
    summary: backendSummary ? {
      subtotal: backendSummary.subtotal,
      originalSubtotal: backendSummary.originalSubtotal || backendSummary.subtotal,
      originalPrintingCost: backendSummary.originalPrintingCost || backendSummary.printingCost || 0,
      printingCost: backendSummary.printingCost || backendSummary.subtotal || 0,
      originalBindingCost: backendSummary.originalBindingCost || 0,
      bindingCost: backendSummary.bindingCost || 0,
      discount: backendSummary.discount || 0,
      offerDiscount: backendSummary.offerDiscount || 0,
      tax: backendSummary.platformFee || 0,
      deliveryFee: backendSummary.deliveryFee || 0,
      platformFee: backendSummary.platformFee || 0,
      launchSavings: backendSummary.launchSavings || 0,
      isLaunchActive: backendSummary.isLaunchActive ?? true,
      total: backendSummary.grandTotal
    } : displayCart.summary
  };

  return (
    <div className="flex flex-col w-full h-full relative">
      {successOrderId && confirmedCart ? (
        <SuccessAnimation 
          orderId={successOrderId}
          cart={confirmedCart}
          fulfilmentMode={confirmedMode}
          onTrack={() => {
            router.push(APP_ROUTES.ORDERS.DETAILS(successOrderId));
          }}
          onContinue={() => router.push(APP_ROUTES.HOME)}
        />
      ) : (
        <>
          <main className="flex-1 flex flex-col gap-6 w-full max-w-4xl mx-auto pb-40">
            {!isOrdersEnabled && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3 shadow-xs">
                <PauseCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">Orders Temporarily Paused</h4>
                  <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{ordersPausedMessage}</p>
                </div>
              </div>
            )}

            {!isProfileCompleted && (
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-950 flex items-center justify-between shadow-xs">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm">Complete Your Academic Profile</h4>
                    <p className="text-xs text-orange-800 mt-0.5">Please provide your academic details before placing your first order. This helps us deliver your orders to the correct block.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAcademicModal()}
                  className="px-3.5 py-2 bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold rounded-xl shrink-0 shadow-sm transition-colors cursor-pointer"
                >
                  Complete Profile
                </button>
              </div>
            )}

            <DeliveryCard />

            <PaymentMethodCard 
              selectedId={state.paymentMethodId}
              onSelect={setPaymentMethodId}
            />
            
            <OrderNotesCard 
              notes={state.studentNotes}
              onChange={setStudentNotes}
            />
            
            <OrderSummaryCard cart={cartWithBackendPricing} onApplyOffer={applyOffer} />
            
            <OrderPolicyCard />

            <TermsCard 
              accepted={state.termsAccepted}
              onToggle={setTermsAccepted}
            />
          </main>

          {formError && (
            <div role="alert" className="fixed bottom-[160px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 z-40">
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-300 text-red-800 text-sm font-semibold px-4 py-3 shadow-md">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span className="flex-1">{formError}</span>
                <button type="button" onClick={() => setFormError(null)} className="text-red-600 font-black">✕</button>
              </div>
            </div>
          )}
          <StickyCheckoutBar 
            total={finalTotal}
            isValid={isOrdersEnabled}
            isPlacingOrder={isPlacingOrder}
            onPlaceOrder={handlePlaceOrder}
          />
        </>
      )}

      {/* Processing Overlay */}
      {isPlacingOrder && !successOrderId && (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <h2 className="text-xl font-bold text-foreground">Processing Payment...</h2>
          <p className="text-muted-foreground text-sm mt-2">Please do not close or refresh this page.</p>
        </div>
      )}

      {/* Error Bottom Sheet */}
      {orderError && (
        <div className="fixed inset-0 z-50 bg-background/50 flex items-end">
          <BottomSheet className="w-full bg-card rounded-t-3xl p-6 min-h-[200px] flex flex-col justify-center items-center gap-4 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] border-t border-border">
            <h3 className="text-xl font-bold text-destructive">Checkout Failed</h3>
            <p className="text-muted-foreground text-center max-w-xs">{orderError}</p>
            <button 
              onClick={() => window.location.reload()}
              className="mt-4 px-8 py-3 bg-primary text-primary-foreground font-bold rounded-xl"
            >
              Try Again
            </button>
          </BottomSheet>
        </div>
      )}
    </div>
  );
};

export default function CheckoutPage() {
  return (
    <CheckoutProvider>
      <CheckoutPageContent />
    </CheckoutProvider>
  );
}

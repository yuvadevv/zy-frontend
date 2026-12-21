'use client';

import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, RefreshCw, Ticket, XCircle, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { workerClient } from '@/lib/api/workerClient';

export function MessBookingSection() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSchedule, setSelectedSchedule] = useState<any | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE_UPI' | 'CASH_AT_COUNTER'>('ONLINE_UPI');
  const [submitting, setSubmitting] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [issuedTicket, setIssuedTicket] = useState<{ qrToken?: string; manualCode?: string; bookingNumber?: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [schedRes, bookRes] = await Promise.all([
        workerClient.fetch('/api/food/mess/schedules', {}, false),
        workerClient.fetch('/api/food/mess/bookings').catch(() => ({ bookings: [] }))
      ]);
      setSchedules(schedRes?.schedules || schedRes?.data?.schedules || []);
      setBookings(bookRes?.bookings || bookRes?.data?.bookings || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load mess schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBook = async () => {
    if (!selectedSchedule || submitting) return;
    setSubmitting(true);
    setActionMsg(null);
    setIssuedTicket(null);
    try {
      const idempotencyKey = `mb_${selectedSchedule.id}_${Date.now()}`;
      const res = await workerClient.fetch('/api/food/mess/bookings/create', {
        method: 'POST',
        body: JSON.stringify({
          scheduleId: selectedSchedule.id,
          quantity,
          paymentMethod,
          idempotencyKey
        })
      });
      const booking = res?.booking || res?.data?.booking;
      const paymentInfo = res?.paymentInfo || res?.data?.paymentInfo;
      if (!booking?.id) throw new Error('Booking creation failed');

      if (paymentMethod === 'CASH_AT_COUNTER' || !paymentInfo?.requiresPayment) {
        setActionMsg(`Booking ${booking.booking_number} created! Awaiting vendor/staff cash confirmation at the counter.`);
        setSelectedSchedule(null);
        await loadData();
      } else if (paymentInfo.keyId === 'mock_key' || !paymentInfo.keyId) {
        const vRes = await workerClient.fetch('/api/food/mess/bookings/verify-payment', {
          method: 'POST',
          body: JSON.stringify({
            bookingId: booking.id,
            providerOrderId: paymentInfo.razorpayOrderId,
            providerPaymentId: `mock_pay_${Date.now()}`
          })
        });
        setIssuedTicket({
          qrToken: vRes?.qrToken || vRes?.data?.qrToken,
          manualCode: vRes?.manualCode || vRes?.data?.manualCode,
          bookingNumber: booking.booking_number
        });
        setActionMsg(`Payment verified for ${booking.booking_number}! Your meal ticket is ready.`);
        setSelectedSchedule(null);
        await loadData();
      } else {
        await new Promise<void>((resolve) => {
          if ((window as any).Razorpay) return resolve();
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve();
          s.onerror = () => resolve();
          document.body.appendChild(s);
        });
        const rzp = new (window as any).Razorpay({
          key: paymentInfo.keyId,
          amount: Math.round(Number(paymentInfo.amount) * 100),
          currency: paymentInfo.currency || 'INR',
          name: 'BLINTZY College Mess',
          description: `Mess Booking ${booking.booking_number}`,
          order_id: paymentInfo.razorpayOrderId,
          handler: async (response: any) => {
            const vRes = await workerClient.fetch('/api/food/mess/bookings/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                bookingId: booking.id,
                providerOrderId: response.razorpay_order_id,
                providerPaymentId: response.razorpay_payment_id,
                providerSignature: response.razorpay_signature
              })
            });
            setIssuedTicket({
              qrToken: vRes?.qrToken || vRes?.data?.qrToken,
              manualCode: vRes?.manualCode || vRes?.data?.manualCode,
              bookingNumber: booking.booking_number
            });
            setActionMsg(`Payment verified for ${booking.booking_number}! Your meal ticket is ready.`);
            setSelectedSchedule(null);
            await loadData();
          },
          modal: {
            ondismiss: () => setActionMsg(`Payment window closed for ${booking.booking_number}. Booking remains pending until paid.`)
          }
        });
        rzp.open();
      }
    } catch (err: any) {
      setActionMsg(err?.message || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (bookingId: string) => {
    try {
      await workerClient.fetch(`/api/food/mess/bookings/${bookingId}/cancel`, { method: 'POST' });
      setActionMsg('Booking cancelled and meal capacity released.');
      await loadData();
    } catch (err: any) {
      setActionMsg(err?.message || 'Cancellation not permitted');
    }
  };

  return (
    <section className="space-y-6 mb-8">
      {/* Available Meal Slots */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">Book a Meal Slot</h2>
            <p className="text-xs text-gray-500">Live capacity from College Mess schedules</p>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium flex items-center justify-between">
            <span>{error}</span>
            <button onClick={loadData} className="underline font-bold cursor-pointer">Retry</button>
          </div>
        )}

        {actionMsg && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-900 font-semibold">
            {actionMsg}
          </div>
        )}

        {!loading && schedules.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-400">
            No active meal slots available for booking right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {schedules.map((s) => {
              const remaining = Math.max(0, (s.capacity_limit || 0) - (s.booked_count || 0));
              const isFull = remaining <= 0;
              const isSelected = selectedSchedule?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={isFull}
                  onClick={() => { setSelectedSchedule(s); setQuantity(1); }}
                  className={`text-left p-3.5 rounded-xl border transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isSelected ? 'border-[#FF6B00] bg-orange-50/60' : 'border-gray-200 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-[#FF6B00]">{s.meal_type}</span>
                    <span className="text-sm font-black text-gray-900">₹{Number(s.price || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-1">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {s.meal_date}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {s.start_time} - {s.end_time}</span>
                  </div>
                  <div className="mt-2 text-[11px] font-semibold">
                    {isFull ? (
                      <span className="text-red-600">Full (0 plates left)</span>
                    ) : (
                      <span className="text-emerald-700">{remaining} plates available</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedSchedule && (
          <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-gray-700">
                {selectedSchedule.meal_type.toUpperCase()} • {selectedSchedule.meal_date}
              </span>
              <span className="font-black text-[#FF6B00]">
                Total: ₹{(Number(selectedSchedule.price || 0) * quantity).toFixed(2)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-600 font-medium">Plates:</span>
                <input
                  type="number"
                  min={1}
                  max={Math.min(10, Math.max(1, (selectedSchedule.capacity_limit || 1) - (selectedSchedule.booked_count || 0)))}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value || '1', 10)))}
                  className="w-16 px-2 py-1 rounded-lg border border-gray-300 text-xs font-bold bg-white"
                />
              </div>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold bg-white"
              >
                <option value="ONLINE_UPI">Online UPI (Razorpay)</option>
                <option value="CASH_AT_COUNTER">Cash at Counter</option>
              </select>

              <button
                type="button"
                disabled={submitting}
                onClick={handleBook}
                className="ml-auto px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Booking
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Issued Ticket Preview */}
      {issuedTicket?.qrToken && (
        <div className="bg-white rounded-2xl border border-emerald-300 p-5 text-center space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-emerald-700 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4" />
            <span>Mess Meal Ticket Ready ({issuedTicket.bookingNumber})</span>
          </div>
          <div className="flex justify-center py-2">
            <QRCodeSVG value={issuedTicket.qrToken} size={160} level="M" />
          </div>
          <p className="text-lg font-black font-mono tracking-widest text-[#FF6B00]">{issuedTicket.manualCode}</p>
        </div>
      )}

      {/* My Mess Bookings */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2 font-bold text-sm text-gray-900">
          <Ticket className="w-4 h-4 text-[#FF6B00]" />
          <span>My Mess Bookings ({bookings.length})</span>
        </div>
        {bookings.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-gray-400">No mess bookings yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {bookings.map((b) => (
              <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-gray-900">
                    {b.booking_number} • {String(b.meal_type).toUpperCase()} ({b.quantity} plate{b.quantity > 1 ? 's' : ''})
                  </p>
                  <p className="text-gray-500">
                    {b.meal_date} • ₹{Number(b.total_amount || 0).toFixed(2)} • {b.payment_method} ({b.payment_status})
                  </p>
                  <p className="text-[11px] font-semibold text-[#FF6B00] uppercase mt-0.5">{b.booking_status}</p>
                </div>
                {!['collected', 'cancelled', 'expired'].includes(b.booking_status) && (
                  <button
                    type="button"
                    onClick={() => handleCancel(b.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 font-semibold hover:bg-red-50 flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

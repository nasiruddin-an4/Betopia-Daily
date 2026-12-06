'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '../../store/useCartStore';
import { useUserStore } from '../../store/useUserStore';
import { useOrderStore } from '../../store/useOrderStore';
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck, Mail, User, Phone, ShoppingBag, Banknote } from 'lucide-react';
import Link from 'next/link';
import { PICKUP_PAYMENT_LABEL } from '../../lib/order-fulfillment';
import OrderConfirmation from '../../components/OrderConfirmation';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getCartTotal, clearCart } = useCartStore();
  const { user, isAuthenticated } = useUserStore();
  const placeOrder = useOrderStore((state) => state.placeOrder);
  const validateCart = useOrderStore((state) => state.validateCart);

  // One key per checkout: if the request is retried, the CRM won't create a second order
  const [idempotencyKey] = useState(() =>
    `bd-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
  );
  const [mounted, setMounted] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pickupPoints, setPickupPoints] = useState([]);
  const [pickupLoading, setPickupLoading] = useState(true);
  const [pickupError, setPickupError] = useState('');
  const [validationAttempt, setValidationAttempt] = useState(0);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: ''
  });
  const checkoutPhone = (user?.phone || formData.phone || '').trim();

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (items.length === 0 && !orderSuccess) {
      router.push('/shop');
    }
  }, [items, router, orderSuccess, isAuthenticated]);

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.name || '',
        email: user.email || (user.erp_employee_id ? `${user.erp_employee_id.toLowerCase()}@betopia.com` : ''),
        phone: user.phone || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (!mounted || !isAuthenticated || items.length === 0) return undefined;

    let active = true;
    validateCart(items, checkoutPhone).then(({ totals, error }) => {
      if (!active) return;
      if (error) {
        setPickupError(error);
      } else {
        setPickupError('');
        setPickupPoints(totals?.pickup_points || []);
      }
      setPickupLoading(false);
    }).catch((error) => {
      if (!active) return;
      setPickupError(error?.message || 'Could not load pickup locations.');
      setPickupLoading(false);
    });

    return () => {
      active = false;
    };
  }, [mounted, isAuthenticated, items, checkoutPhone, validateCart, validationAttempt]);

  const subtotal = getCartTotal();
  const total = subtotal;
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  if (!mounted || !user) return null;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    const phone = checkoutPhone;
    if (!phone) {
      alert('Please enter your contact number.');
      return;
    }

    setIsProcessing(true);

    const { order, error } = await placeOrder({ items, phone, idempotencyKey });

    if (order) {
      clearCart();
      setOrderSuccess(order);
    } else {
      alert(error);
    }
    setIsProcessing(false);
  };

  if (orderSuccess) {
    const orderNumber = orderSuccess.order_number || orderSuccess.order_id || 'Pending';
    const isCancelled = orderSuccess.erp_status === 'cancelled';

    return (
      <div className="min-h-[60vh]">
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-placed-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-gray-100 p-7 sm:p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center ring-8 ring-emerald-50/60">
              <CheckCircle2 size={28} strokeWidth={2.5} />
            </div>

            <h1 id="order-placed-title" className="text-2xl font-bold text-[#1c2135] tracking-tight mb-2">
              {isCancelled ? 'Order Cancelled' : 'Order Placed!'}
            </h1>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">
              {isCancelled
                ? orderSuccess.cancel_reason || 'This order has been cancelled.'
                : orderSuccess.erp_status === 'new'
                ? 'Your order is waiting for confirmation. Pay in cash when you collect it.'
                : 'Your order has been placed. Pay in cash when you collect it.'}
            </p>

            <div className="mb-5 text-left">
              {orderSuccess.erp_status === 'new' && <OrderConfirmation order={orderSuccess} />}
            </div>

            {orderSuccess.pickup_points?.length > 0 && (
              <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-4 text-left">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">Pickup locations</p>
                <ul className="space-y-2 text-sm text-[#1c2135]">
                  {orderSuccess.pickup_points.map((point) => (
                    <li key={point.code || point.name}>
                      <span className="font-semibold">{point.name}</span>
                      {point.address && <span className="block text-xs text-gray-500">{point.address}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-gray-50 border border-gray-200/80 rounded-xl px-4 py-3.5 mb-7 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Order Number
              </span>
              <span className="text-base font-extrabold text-[#1c2135] tracking-wide">
                {orderNumber}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/profile"
                className="flex-1 bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-[#1c2135] font-semibold text-sm py-3 px-4 rounded-xl transition-colors text-center"
              >
                View Orders
              </Link>
              <Link
                href="/shop"
                className="flex-1 bg-[#FA8B24] hover:bg-[#E87A13] text-white font-semibold text-sm py-3 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-colors text-center"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto sm:px-6 lg:px-8 py-2 sm:py-12">
      {/* Header */}
      <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-[#1c2135] uppercase tracking-widest transition-colors mb-6">
        <ArrowLeft size={16} /> Back to Cart
      </Link>

      <div className="mb-12">
        <h1 className="text-3xl font-extrabold text-[#1c2135] tracking-tight mb-2">Checkout</h1>
        <p className="text-gray-500 text-sm font-medium">Complete your order by filling in your details below</p>
      </div>

      {/* Progress Bar */}
      <div className="flex items-center justify-between mb-8 sm:mb-12 relative max-w-4xl">
        <div className="absolute left-0 top-1/2 w-full h-[1px] bg-gray-200 -z-10" />
        {[
          { n: 1, label: 'Delivery' },
          { n: 2, label: 'Review', long: 'Order Review' },
          { n: 3, label: 'Payment', active: true },
        ].map((step, i) => (
          <div key={step.n} className={`flex items-center gap-2 sm:gap-3 bg-white ${i === 0 ? 'pr-2 sm:pr-4' : i === 2 ? 'pl-2 sm:pl-4' : 'px-2 sm:px-4'}`}>
            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full text-white flex items-center justify-center text-xs sm:text-sm font-bold ${step.active ? 'bg-[#735EE0] shadow-md shadow-[#735EE0]/30' : 'bg-[#1c2135] shadow-sm'}`}>{step.n}</div>
            <span className={`text-xs sm:text-sm font-extrabold whitespace-nowrap ${step.active ? 'text-[#735EE0]' : 'text-[#1c2135]'}`}>
              <span className="sm:hidden">{step.label}</span>
              <span className="hidden sm:inline">{step.long || step.label}</span>
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-8">

          {/* Order Summary Block */}
          <div className="bg-white rounded-[1.5rem] p-8 shadow-sm border border-gray-100">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 bg-[#1c2135] rounded-2xl flex items-center justify-center text-white shrink-0">
                <ShoppingBag size={20} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#1c2135]">Order Summary</h2>
                <p className="text-sm text-gray-400 font-medium">{itemCount} items in your cart</p>
              </div>
            </div>

            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0 last:pb-0">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-[#F6F7FB] rounded-lg p-2 border border-gray-200">
                      <img src={item.image} alt={item.name} className="w-full h-full object-contain mix-blend-multiply" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#1c2135]">{item.name}</h4>
                      <p className="text-[11px] text-gray-400 font-medium">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#1c2135]">
                    ৳{parseFloat(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pickup Details Block */}
          <div className="bg-white rounded-[1.5rem] p-8 shadow-sm border border-gray-100">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 bg-[#1c2135] rounded-2xl flex items-center justify-center text-white shrink-0">
                <MapPin size={20} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#1c2135]">Pickup Details</h2>
                <p className="text-sm text-gray-400 font-medium">Your products may be collected from different branches</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 z-10">
                    <User size={16} />
                  </div>
                  {user?.name ? (
                    <div className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3.5 pl-11 text-sm font-bold text-gray-500 cursor-not-allowed flex items-center h-[50px]">
                      {user.name}
                    </div>
                  ) : (
                    <input
                      type="text" required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="Enter your full name"
                      className="w-full bg-[#F6F7FB] border border-transparent rounded-xl px-4 py-3.5 pl-11 text-sm font-medium focus:outline-none focus:border-[#735EE0] focus:bg-white transition-all text-[#1c2135]"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Email</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 z-10">
                      <Mail size={16} />
                    </div>
                    {user?.email ? (
                      <div className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3.5 pl-11 text-sm font-bold text-gray-500 cursor-not-allowed flex items-center h-[50px] truncate">
                        {user.email}
                      </div>
                    ) : (
                      <input
                        type="email" required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@email.com"
                        className="w-full bg-[#F6F7FB] border border-transparent rounded-xl px-4 py-3.5 pl-11 text-sm font-medium focus:outline-none focus:border-[#735EE0] focus:bg-white transition-all text-[#1c2135]"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Contact Number</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 z-10">
                      <Phone size={16} />
                    </div>
                    {user?.phone ? (
                      <div className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3.5 pl-11 text-sm font-bold text-gray-500 cursor-not-allowed flex items-center h-[50px]">
                        {user.phone}
                      </div>
                    ) : (
                      <input
                        type="tel" required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+880 1XXXXXXXXX"
                        className="w-full bg-[#F6F7FB] border border-transparent rounded-xl px-4 py-3.5 pl-11 text-sm font-medium focus:outline-none focus:border-[#735EE0] focus:bg-white transition-all text-[#1c2135]"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Pickup Points</label>
                {pickupLoading ? (
                  <p className="rounded-xl bg-gray-50 px-4 py-4 text-sm text-gray-500">Checking pickup locations…</p>
                ) : pickupError ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
                    <p>Pickup locations could not be loaded: {pickupError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPickupLoading(true);
                        setPickupError('');
                        setValidationAttempt((attempt) => attempt + 1);
                      }}
                      className="mt-2 font-bold underline underline-offset-2"
                    >
                      Try again
                    </button>
                  </div>
                ) : pickupPoints.length ? (
                  <ul className="space-y-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-4 text-sm text-[#1c2135]">
                    {pickupPoints.map((point) => (
                      <li key={point.code || point.name} className="flex items-start gap-3">
                        <MapPin size={17} className="mt-0.5 shrink-0 text-[#735EE0]" />
                        <span>
                          <span className="font-bold">{point.name}</span>
                          {point.address && <span className="block text-xs font-medium text-gray-500">{point.address}</span>}
                        </span>
                      </li>
                    ))}
                    <li className="pt-1 text-xs font-medium text-gray-500">Collect each product from its listed branch.</li>
                  </ul>
                ) : (
                  <p className="rounded-xl bg-gray-50 px-4 py-4 text-sm text-gray-500">No pickup locations were returned for this cart.</p>
                )}
              </div>
            </div>
          </div>


        </div>

        {/* Right Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 space-y-6">

            {/* Payment Method Block */}
            <div className="bg-white rounded-[1.5rem] p-8 shadow-sm border border-gray-100">
              <div className="flex items-start gap-4 mb-8">
                <div className="w-12 h-12 bg-[#735EE0] rounded-2xl flex items-center justify-center text-white shrink-0 shadow-inner shadow-white/20">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" ry="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#1c2135]">Payment Method</h2>
                  <p className="text-sm text-gray-400 font-medium">Pay in cash when you collect your order</p>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                {/* Cash payment is collected at the pickup point. */}
                <div className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-[#FFB800] bg-[#FFB800]/5 text-left">
                  <div className="w-5 h-5 rounded-full border-2 border-[#FFB800] flex items-center justify-center shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#FFB800]" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-[#1c2135] text-sm mb-0.5">{PICKUP_PAYMENT_LABEL}</div>
                    <div className="text-[11px] text-gray-400 font-medium">Pay in cash when you collect your order</div>
                  </div>
                  <Banknote size={22} className="text-[#FFB800] shrink-0" />
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#F0FDF4] p-4 rounded-xl border border-green-100">
                <ShieldCheck size={18} className="text-green-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-green-700 font-medium leading-relaxed">
                  Collect your order from the pickup point above. Payment is due in cash at collection.
                </p>
              </div>
            </div>

            {/* Total Block */}
            <div className="bg-[#1c2135] rounded-[1.5rem] p-6 text-white shadow-xl shadow-[#1c2135]/20">
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Total Amount</div>
                  <div className="text-3xl font-extrabold tracking-tight">৳ {total.toFixed(2)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-gray-300">{itemCount} items</div>
                </div>
              </div>
            </div>

            {!checkoutPhone && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-sm font-medium text-amber-700">
                Enter your contact number to check your order and continue.
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing || !checkoutPhone}
              className={`w-full py-5 rounded-xl font-bold text-[15px] flex items-center justify-center gap-3 transition-all duration-300 shadow-lg ${isProcessing || !checkoutPhone
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                : 'bg-[#735EE0] hover:bg-[#624ed6] text-white shadow-[#735EE0]/30 transform hover:-translate-y-1 active:scale-95'
                }`}
            >
              {isProcessing ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Place Order — ৳ {total.toFixed(2)}
                </>
              )}
            </button>

          </div>
        </div>
      </form>
    </div>
  );
}

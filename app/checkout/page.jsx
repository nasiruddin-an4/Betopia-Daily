'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCartStore } from '../../store/useCartStore';
import { useUserStore } from '../../store/useUserStore';
import { useOrderStore } from '../../store/useOrderStore';
import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck, Mail, User, Phone, ShoppingBag, Banknote } from 'lucide-react';
import Link from 'next/link';
import { PICKUP_POINT, PICKUP_PAYMENT_LABEL } from '../../lib/order-fulfillment';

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
  const [totals, setTotals] = useState(null); // { subtotal, tax, total } from the CRM
  const [cartError, setCartError] = useState('');

  const [mounted, setMounted] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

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

  // Live prices, tax and stock check from the CRM whenever the cart changes
  useEffect(() => {
    if (!isAuthenticated || items.length === 0 || orderSuccess || !checkoutPhone) return;
    let cancelled = false;
    validateCart(items, checkoutPhone).then(({ totals: t, error }) => {
      if (cancelled) return;
      setTotals(t || null);
      setCartError(error || '');
    });
    return () => { cancelled = true; };
  }, [items, isAuthenticated, orderSuccess, validateCart, checkoutPhone]);

  const subtotal = totals?.subtotal ?? getCartTotal();
  const tax = totals?.tax ?? 0;
  const total = totals?.total ?? subtotal;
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
    return (
      <div className="max-w-7xl mx-auto px-4 animate-in fade-in zoom-in duration-500">
        <div className="bg-white rounded-2xl p-10 sm:p-12 shadow-2xl shadow-gray-200/50 border border-gray-100">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

            {/* Left side: Success Message & Order Details */}
            <div className="flex flex-col gap-10">
              <div className="text-center lg:text-left">
                <div className='flex items-center gap-4 mb-4'>
                  <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center shadow-inner shadow-amber-100 mx-auto lg:mx-0">
                    <CheckCircle2 size={25} strokeWidth={2.5} />
                  </div>

                  <h1 className="text-4xl lg:text-5xl font-bold text-[#1c2135] tracking-tight">Order Placed!</h1>
                </div>
                <p className="text-gray-500 font-medium text-lg mb-8 max-w-md leading-relaxed mx-auto lg:mx-0">
                  Your order <span className="font-bold text-black bg-amber-50 px-2 py-1 rounded-md">{orderSuccess.order_number || orderSuccess.order_id || 'Pending'}</span> has been placed. Pay in cash when you collect it from the pickup point.
                </p>
                <div className="flex items-start gap-3 bg-amber-50 p-4 rounded-xl border border-amber-100 text-left max-w-md mx-auto lg:mx-0">
                  <MapPin size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-700 mb-1">Pickup point</p>
                    <p className="text-sm font-semibold text-[#1c2135]">{PICKUP_POINT}</p>
                  </div>
                </div>
              </div>

              {/* Order Details (Left Side bottom) */}
              <div className="bg-[#F4F5F9] p-8 rounded-[2rem] border border-gray-100 text-left">
                <div className="flex items-center gap-3 mb-6">
                  <ShoppingBag size={20} className="text-[#1c2135]" />
                  <h3 className="font-bold text-xl text-[#1c2135]">Order Details</h3>
                </div>

                <div className="space-y-4 font-medium text-sm">
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-500">Order ID</span>
                    <span className="text-[#1c2135] font-bold">{orderSuccess.order_number || orderSuccess.order_id || 'Pending'}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-500">Date</span>
                    <span className="text-[#1c2135] font-bold">
                      {orderSuccess.created_at ? new Date(orderSuccess.created_at).toLocaleString() : new Date().toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-500">Status</span>
                    <span className="text-[#1c2135] font-bold capitalize">
                      {orderSuccess.status || 'Pending'}
                    </span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-gray-200">
                    <span className="text-gray-500">Total Amount</span>
                    <span className="text-[#1c2135] font-bold text-lg">
                      ৳ {orderSuccess.total_amount ? parseFloat(orderSuccess.total_amount).toFixed(2) : subtotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link href="/profile" className="bg-white border-2 border-gray-100 hover:border-gray-200 text-[#1c2135] font-bold py-4 px-8 rounded-xl transition-all text-center">
                  View Orders
                </Link>
                <Link href="/shop" className="bg-[#735EE0] hover:bg-[#624ed6] text-white font-bold py-4 px-8 rounded-xl transition-all shadow-lg shadow-[#735EE0]/30 text-center">
                  Continue Shopping
                </Link>
              </div>
            </div>

            {/* Right side: Items Ordered */}
            <div className="bg-[#F4F5F9] p-8 rounded-[2rem] border border-gray-100 text-left h-full flex flex-col">
              <div className="flex items-center gap-3 mb-6">
                <ShoppingBag size={20} className="text-[#1c2135]" />
                <h3 className="font-bold text-xl text-[#1c2135]">Items Ordered</h3>
              </div>

              <div className="flex-1 flex flex-col">
                {orderSuccess.items && orderSuccess.items.length > 0 ? (
                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {orderSuccess.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shrink-0 shadow-sm">
                        <div className="flex items-center gap-4">
                          <div className="bg-gray-50 p-2.5 rounded-lg text-sm font-bold text-gray-500">
                            {item.quantity}x
                          </div>
                          <div>
                            <div className="text-[#1c2135] font-bold text-[15px] max-w-[200px] truncate">{item.product_name}</div>
                            <div className="text-gray-400 text-xs mt-0.5">{item.unit || ''}</div>
                          </div>
                        </div>
                        <div className="font-bold text-[#1c2135] text-[15px] shrink-0">
                          ৳ {parseFloat(item.quantity * parseFloat(item.price || item.discounted_price)).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-400 py-10 font-medium">
                    No items found for this order.
                  </div>
                )}
              </div>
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
                <p className="text-sm text-gray-400 font-medium">Collect your order from this pickup point</p>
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
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Pickup Point</label>
                <div className="flex items-start gap-3 w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-4 text-sm font-bold text-[#1c2135]">
                  <MapPin size={17} className="text-[#735EE0] shrink-0 mt-0.5" />
                  <div>
                    <p>{PICKUP_POINT}</p>
                    <p className="text-xs font-medium text-gray-500 mt-2">After your order is processed, pick it up from this location.</p>
                  </div>
                </div>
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
              {tax > 0 && (
                <div className="space-y-1.5 pb-4 mb-4 border-b border-white/10 text-sm">
                  <div className="flex justify-between text-gray-300"><span>Subtotal</span><span>৳ {subtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between text-gray-300"><span>Tax</span><span>৳ {tax.toFixed(2)}</span></div>
                </div>
              )}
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

            {!checkoutPhone ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-sm font-medium text-amber-700">
                Enter your contact number to check your order and continue.
              </div>
            ) : cartError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-sm font-medium text-red-600">
                {cartError}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isProcessing || !!cartError || !checkoutPhone}
              className={`w-full py-5 rounded-xl font-bold text-[15px] flex items-center justify-center gap-3 transition-all duration-300 shadow-lg ${isProcessing || cartError || !checkoutPhone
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

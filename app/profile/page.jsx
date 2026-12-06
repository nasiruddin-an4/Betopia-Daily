'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Search,
  ChevronDown,
  MapPin,
  Banknote,
  ShoppingBag,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useUserStore } from '../../store/useUserStore';
import { useOrderStore } from '../../store/useOrderStore';
import { PICKUP_PAYMENT_LABEL } from '../../lib/order-fulfillment';
import OrderConfirmation from '../../components/OrderConfirmation';

function statusBadgeClass(status = '') {
  const s = status.toLowerCase();
  if (s === 'delivered' || s === 'done') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (s === 'rejected' || s === 'cancelled' || s === 'canceled') {
    return 'bg-red-50 text-red-600 border-red-200';
  }
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

export default function ProfilePage() {
  const { isAuthenticated, user } = useUserStore();
  const { orders, isLoading, fetchOrders } = useOrderStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOrders, setExpandedOrders] = useState(() => new Set());

  useEffect(() => {
    if (isAuthenticated && user?.email) {
      fetchOrders();
    }
  }, [isAuthenticated, user?.email, fetchOrders]);

  const toggleOrder = (orderId) => {
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredOrders = query
    ? orders.filter((order) => {
        const number = String(order.order_number || order.order_id || '').toLowerCase();
        const summary = String(order.product_summary || '').toLowerCase();
        const itemMatch = (order.items || []).some((item) =>
          String(item.product_name || '').toLowerCase().includes(query)
        );
        return number.includes(query) || summary.includes(query) || itemMatch;
      })
    : orders;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 sm:p-8">
        {/* Header & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Orders</h1>
            <p className="text-sm text-gray-500 mt-1">
              {isLoading && orders.length === 0
                ? 'Loading your orders...'
                : `${filteredOrders.length} ${filteredOrders.length === 1 ? 'order' : 'orders'}`}
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID or product..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-[#FA8B24] focus:ring-4 focus:ring-[#FA8B24]/10 outline-none transition-all"
            />
          </div>
          <button
            type="button"
            onClick={fetchOrders}
            disabled={isLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Content */}
        {isLoading && orders.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-gray-500">
            <Loader2 size={28} className="animate-spin text-[#FA8B24]" />
            <p className="text-sm font-medium">Loading your order list...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
              <Package size={30} />
            </div>
            <p className="text-base font-bold text-gray-800 mb-1">
              {query ? 'No matching orders found' : 'No orders yet'}
            </p>
            <p className="text-sm text-gray-500 mb-6">
              {query ? 'Try searching with a different order ID or product name.' : 'Orders you place will appear here.'}
            </p>
            {!query && (
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 bg-[#FA8B24] hover:bg-[#E87A13] text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors"
              >
                <ShoppingBag size={16} /> Browse Shop
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 mt-2">
            {filteredOrders.map((order) => {
              const orderKey = order.order_id || order.order_number;
              const isExpanded = expandedOrders.has(orderKey);
              const itemCount =
                order.items?.length
                  ? order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
                  : order.total_quantity || 0;
              const formattedDate = order.created_at
                ? new Date(order.created_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : '—';

              return (
                <div key={orderKey} className="py-4 sm:py-5">
                  <button
                    type="button"
                    onClick={() => toggleOrder(orderKey)}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl p-2 -m-2 hover:bg-gray-50/80 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div
                        className={`mt-0.5 sm:mt-0 p-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 transition-transform ${
                          isExpanded ? 'rotate-180 border-[#FA8B24]/40 text-[#FA8B24]' : ''
                        }`}
                      >
                        <ChevronDown size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-bold text-gray-900 text-sm sm:text-base">
                            {order.order_number || order.order_id}
                          </span>
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${statusBadgeClass(
                              order.status
                            )}`}
                          >
                            {order.erp_status === 'new' ? 'Awaiting confirmation' : order.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 truncate">
                          {formattedDate} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          {order.product_summary ? ` · ${order.product_summary}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 pl-9 sm:pl-0 shrink-0">
                      <span className="text-base font-bold text-gray-900 tabular-nums">
                        ৳ {Number(order.total_amount || 0).toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-[#FA8B24]">
                        {isExpanded ? 'Hide' : 'Details'}
                      </span>
                    </div>
                  </button>

                  <div className="mt-4">
                    <OrderConfirmation order={order} />
                  </div>

                  {isExpanded && (
                    <div className="mt-4 ml-2 sm:ml-9 rounded-xl bg-gray-50 border border-gray-200/80 p-4 sm:p-5 space-y-4">
                      {order.cancel_reason && (
                        <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                          Cancellation reason: {order.cancel_reason}
                        </p>
                      )}
                      {/* Items */}
                      {order.items?.length > 0 && (
                        <div className="space-y-2.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            Items Ordered
                          </p>
                          <div className="space-y-2">
                            {order.items.map((item, idx) => (
                              <div
                                key={`${item.variant_id || idx}`}
                                className="flex items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 p-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 p-1 shrink-0 flex items-center justify-center">
                                    <img
                                      src={item.product_image || '/placeholder.png'}
                                      alt={item.product_name || 'Product'}
                                      className="w-full h-full object-contain"
                                      onError={(e) => {
                                        e.currentTarget.style.visibility = 'hidden';
                                      }}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                      {item.product_name || 'Product'}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      Qty: {item.quantity} × ৳ {Number(item.price || 0).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-sm font-bold text-gray-900 shrink-0 tabular-nums">
                                  ৳ {Number(item.subtotal || item.quantity * item.price || 0).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Fulfillment & Payment */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200/70">
                        <div className="flex items-start gap-2.5 text-xs text-gray-600">
                          <MapPin size={15} className="text-[#FA8B24] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-gray-700">Pickup Point</p>
                            {order.pickup_points?.length ? (
                              <ul className="mt-0.5 space-y-1">
                                {order.pickup_points.map((point) => (
                                  <li key={point.code || point.name}>
                                    <span className="font-medium">{point.name}</span>
                                    {point.address && <span className="block text-gray-500">{point.address}</span>}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-gray-500 mt-0.5">{order.delivery_address || 'Pickup location unavailable'}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs text-gray-600">
                          <Banknote size={15} className="text-[#FA8B24] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-gray-700">Payment</p>
                            <p className="text-gray-500 mt-0.5">
                              {order.payment_method || PICKUP_PAYMENT_LABEL}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

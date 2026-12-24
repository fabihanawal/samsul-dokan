import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';
import { Order, OrderItem, OrderStatus } from '../types';
import { Category } from '../types';
import { ProductImage } from './ProductImage';

interface OrderHistoryProps {
  orders: Order[];
  onReorder: (items: OrderItem[]) => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onBackToStore: () => void;
}

const STATUS_META: Record<OrderStatus, { label: string; textClass: string }> = {
  Pending: { label: 'অপেক্ষমাণ', textClass: 'text-amber-700' },
  Processing: { label: 'প্রস্তুত হচ্ছে', textClass: 'text-sky-700' },
  Delivered: { label: 'ডেলিভারি সম্পন্ন', textClass: 'text-[#0F5C3F]' },
  Cancelled: { label: 'বাতিল', textClass: 'text-red-700' }
};

export const OrderHistory: React.FC<OrderHistoryProps> = ({
  orders,
  onReorder,
  onCancelOrder,
  onBackToStore
}) => {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await onCancelOrder(orderId);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={onBackToStore}
          className="text-sm font-medium text-[#4B5751] hover:text-[#0F5C3F] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <ArrowLeft size={16} />
          <span>কেনাকাটায় ফিরে যান</span>
        </button>

        <span className="text-xs text-[#6C7771] tabular-nums">
          মোট {orders.length}টি অর্ডার
        </span>
      </div>

      <section className="bg-white border border-[#E2E6E1] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[#E2E6E1]">
          <div className="w-10 h-10 rounded-xl bg-[#EBF4F0] text-[#0F5C3F] flex items-center justify-center shrink-0">
            <Package size={20} />
          </div>
          <div>
            <h2 className="font-display text-2xl text-[#141C18]">আমার অর্ডারসমূহ</h2>
            <p className="text-xs text-[#6C7771]">আপনার পূর্ববর্তী ও চলমান অর্ডারের তালিকা</p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <ShoppingBag size={36} strokeWidth={1.5} className="mx-auto text-[#6C7771]" />
            <h3 className="text-lg font-semibold text-[#141C18]">এখনও কোনো অর্ডার নেই</h3>
            <p className="text-sm text-[#6C7771] max-w-sm mx-auto">
              আপনার প্রথম বাজার অর্ডার করলেই এখানে সব আপডেট দেখতে পাবেন।
            </p>
            <button
              onClick={onBackToStore}
              className="bg-[#0F5C3F] hover:bg-[#0B4630] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors"
            >
              কেনাকাটা শুরু করুন
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E6E1]">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const status = STATUS_META[order.status] || STATUS_META.Pending;
              const formattedDate = new Date(order.date).toLocaleDateString('bn-BD', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              });

              return (
                <div key={order.id} className="py-4 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 hover:bg-[#F8F9F7] px-2 -mx-2 rounded-xl transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono-tabular font-semibold text-[#141C18]">
                          #{order.id.slice(-6).toUpperCase()}
                        </span>
                        <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                        <span className={`font-semibold ${status.textClass}`}>{status.label}</span>
                        <span aria-hidden="true" className="text-[#C5CCC3]">·</span>
                        <span className="text-[#6C7771] text-xs">{formattedDate}</span>
                      </div>
                      <p className="text-xs text-[#6C7771] tabular-nums">
                        {order.items.length}টি আইটেম · ক্যাশ অন ডেলিভারি
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="font-mono-tabular text-base font-semibold text-[#141C18]">
                        ৳{order.total}
                      </span>
                      <span className="text-[#6C7771]">
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 p-5 rounded-xl bg-[#F8F9F7] border border-[#E2E6E1] space-y-5 animate-fade-in">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#4B5751]">
                        <div className="space-y-1">
                          <p className="font-semibold text-[#141C18] flex items-center gap-1.5">
                            <MapPin size={14} className="text-[#0F5C3F]" /> ডেলিভারি ঠিকানা
                          </p>
                          <p>{order.address}</p>
                          <p className="tabular-nums text-[#6C7771]">ফোন: {order.phone}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#141C18]">বিল বিবরণী</p>
                          <p className="tabular-nums">সাবটোটাল: ৳{order.subtotal} · ডেলিভারি: {order.deliveryFee === 0 ? 'ফ্রি' : `৳${order.deliveryFee}`}</p>
                          {order.discount > 0 && (
                            <p className="text-[#0F5C3F] tabular-nums">
                              কুপন ছাড় ({order.couponCode || 'ডিসকাউন্ট'}): -৳{order.discount}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="divide-y divide-[#E2E6E1] border-t border-b border-[#E2E6E1]">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E2E6E1] shrink-0">
                                <ProductImage
                                  src={item.image}
                                  alt={item.name}
                                  category={Category.ALL}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-[#141C18] truncate">{item.name}</p>
                                <p className="text-xs text-[#6C7771] tabular-nums">
                                  ৳{item.price} × {item.quantity} {item.unit}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono-tabular font-semibold text-[#141C18] shrink-0">
                              ৳{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-3">
                        {order.status === 'Pending' && (
                          <button
                            disabled={cancellingId === order.id}
                            onClick={() => handleCancel(order.id)}
                            className="px-4 py-2 rounded-lg text-xs font-semibold text-red-700 border border-red-200 bg-white hover:bg-red-50 transition-colors disabled:opacity-50"
                          >
                            {cancellingId === order.id ? 'বাতিল হচ্ছে...' : 'অর্ডার বাতিল করুন'}
                          </button>
                        )}
                        <button
                          onClick={() => onReorder(order.items)}
                          className="bg-[#0F5C3F] hover:bg-[#0B4630] text-white px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RefreshCw size={14} />
                          <span>পুনরায় কার্টে যোগ করুন</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

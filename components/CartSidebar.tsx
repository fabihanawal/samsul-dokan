import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag, Truck, AlertCircle } from 'lucide-react';
import { CartItem, Coupon } from '../types';
import { ProductImage } from './ProductImage';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  updateQuantity: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  onCheckout: () => void;
  coupons?: Coupon[];
  appliedCoupon?: Coupon | null;
  setAppliedCoupon?: (coupon: Coupon | null) => void;
  deliveryFee?: number;
  freeDeliveryMin?: number;
}

const CartSidebar: React.FC<CartSidebarProps> = ({
  isOpen,
  onClose,
  cart,
  updateQuantity,
  removeFromCart,
  onCheckout,
  coupons = [],
  appliedCoupon = null,
  setAppliedCoupon,
  deliveryFee = 30,
  freeDeliveryMin = 1000
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const remainingForFreeDelivery = Math.max(0, freeDeliveryMin - subtotal);
  const freeDeliveryProgress = freeDeliveryMin > 0 ? Math.min(100, (subtotal / freeDeliveryMin) * 100) : 100;
  const actualDeliveryFee = subtotal === 0 ? 0 : subtotal >= freeDeliveryMin ? 0 : deliveryFee;

  let discountAmount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minOrderAmount) {
    discountAmount =
      appliedCoupon.discountType === 'PERCENTAGE'
        ? Math.round((subtotal * appliedCoupon.discountValue) / 100)
        : appliedCoupon.discountValue;
  }

  const grandTotal = Math.max(0, subtotal - discountAmount + actualDeliveryFee);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const found = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!found) {
      setCouponError('কুপন কোডটি সঠিক নয় বা মেয়াদোত্তীর্ণ।');
      return;
    }
    if (subtotal < found.minOrderAmount) {
      setCouponError(`এই কুপনের জন্য ন্যূনতম ৳${found.minOrderAmount} টাকার কেনাকাটা প্রয়োজন।`);
      return;
    }
    if (setAppliedCoupon) {
      setAppliedCoupon(found);
      setCouponInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-[#141C18]/40 backdrop-blur-sm" onClick={onClose} />

      <aside className="absolute right-0 top-0 h-full w-full max-w-md bg-white border-l border-[#E2E6E1] flex flex-col animate-fade-in">
        <div className="px-6 py-5 border-b border-[#E2E6E1] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-[#0F5C3F]" />
            <h2 className="font-display text-xl text-[#141C18]">
              আপনার ব্যাগ <span className="text-[#6C7771] font-sans text-sm tabular-nums">({cart.length})</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#6C7771] hover:text-[#141C18] hover:bg-[#F1F3EF] rounded-lg transition-colors"
            aria-label="বন্ধ করুন"
          >
            <X size={20} />
          </button>
        </div>

        {cart.length > 0 && freeDeliveryMin > 0 && (
          <div className="px-6 py-3 bg-[#F8F9F7] border-b border-[#E2E6E1] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-[#141C18] font-medium">
                <Truck size={14} className="text-[#0F5C3F]" />
                {remainingForFreeDelivery === 0
                  ? 'আপনি ফ্রি ডেলিভারি পাচ্ছেন'
                  : `আর ৳${remainingForFreeDelivery} যোগ করলেই ফ্রি ডেলিভারি`}
              </span>
              <span className="font-mono-tabular text-[#6C7771]">{Math.round(freeDeliveryProgress)}%</span>
            </div>
            <div className="w-full h-1.5 bg-[#E2E6E1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F5C3F] transition-all duration-300"
                style={{ width: `${freeDeliveryProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 divide-y divide-[#E2E6E1] no-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag size={42} strokeWidth={1.3} className="text-[#6C7771] mb-3" />
              <p className="text-base font-medium text-[#141C18]">আপনার ব্যাগ এখন খালি</p>
              <p className="text-xs text-[#6C7771] mt-1 mb-5">পছন্দের তাজা পণ্য ব্যাগে যোগ করুন।</p>
              <button
                onClick={onClose}
                className="text-sm font-semibold text-[#0F5C3F] hover:underline"
              >
                পণ্য দেখুন
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="py-4 flex gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#E2E6E1] shrink-0">
                  <ProductImage
                    src={item.product.image}
                    alt={item.product.name}
                    category={item.product.category}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-[#141C18] leading-snug line-clamp-1">
                      {item.product.name}
                    </h4>
                    <p className="text-xs text-[#6C7771] mt-0.5 tabular-nums">
                      ৳{item.product.price} / {item.product.unit}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E2E6E1] rounded-lg bg-[#F8F9F7]">
                      <button
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="p-1.5 text-[#4B5751] hover:text-[#141C18] transition-colors"
                        aria-label="কমান"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold font-mono-tabular text-[#141C18]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="p-1.5 text-[#4B5751] hover:text-[#141C18] transition-colors"
                        aria-label="বাড়ান"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-sm font-semibold text-[#141C18]">
                        ৳{item.product.price * item.quantity}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="text-[#6C7771] hover:text-red-700 transition-colors"
                        aria-label="মুছুন"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E2E6E1] bg-[#F8F9F7] space-y-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between text-xs py-2.5 px-3 rounded-lg bg-[#EBF4F0] text-[#0F5C3F]">
                <span className="font-semibold tabular-nums">
                  কুপন <span className="font-mono-tabular">{appliedCoupon.code}</span> · ছাড় -৳{discountAmount}
                </span>
                <button
                  onClick={() => setAppliedCoupon && setAppliedCoupon(null)}
                  className="text-red-700 hover:underline font-medium"
                >
                  মুছুন
                </button>
              </div>
            ) : (
              <div>
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6C7771]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="কুপন কোড (SAMSUL50)"
                      className="w-full h-10 pl-8 pr-3 text-xs uppercase bg-white border border-[#E2E6E1] focus:border-[#0F5C3F] rounded-lg outline-none font-mono-tabular"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 bg-[#141C18] hover:bg-[#0F5C3F] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    প্রয়োগ
                  </button>
                </form>
                {couponError && (
                  <p className="text-xs text-red-700 mt-1.5 flex items-center gap-1">
                    <AlertCircle size={13} /> {couponError}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5 text-sm text-[#4B5751]">
              <div className="flex justify-between">
                <span>পণ্যের মূল্য</span>
                <span className="font-mono-tabular text-[#141C18]">৳{subtotal}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#0F5C3F]">
                  <span>কুপন ছাড়</span>
                  <span className="font-mono-tabular">-৳{discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>ডেলিভারি চার্জ</span>
                <span className="font-mono-tabular text-[#141C18]">
                  {actualDeliveryFee === 0 ? 'ফ্রি' : `৳${actualDeliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-[#E2E6E1] text-[#141C18]">
                <span className="font-semibold">সর্বমোট</span>
                <span className="font-mono-tabular text-2xl font-semibold">৳{grandTotal}</span>
              </div>
            </div>

            <button
              onClick={onCheckout}
              className="w-full h-12 bg-[#0F5C3F] hover:bg-[#0B4630] text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <span>চেকআউট করুন</span>
              <ArrowRight size={17} />
            </button>
            <p className="text-center text-xs text-[#6C7771]">
              ক্যাশ অন ডেলিভারি · পণ্য হাতে পেয়ে মূল্য পরিশোধ
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartSidebar;


import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingCart, ArrowRight, Tag, Truck, CheckCircle2, AlertCircle } from 'lucide-react';
import { CartItem, Coupon } from '../types';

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

  const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  // Free delivery calculation
  const remainingForFreeDelivery = Math.max(0, freeDeliveryMin - subtotal);
  const freeDeliveryProgress = Math.min(100, (subtotal / freeDeliveryMin) * 100);
  const actualDeliveryFee = subtotal >= freeDeliveryMin ? 0 : deliveryFee;

  // Coupon discount calculation
  let discountAmount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minOrderAmount) {
    if (appliedCoupon.discountType === 'PERCENTAGE') {
      discountAmount = Math.round((subtotal * appliedCoupon.discountValue) / 100);
    } else {
      discountAmount = appliedCoupon.discountValue;
    }
  }

  const grandTotal = Math.max(0, subtotal - discountAmount + actualDeliveryFee);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const found = coupons.find(c => c.code.toUpperCase() === code && c.isActive);
    if (!found) {
      setCouponError('অবৈধ বা মেয়াদোত্তীর্ণ কুপন কোড!');
      return;
    }

    if (subtotal < found.minOrderAmount) {
      setCouponError(`এই কুপনটি ব্যবহার করতে ন্যূনতম ৳${found.minOrderAmount} টাকার কেনাকাটা করুন!`);
      return;
    }

    if (setAppliedCoupon) {
      setAppliedCoupon(found);
      setCouponInput('');
      setCouponError('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-fade-in translate-x-0 transition-transform">
        <div className="p-6 border-b flex justify-between items-center bg-emerald-50">
          <div className="flex items-center gap-3">
            <ShoppingCart className="text-emerald-700" size={24} />
            <h2 className="text-xl font-bold text-emerald-900">আপনার ব্যাগ ({cart.length})</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full transition text-emerald-800">
            <X size={24} />
          </button>
        </div>

        {/* Free Delivery Bar */}
        {cart.length > 0 && (
          <div className="bg-emerald-900 text-white p-3 px-6 text-xs font-medium flex flex-col gap-1.5 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold">
                <Truck size={15} className="text-emerald-400" />
                {remainingForFreeDelivery === 0 ? (
                  <span className="text-emerald-300">অভিনন্দন! আপনি ফ্রি ডেলিভারি পাচ্ছেন! 🎉</span>
                ) : (
                  <span>আর ৳{remainingForFreeDelivery} টাকার কেনাকাটায় ফ্রি ডেলিভারি!</span>
                )}
              </span>
              <span className="font-mono text-[10px] text-emerald-300 font-bold">{Math.round(freeDeliveryProgress)}%</span>
            </div>
            <div className="w-full bg-emerald-950 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-emerald-400 h-full transition-all duration-500 rounded-full" 
                style={{ width: `${freeDeliveryProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-grow overflow-y-auto p-4 space-y-4 no-scrollbar">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <ShoppingCart size={80} strokeWidth={1} />
              <p className="mt-4 text-lg font-medium">আপনার ব্যাগ এখন খালি!</p>
              <button onClick={onClose} className="mt-4 text-emerald-600 font-bold underline">বাজার করতে যান</button>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product.id} className="flex gap-4 p-3 bg-white rounded-xl border border-gray-100 shadow-sm hover:border-emerald-100 transition">
                <img src={item.product.image} alt={item.product.name} className="w-20 h-20 object-cover rounded-lg bg-gray-50" />
                <div className="flex-grow">
                  <h4 className="font-bold text-gray-800 leading-tight">{item.product.name}</h4>
                  <p className="text-xs text-gray-400 mt-1">প্রতি {item.product.unit} ৳ {item.product.price}</p>
                  
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg border">
                      <button onClick={() => updateQuantity(item.product.id, -1)} className="p-1 hover:bg-emerald-100 rounded transition"><Minus size={14} /></button>
                      <span className="w-6 text-center font-bold text-emerald-800">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.product.id, 1)} className="p-1 hover:bg-emerald-100 rounded transition"><Plus size={14} /></button>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-bold text-emerald-700">৳ {item.product.price * item.quantity}</span>
                      <button onClick={() => removeFromCart(item.product.id)} className="text-red-400 hover:text-red-600 transition">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t bg-gray-50 shadow-inner space-y-3">
            {/* Coupon input */}
            <div className="bg-white p-3 rounded-2xl border border-gray-200">
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-emerald-50 p-2.5 px-3 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    কুপন: <span className="font-mono bg-emerald-200 px-2 py-0.5 rounded text-emerald-900">{appliedCoupon.code}</span> (ছাড় -৳{discountAmount})
                  </div>
                  <button 
                    onClick={() => setAppliedCoupon && setAppliedCoupon(null)}
                    className="text-xs font-bold text-red-500 hover:underline ml-2"
                  >
                    মুছুন
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-grow">
                    <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input 
                      type="text" 
                      value={couponInput}
                      onChange={e => setCouponInput(e.target.value)}
                      placeholder="কুপন কোড (যেমন: SAMSUL50)"
                      className="w-full pl-8 pr-3 py-2 text-xs font-bold uppercase rounded-xl border border-gray-200 focus:border-emerald-500 outline-none bg-gray-50"
                    />
                  </div>
                  <button 
                    type="submit" 
                    className="bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-emerald-800 transition"
                  >
                    প্রয়োগ
                  </button>
                </form>
              )}
              {couponError && (
                <p className="text-[10px] font-bold text-red-500 mt-1.5 flex items-center gap-1">
                  <AlertCircle size={12} /> {couponError}
                </p>
              )}
            </div>

            {/* Calculations breakdown */}
            <div className="space-y-1.5 text-xs text-gray-600 font-medium px-1">
              <div className="flex justify-between">
                <span>পণ্যগুলোর মোট মূল্য:</span>
                <span className="font-bold text-gray-800">৳ {subtotal}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>কুপন ডিসকাউন্ট:</span>
                  <span>- ৳ {discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>ডেলিভারি চার্জ:</span>
                <span className="font-bold text-gray-800">
                  {actualDeliveryFee === 0 ? <span className="text-emerald-600 font-black">ফ্রি (০৳)</span> : `৳ ${actualDeliveryFee}`}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-gray-800 font-black text-sm">সর্বমোট প্রদেয়:</span>
              <span className="text-2xl font-black text-emerald-800">৳ {grandTotal}</span>
            </div>

            <button 
              onClick={onCheckout}
              className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-emerald-700 transition flex items-center justify-center gap-3 shadow-lg shadow-emerald-200 active:scale-95"
            >
              চেকআউট করুন <ArrowRight size={20} />
            </button>
            <p className="text-center text-[10px] text-gray-400 mt-2">
              * ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে পেমেন্ট করবেন)
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartSidebar;

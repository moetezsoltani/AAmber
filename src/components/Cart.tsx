import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, Tag, Shield, Clock, ShoppingBag } from 'lucide-react';
import { CartItem, Coupon } from '../types';

interface CartProps {
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClose: () => void;
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onCheckout: () => void;
  freeShippingThreshold?: number;
  defaultShippingFee?: number;
  taxRate?: number;
}

export default function Cart({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClose,
  coupons,
  appliedCoupon,
  onApplyCoupon,
  onCheckout,
  freeShippingThreshold = 150,
  defaultShippingFee = 15.00,
  taxRate = 19
}: CartProps) {
  
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Calculate Subtotals
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  
  // Shipping Fee
  const shippingFee = subtotal === 0 ? 0 : subtotal >= freeShippingThreshold ? 0 : defaultShippingFee;

  // Discount Calculation
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percent') {
      discountAmount = parseFloat((subtotal * (appliedCoupon.discountValue / 100)).toFixed(2));
    } else {
      discountAmount = appliedCoupon.discountValue;
    }
    // Prevent discount exceeding subtotal
    discountAmount = Math.min(subtotal, discountAmount);
  }

  // Tax ratio
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxPct = taxRate / 100;
  const taxAmount = parseFloat((taxableAmount * taxPct).toFixed(2));

  // Final Total
  const total = parseFloat((taxableAmount + shippingFee + taxAmount).toFixed(2));

  // Apply Coupon Action
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');

    if (!couponInput.trim()) return;

    const found = coupons.find(c => c.code.toUpperCase() === couponInput.trim().toUpperCase());
    
    if (!found) {
      setCouponError('Invalid coupon code. Try TECH10 or Welcome5.');
      return;
    }

    if (!found.isActive) {
      setCouponError('This coupon has expired.');
      return;
    }

    if (subtotal < found.minPurchase) {
      setCouponError(`Minimum purchase of TND ${found.minPurchase} required for this coupon.`);
      return;
    }

    onApplyCoupon(found);
    setCouponSuccess(`Coupon ${found.code} applied successfully!`);
    setCouponInput('');
  };

  const handleRemoveCoupon = () => {
    onApplyCoupon(null);
    setCouponSuccess('');
    setCouponError('');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#060b08] text-gray-900 dark:text-[#F8FAFC] transition-colors duration-300 text-left" id="cart-drawer">
      
      {/* Drawer Header */}
      <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100 dark:border-gray-800/80">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-blue-500" />
          <h2 className="text-lg font-sans font-extrabold tracking-tight">Shopping Basket</h2>
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
            {cartItems.length} items
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800/80 text-gray-400 hover:text-gray-900 transition-colors cursor-pointer"
          id="close-cart-drawer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Cart Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4" id="cart-items-container">
        {cartItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4" id="empty-cart-stage">
            <div className="p-4 bg-gray-100 dark:bg-gray-900 rounded-full text-gray-400 dark:text-gray-600">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-base text-gray-700 dark:text-gray-300">Your Basket is Empty</h3>
              <p className="text-xs text-gray-400 mt-1 max-w-xs">
                Explore our catalog of custom gaming gears, PC components, and adapters to upgrade your build.
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-xs font-semibold px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/10 cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-4" id="itemized-cart-list">
            {cartItems.map((item) => (
              <div 
                key={item.product.id}
                className="flex p-4 rounded-2xl border border-gray-100 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] relative group"
                id={`cart-row-${item.product.id}`}
              >
                {/* Trash Trigger */}
                <button
                  onClick={() => onRemoveItem(item.product.id)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors"
                  id={`remove-item-${item.product.id}`}
                  title="Remove from basket"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                {/* Product Thumbnail */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0 border border-gray-100 dark:border-gray-800/50">
                  <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" />
                </div>

                <div className="ml-4 flex-1 min-w-0 pr-6">
                  <span className="text-[9px] font-mono tracking-wider text-blue-500 uppercase">{item.product.brand}</span>
                  <h4 className="font-sans font-bold text-xs sm:text-sm text-gray-900 dark:text-[#F8FAFC] truncate">
                    {item.product.name}
                  </h4>
                  <p className="text-xs font-mono font-bold text-gray-900 dark:text-gray-300 mt-1">
                    TND {item.product.price.toFixed(2)}
                  </p>

                  {/* Quantity adjustments */}
                  <div className="flex items-center mt-3 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden w-24 h-8 bg-white dark:bg-[#060b08]">
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, Math.max(1, item.quantity - 1))}
                      className="px-2.5 py-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition-all"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="flex-1 text-center text-xs font-mono font-semibold text-gray-800 dark:text-gray-100">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQuantity(item.product.id, Math.min(item.product.stock, item.quantity + 1))}
                      className="px-2.5 py-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition-all"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Summary calculations area */}
      {cartItems.length > 0 && (
        <div className="p-6 pb-10 sm:pb-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#0e1712]/40 space-y-4" id="cart-summary-section">
          
          {/* Coupon inputs form */}
          {appliedCoupon ? (
            <div className="flex items-center justify-between p-3 bg-green-500/10 border border-green-500/20 text-green-500 rounded-xl text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <Tag className="h-4 w-4" />
                <span>Coupon Applied: {appliedCoupon.code} (-TND {discountAmount})</span>
              </div>
              <button onClick={handleRemoveCoupon} className="text-red-500 hover:underline">Remove</button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter Coupon (e.g. TECH10)"
                className="flex-1 px-3 py-2 text-xs border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-[#060b08] text-gray-900 dark:text-[#F8FAFC] placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#0e1712] dark:bg-blue-600 dark:hover:bg-blue-500 border border-gray-800 dark:border-blue-500 text-white rounded-xl hover:bg-black transition-all cursor-pointer shrink-0"
              >
                Apply
              </button>
            </form>
          )}

          {couponError && <p className="text-[10px] text-red-500 font-semibold pl-1">{couponError}</p>}
          {couponSuccess && <p className="text-[10px] text-green-500 font-semibold pl-1">{couponSuccess}</p>}

          {/* Subtotal metrics */}
          <div className="space-y-2 border-b border-gray-100 dark:border-gray-800/80 pb-3 text-xs" id="summary-metrics">
            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Basket Subtotal</span>
              <span className="font-mono text-gray-900 dark:text-white">TND {subtotal.toFixed(2)}</span>
            </div>
            
            {appliedCoupon && (
              <div className="flex justify-between text-green-500">
                <span>Coupon Discount</span>
                <span className="font-mono">-TND {discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Estimated Shipping</span>
              <span className="font-mono text-gray-900 dark:text-white">
                {shippingFee === 0 ? 'FREE' : `TND ${shippingFee.toFixed(2)}`}
              </span>
            </div>

            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Standard VAT ({taxRate}%)</span>
              <span className="font-mono text-gray-900 dark:text-white">TND {taxAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Checkout grand total */}
          <div className="flex justify-between items-end pb-2">
            <span className="text-sm font-semibold">Total Amount</span>
            <div className="text-right">
              <span className="text-xl font-sans font-extrabold text-blue-600 dark:text-cyan-400">
                TND {total.toFixed(2)}
              </span>
              <p className="text-[9px] text-gray-400 font-mono mt-0.5">VAT included where applicable</p>
            </div>
          </div>

          {/* Badges of trust */}
          <div className="flex justify-center gap-4 text-[10px] text-gray-400 font-mono py-1">
            <div className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-green-500" />
              <span>Secure Gateway</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              <span>Est. Delivery: {cartItems[0]?.product.deliveryEstimate || '2 Days'}</span>
            </div>
          </div>

          {/* Action trigger button */}
          <button
            onClick={onCheckout}
            className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-xl shadow-blue-500/20 hover:shadow-2xl transition-all cursor-pointer"
            id="proceed-checkout-btn"
          >
            <span>Proceed to Checkout</span>
          </button>
        </div>
      )}

    </div>
  );
}

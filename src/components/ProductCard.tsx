import React from 'react';
import { Star, ShoppingCart, Heart, Shield, Clock, Zap } from 'lucide-react';
import { Product } from '../types';
import { translations } from '../data/translations';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product) => void;
  onViewDetails: (product: Product) => void;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  language?: 'en' | 'ar';
}

export default function ProductCard({
  product,
  onAddToCart,
  onBuyNow,
  onViewDetails,
  isFavorite,
  onToggleFavorite,
  language = 'en'
}: ProductCardProps) {
  const t = translations[language];
  
  // Calculate discount percentage
  const discountPercent = product.oldPrice 
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <div 
      className="group relative flex flex-col rounded-2xl border border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/5 hover:-translate-y-1 text-left"
      id={`product-card-${product.id}`}
    >
      {/* Badges and Favorite Button Overlays */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5" id={`badges-${product.id}`}>
        {product.isDiscounted && discountPercent > 0 && (
          <span className="text-[10px] font-extrabold font-sans bg-red-500 text-white px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider animate-pulse">
            {language === 'ar' ? `خصم -${discountPercent}%` : `-${discountPercent}% OFF`}
          </span>
        )}
        {product.isBackInStock && (
          <span className="text-[10px] font-extrabold font-sans bg-[#84cc16] text-white px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider">
            {language === 'ar' ? 'عادت للمخزن' : 'BACK IN STOCK'}
          </span>
        )}
        {product.stock <= 3 && product.stock > 0 && (
          <span className="text-[10px] font-extrabold font-sans bg-[#F59E0B] text-white px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider">
            {language === 'ar' ? `متبقي ${product.stock} فقط` : `ONLY ${product.stock} LEFT`}
          </span>
        )}
        {product.stock === 0 && (
          <span className="text-[10px] font-extrabold font-sans bg-gray-600 text-white px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider">
            {t.outOfStock}
          </span>
        )}
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(product);
        }}
        className="absolute top-3 right-3 z-10 p-2 rounded-full backdrop-blur-md bg-white/70 dark:bg-black/40 hover:bg-white dark:hover:bg-black/60 shadow-md text-gray-400 hover:text-red-500 dark:text-gray-300 transition-colors cursor-pointer"
        id={`fav-btn-${product.id}`}
        title={isFavorite ? (language === 'ar' ? 'إزالة من قائمة الأمنيات' : 'Remove from Wishlist') : (language === 'ar' ? 'حفظ في قائمة الأمنيات' : 'Save to Wishlist')}
      >
        <Heart className={`h-4 w-4 transition-transform active:scale-125 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
      </button>

      {/* Product Image Stage */}
      <div 
        onClick={() => onViewDetails(product)}
        className="h-48 overflow-hidden bg-gray-100 dark:bg-gray-900/60 flex items-center justify-center cursor-pointer relative"
        id={`img-container-${product.id}`}
      >
        <img
          src={product.images[0]}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 scale-100 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none"></div>
      </div>

      {/* Details Area */}
      <div className="p-4 flex flex-col flex-1" id={`details-area-${product.id}`}>
        
        {/* Brand name */}
        <span className="text-[10px] font-mono tracking-widest text-blue-500 dark:text-cyan-400 uppercase">
          {product.brand}
        </span>

        {/* Product Title */}
        <h3 
          onClick={() => onViewDetails(product)}
          className="font-sans font-bold text-gray-900 dark:text-[#F8FAFC] text-sm sm:text-base tracking-tight mt-1 mb-2 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer transition-colors line-clamp-1"
          title={product.name}
        >
          {product.name}
        </h3>

        {/* Ratings and reviews */}
        <div className="flex items-center gap-1.5 mb-2.5" id={`ratings-${product.id}`}>
          <div className="flex items-center text-yellow-500">
            <Star className="h-3.5 w-3.5 fill-yellow-500" />
          </div>
          <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{product.rating}</span>
          <span className="text-xs text-gray-400">({product.reviewsCount} {t.reviewsCount})</span>
        </div>

        {/* Dynamic Specifications Preview */}
        <div className="mb-3.5 bg-gray-50 dark:bg-gray-900/30 p-2.5 rounded-xl border border-gray-100 dark:border-gray-800/40" id={`specs-preview-${product.id}`}>
          <ul className="text-[11px] font-mono text-gray-500 dark:text-gray-400 space-y-1 text-left">
            {Object.entries(product.specifications).slice(0, 3).map(([key, value]) => (
              <li key={key} className="truncate">
                <span className="font-semibold text-gray-600 dark:text-gray-300">
                  {key}:
                </span> {value}
              </li>
            ))}
          </ul>
        </div>

        {/* Pricing, delivery and stock info */}
        <div className="mt-auto pt-2 flex flex-col gap-1.5" id={`pricing-block-${product.id}`}>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-sans font-extrabold text-blue-600 dark:text-cyan-400">
              {language === 'ar' ? `${product.price.toFixed(2)} د.ت` : `TND ${product.price.toFixed(2)}`}
            </span>
            {product.oldPrice && (
              <span className="text-xs text-gray-400 line-through">
                {language === 'ar' ? `${product.oldPrice.toFixed(2)} د.ت` : `TND ${product.oldPrice.toFixed(2)}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-[11px] text-gray-400 font-mono mt-1">
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-blue-500" />
              <span>
                {language === 'ar' 
                  ? product.deliveryEstimate.replace('Express Delivery', 'شحن سريع').replace('Within 24 Hours', 'خلال 24 ساعة').replace('2-3 Days Shipping', 'شحن خلال 2-3 أيام')
                  : product.deliveryEstimate}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-green-500" />
              <span>
                {language === 'ar'
                  ? product.warranty.replace('Warranty', 'ضمان').replace('1 Year', 'سنة واحدة').replace('2 Years', 'سنتين').replace('Official', 'رسمي')
                  : product.warranty}
              </span>
            </div>
          </div>
        </div>

        {/* Actions button group */}
        <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800/60" id={`btn-group-${product.id}`}>
          <button
            disabled={product.stock === 0}
            onClick={() => onAddToCart(product, 1)}
            className={`flex items-center justify-center gap-1 py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
              product.stock === 0
                ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 border-transparent cursor-not-allowed'
                : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/80'
            }`}
            id={`add-to-cart-btn-${product.id}`}
          >
            <ShoppingCart className="h-3 w-3" />
            <span>{t.addToCart}</span>
          </button>
          
          <button
            disabled={product.stock === 0}
            onClick={() => onBuyNow(product)}
            className={`flex items-center justify-center gap-1 py-2 px-3 text-xs font-semibold rounded-lg text-white transition-all cursor-pointer ${
              product.stock === 0
                ? 'bg-gray-400 dark:bg-gray-800 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/10 hover:shadow-lg'
            }`}
            id={`buy-now-btn-${product.id}`}
          >
            <Zap className="h-3 w-3 fill-white" />
            <span>{t.buyNow}</span>
          </button>
        </div>

      </div>
    </div>
  );
}

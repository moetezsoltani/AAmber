import React from 'react';
import { 
  Home, Grid, ShoppingCart, ShieldAlert, User, Compass, 
  TrendingUp, Package, Globe 
} from 'lucide-react';
import { translations } from '../data/translations';

interface BottomNavProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  cartCount: number;
  currentView: 'customer' | 'admin';
  onOpenCart: () => void;
  language: 'en' | 'ar';
  onViewToggle?: (view: 'customer' | 'admin') => void;
  adminTab?: 'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize';
  setAdminTab?: (tab: 'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize') => void;
  isAdmin?: boolean;
}

export default function BottomNav({
  currentTab,
  setCurrentTab,
  cartCount,
  currentView,
  onOpenCart,
  language,
  onViewToggle,
  adminTab = 'analytics',
  setAdminTab,
  isAdmin = false
}: BottomNavProps) {
  const t = translations[language];

  // Helper to check if is RTL
  const isRtl = language === 'ar';

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-[#060b08] border-t border-gray-200 dark:border-gray-800 py-2 px-4 sm:px-6 flex justify-between items-center backdrop-blur-md bg-opacity-95 dark:bg-opacity-95 shadow-2xl transition-colors duration-300">
      
      {currentView === 'customer' ? (
        // CUSTOMER SHOP TAB ROW
        <>
          <button
            onClick={() => {
              setCurrentTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              currentTab === 'home' 
                ? 'text-blue-600 dark:text-cyan-400 font-semibold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
            id="btn-mobile-home"
          >
            <Home className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">{t.navHome}</span>
          </button>

          <button
            onClick={() => {
              setCurrentTab('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              currentTab === 'categories' 
                ? 'text-blue-600 dark:text-cyan-400 font-semibold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
            id="btn-mobile-categories"
          >
            <Grid className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">{t.navCategories}</span>
          </button>

          <button
            onClick={onOpenCart}
            className="flex flex-col items-center gap-0.5 flex-1 cursor-pointer relative text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            id="btn-mobile-cart"
          >
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-600 text-white font-bold text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center animate-pulse">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="text-[9px] sm:text-[10px] tracking-tight">{t.navCart}</span>
          </button>

          <button
            onClick={() => {
              setCurrentTab('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              currentTab === 'profile' 
                ? 'text-blue-600 dark:text-cyan-400 font-semibold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
            id="btn-mobile-profile"
          >
            <User className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">{t.navProfile}</span>
          </button>

          {/* Return to Admin Console (only when an admin is browsing the shop) */}
          {isAdmin && (
            <button
              onClick={() => onViewToggle?.('admin')}
              className="flex flex-col items-center gap-0.5 flex-1 cursor-pointer text-blue-600 dark:text-cyan-400 hover:text-blue-700 dark:hover:text-cyan-300 transition-colors"
              id="btn-mobile-enter-admin"
            >
              <ShieldAlert className="h-5 w-5" />
              <span className="text-[9px] sm:text-[10px] tracking-tight">{isRtl ? 'الإدارة' : 'Admin'}</span>
            </button>
          )}
        </>
      ) : (
        // ADMIN CONSOLE TAB ROW
        <>
          <button
            onClick={() => setAdminTab?.('analytics')}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              adminTab === 'analytics' 
                ? 'text-cyan-400 font-bold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-white'
            }`}
            id="btn-mobile-admin-charts"
          >
            <TrendingUp className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">
              {isRtl ? 'الإحصائيات' : 'Metrics'}
            </span>
          </button>

          <button
            onClick={() => setAdminTab?.('products')}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              adminTab === 'products' 
                ? 'text-cyan-400 font-bold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-white'
            }`}
            id="btn-mobile-admin-products"
          >
            <Package className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">
              {isRtl ? 'المنتجات' : 'Products'}
            </span>
          </button>

          <button
            onClick={() => setAdminTab?.('orders')}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              adminTab === 'orders' 
                ? 'text-cyan-400 font-bold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-white'
            }`}
            id="btn-mobile-admin-orders"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">
              {isRtl ? 'الطلبات' : 'Orders'}
            </span>
          </button>

          <button
            onClick={() => setAdminTab?.('customize')}
            className={`flex flex-col items-center gap-0.5 flex-1 cursor-pointer transition-colors ${
              adminTab === 'customize' 
                ? 'text-cyan-400 font-bold' 
                : 'text-gray-500 dark:text-gray-400 hover:text-white'
            }`}
            id="btn-mobile-admin-customize"
          >
            <Globe className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">
              {isRtl ? 'الموقع' : 'Site Settings'}
            </span>
          </button>

          <button
            onClick={() => onViewToggle?.('customer')}
            className="flex flex-col items-center gap-0.5 flex-1 cursor-pointer text-blue-500 dark:text-blue-400 hover:text-white transition-colors"
            id="btn-mobile-admin-exit"
            title="Exit to Customer Shop"
          >
            <User className="h-5 w-5" />
            <span className="text-[9px] sm:text-[10px] tracking-tight">
              {isRtl ? 'المتجر' : 'Shop'}
            </span>
          </button>
        </>
      )}

    </div>
  );
}

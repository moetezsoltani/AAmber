import React, { useState } from 'react';
import { Search, ShoppingCart, Heart, Sun, Moon, ShieldAlert, User, X, LogOut } from 'lucide-react';
import { translations } from '../data/translations';

interface NavbarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  cartCount: number;
  wishlistCount: number;
  isDarkMode: boolean;
  toggleTheme: () => void;
  currentView: 'customer' | 'admin';
  setCurrentView: (view: 'customer' | 'admin') => void;
  onNavigate: (view: string) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  isPWAInstallable?: boolean;
  onInstallPWA?: () => void;
  language: 'en' | 'ar';
  onLanguageToggle: () => void;
  activeCustomerName?: string;
  isAdmin?: boolean;
  onAdminLogout?: () => void;
}

export default function Navbar({
  searchTerm,
  setSearchTerm,
  cartCount,
  wishlistCount,
  isDarkMode,
  toggleTheme,
  currentView,
  setCurrentView,
  onNavigate,
  onOpenCart,
  onOpenWishlist,
  isPWAInstallable = false,
  onInstallPWA,
  language,
  onLanguageToggle,
  activeCustomerName = 'Saber',
  isAdmin = false,
  onAdminLogout
}: NavbarProps) {
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const t = translations[language];

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-opacity-70 border-b border-gray-200 dark:border-gray-800 transition-colors duration-300 bg-white dark:bg-[#060b08]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col">
          {/* Main row */}
          <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
            
            {/* Logo */}
            <div 
              onClick={() => { onNavigate('home'); setCurrentView('customer'); }} 
              className="flex items-center gap-2.5 cursor-pointer shrink-0"
              id="nav-logo"
            >
              <div className="relative shrink-0 flex items-center justify-center">
                <svg className="h-7 w-7 sm:h-9 sm:w-9 drop-shadow-[0_2px_8px_rgba(37,99,235,0.25)]" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Hexagon shield backdrop */}
                  <polygon points="50,5 90,28 90,72 50,95 10,72 10,28" className="fill-blue-600/10 dark:fill-cyan-400/10 stroke-blue-500 dark:stroke-cyan-400 stroke-[5]" />
                  {/* Glowing core circuit nodes */}
                  <circle cx="50" cy="5" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  <circle cx="90" cy="28" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  <circle cx="90" cy="72" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  <circle cx="50" cy="95" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  <circle cx="10" cy="72" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  <circle cx="10" cy="28" r="4.5" className="fill-blue-500 dark:fill-cyan-400" />
                  {/* Styled modern tech "B" inside */}
                  <path d="M40,30 H56 C64,30 70,35 70,42 C70,48 64,52 57,53 C65,54 71,59 71,67 C71,75 64,80 56,80 H40 V30 Z" className="stroke-gray-900 dark:stroke-white stroke-[6]" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M40,30 V80" className="stroke-blue-600 dark:stroke-cyan-400 stroke-[6]" strokeLinecap="round" />
                  <path d="M40,53 H54" className="stroke-blue-600 dark:stroke-cyan-400 stroke-[5]" strokeLinecap="round" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="font-sans font-bold text-sm sm:text-lg tracking-tight bg-gradient-to-r from-blue-600 via-blue-500 to-[#84cc16] bg-clip-text text-transparent">
                  {t.appName}
                </span>
                <span className="text-[8px] sm:text-[9px] font-mono tracking-widest text-gray-400 uppercase -mt-1 dark:text-gray-500 hidden xs:block">
                  {t.appSlogan}
                </span>
              </div>
            </div>

            {/* Desktop Search Input (Hidden on Admin Dashboard, but useful in general) */}
            {currentView === 'customer' && (
              <div className="relative max-w-xs md:max-w-md w-full hidden md:block" id="nav-search-bar">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-10 pr-4 py-2 text-sm rounded-full border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-[#F8FAFC] placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                />
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-gray-400 dark:text-gray-500" />
              </div>
            )}

            {/* Action Tools */}
            <div className="flex items-center gap-1.5 sm:gap-3 ms-auto shrink-0">
              
              {/* Language Switcher */}
              <button
                onClick={onLanguageToggle}
                className="px-2 py-1 rounded-full text-[10px] sm:text-xs font-semibold border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-500 dark:hover:border-cyan-400 bg-gray-50 dark:bg-gray-900/60 transition-colors cursor-pointer"
                id="lang-toggle-btn"
                title={language === 'en' ? 'تحويل للغة العربية' : 'Switch to English'}
              >
                {language === 'en' ? 'العربية' : 'EN'}
              </button>

              {/* Mobile Search Toggle Button (Show on mobile/tablet instead of full bar) */}
              {currentView === 'customer' && (
                <button
                  onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                  className={`p-1.5 rounded-full md:hidden hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors shrink-0 ${
                    isMobileSearchOpen ? 'text-blue-500 bg-blue-500/10' : 'text-gray-500 dark:text-gray-400'
                  }`}
                  title="Toggle search"
                  id="nav-mobile-search-toggle"
                >
                  {isMobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                </button>
              )}

              {/* Dark / Light Toggle */}
              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800/80 text-gray-500 dark:text-gray-400 transition-colors shrink-0"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                id="theme-toggle-btn"
              >
                {isDarkMode ? <Sun className="h-4.5 w-4.5 text-[#F59E0B]" /> : <Moon className="h-4.5 w-4.5 text-gray-700" />}
              </button>

              {/* Exit Admin View (soft) + end-session Logout — only in admin view */}
              {currentView === 'admin' && (
                <>
                  <button
                    onClick={() => { setCurrentView('customer'); onNavigate('home'); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-150 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-850 transition-all cursor-pointer shrink-0"
                    id="exit-admin-btn"
                    title="Browse the shop (keeps your admin session)"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>{t.shop}</span>
                  </button>
                  {onAdminLogout && (
                    <button
                      onClick={onAdminLogout}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all cursor-pointer shrink-0"
                      id="admin-logout-btn"
                      title="End admin session"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{language === 'ar' ? 'خروج' : 'Logout'}</span>
                    </button>
                  )}
                </>
              )}

              {/* Return to Admin Console (no re-auth) — only when an admin is browsing the shop */}
              {currentView === 'customer' && isAdmin && (
                <button
                  onClick={() => setCurrentView('admin')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600/10 dark:bg-cyan-400/10 border border-blue-500/30 dark:border-cyan-400/30 text-blue-600 dark:text-cyan-400 hover:bg-blue-600/20 dark:hover:bg-cyan-400/20 transition-all cursor-pointer shrink-0"
                  id="enter-admin-btn"
                  title="Back to Admin Console"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{language === 'ar' ? 'الإدارة' : 'Admin'}</span>
                </button>
              )}

              {/* Shop specific icons (Only visible on medium and larger screens because they are in the bottom nav on phone) */}
              {currentView === 'customer' && (
                <div className="hidden md:flex items-center gap-1 lg:gap-2 shrink-0">
                  {/* Wishlist */}
                  <button
                    onClick={onOpenWishlist}
                    className="relative p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800/80 text-gray-500 dark:text-gray-400 transition-colors"
                    id="nav-wishlist-btn"
                  >
                    <Heart className="h-4.5 w-4.5 hover:text-red-500 transition-colors" />
                    {wishlistCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white font-bold text-[9px] h-3.5 w-3.5 rounded-full flex items-center justify-center animate-pulse">
                        {wishlistCount}
                      </span>
                    )}
                  </button>

                  {/* Shopping Cart */}
                  <button
                    onClick={onOpenCart}
                    className="relative p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800/80 text-gray-500 dark:text-gray-400 transition-colors"
                    id="nav-cart-btn"
                  >
                    <ShoppingCart className="h-4.5 w-4.5 hover:text-blue-500 transition-colors" />
                    {cartCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-blue-600 text-white font-bold text-[9px] h-3.5 w-3.5 rounded-full flex items-center justify-center">
                        {cartCount}
                      </span>
                    )}
                  </button>

                  {/* Profile Dashboard shortcut */}
                  <button
                    onClick={() => onNavigate('profile')}
                    className="p-1 rounded-full border border-gray-300 dark:border-gray-700 hover:border-blue-500 dark:hover:border-cyan-400 transition-all text-gray-600 dark:text-gray-300 cursor-pointer"
                    title="My Dashboard"
                    id="nav-profile-btn"
                  >
                    <div className="h-5.5 w-5.5 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-500 flex items-center justify-center text-white text-[10px] font-semibold">
                      {activeCustomerName && activeCustomerName.trim() !== '' ? activeCustomerName[0].toUpperCase() : <User className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                </div>
              )}
            </div>

          </div>

          {/* Expandable Mobile/Tablet Search input */}
          {currentView === 'customer' && isMobileSearchOpen && (
            <div className="pb-4 md:hidden animate-in fade-in slide-in-from-top-2 duration-200" id="mobile-search-panel">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 text-gray-900 dark:text-[#F8FAFC] placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  autoFocus
                />
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

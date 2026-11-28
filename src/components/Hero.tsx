import React, { useState, useEffect } from 'react';
import { Sparkles, Terminal, ArrowRight, Mouse, Cpu, Radio, Keyboard, Database } from 'lucide-react';

interface HeroProps {
  onShopNow: () => void;
  showSection?: boolean;
  badgeText?: string;
  title?: string;
  subtitle?: string;
  language?: 'en' | 'ar';
}

export default function Hero({ 
  onShopNow,
  showSection = true,
  badgeText = 'Everything Your Needs',
  title = 'Upgrade Your Tech Setup',
  subtitle = 'Discover premium PC accessories, high-performance gaming gear, ultrafast enterprise network devices, smart cameras, and premium electronics. Curated for professionals, gamers, and developers.',
  language = 'en'
}: HeroProps) {
  if (!showSection) return null;

  const [activeBadge, setActiveBadge] = useState(0);
  const badges = [
    { label: 'Mouse', icon: Mouse, text: 'G PRO Superlight 2' },
    { label: 'Keyboard', icon: Keyboard, text: 'G915 LIGHTSPEED' },
    { label: 'SSD', icon: Database, text: 'Samsung 990 PRO' },
    { label: 'Laptop', icon: Cpu, text: 'ROG Zephyrus G14' },
    { label: 'Router', icon: Radio, text: 'Rapture GT-AX11000' }
  ];

  const translatedLabel = {
    en: {
      Mouse: 'Mouse',
      Keyboard: 'Keyboard',
      SSD: 'SSD',
      Laptop: 'Laptop',
      Router: 'Router',
      liveFeatured: 'Live Featured',
      inStock: 'In Stock',
      categoryLabel: 'Category',
      shopNow: 'Shop Now',
      browseCatalog: 'Browse Catalog'
    },
    ar: {
      Mouse: 'ماوس',
      Keyboard: 'لوحة مفاتيح',
      SSD: 'قرص SSD',
      Laptop: 'محمول',
      Router: 'راوتر',
      liveFeatured: 'مميز مباشر',
      inStock: 'متوفر',
      categoryLabel: 'الفئة',
      shopNow: 'تسوق الآن',
      browseCatalog: 'تصفح الدليل'
    }
  }[language];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveBadge((prev) => (prev + 1) % badges.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const isRtl = language === 'ar';

  return (
    <section className="relative overflow-hidden pt-8 pb-12 md:py-20 bg-gradient-to-b from-gray-50 to-white dark:from-[#060b08] dark:to-[#0a120d] transition-colors duration-300">
      
      {/* Dynamic Glowing Accents */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-blue-600/10 dark:bg-blue-600/20 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-10 -right-20 w-96 h-96 bg-cyan-500/10 dark:bg-cyan-500/15 rounded-full blur-3xl pointer-events-none animate-pulse delay-700"></div>

      {/* Cybernetic Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] dark:bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] opacity-50 dark:opacity-80 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Main Title & CTA */}
          <div className={`lg:col-span-7 flex flex-col items-start space-y-6 ${isRtl ? 'text-right items-end' : 'text-left items-start'}`} id="hero-left-content">
            {/* Promo Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 text-blue-600 dark:text-cyan-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{badgeText}</span>
            </div>

            {/* Main Headline */}
            <h1 className="font-sans font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-gray-900 dark:text-[#F8FAFC]">
              {title.includes(' ') ? (
                <>
                  {title.substring(0, title.lastIndexOf(' '))} <br className="hidden sm:inline" />
                  <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-[#84cc16] bg-clip-text text-transparent drop-shadow-sm">
                    {title.substring(title.lastIndexOf(' ') + 1)}
                  </span>
                </>
              ) : (
                <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-[#84cc16] bg-clip-text text-transparent drop-shadow-sm">
                  {title}
                </span>
              )}
            </h1>

            {/* Description */}
            <p className={`max-w-xl text-sm sm:text-base text-gray-600 dark:text-gray-400 leading-relaxed font-sans ${isRtl ? 'text-right' : 'text-left'}`}>
              {subtitle}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 items-center w-full sm:w-auto" id="hero-ctas">
              <button
                onClick={onShopNow}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 text-sm font-semibold rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-500/25 transition-all hover:-translate-y-0.5 cursor-pointer"
                id="hero-shop-now-btn"
              >
                <span>{translatedLabel.shopNow}</span>
                <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Floating Product Interactive Sandbox */}
          <div className="lg:col-span-5 relative flex justify-center items-center h-[350px] sm:h-[400px]" id="hero-right-sandbox">
            
            {/* Main Center Floating Card */}
            <div className="absolute w-[280px] sm:w-[320px] p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/80 bg-white/70 dark:bg-[#0e1712]/80 backdrop-blur-md shadow-2xl transition-all duration-500 hover:scale-105" id="hero-floating-card">
              <div className="flex justify-between items-start mb-4">
                <span className="text-[10px] font-mono tracking-widest text-[#84cc16] uppercase">{translatedLabel.liveFeatured}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-green-500/10 text-green-500 font-semibold border border-green-500/20">{translatedLabel.inStock}</span>
              </div>
              <div className="h-40 rounded-2xl overflow-hidden mb-4 bg-gray-100 dark:bg-gray-900 flex items-center justify-center relative group">
                <img
                  src={
                    activeBadge === 0 ? 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=400&auto=format&fit=crop' :
                    activeBadge === 1 ? 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&auto=format&fit=crop' :
                    activeBadge === 2 ? 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=400&auto=format&fit=crop' :
                    activeBadge === 3 ? 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&auto=format&fit=crop' :
                    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&auto=format&fit=crop'
                  }
                  alt="Dynamic Hardware"
                  className="w-full h-full object-cover transition-transform duration-700 scale-105 group-hover:scale-110"
                />
              </div>
              <div className={isRtl ? 'text-right' : 'text-left'}>
                <h3 className="font-sans font-bold text-gray-900 dark:text-[#F8FAFC] text-sm truncate">
                  {badges[activeBadge].text}
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                  {translatedLabel.categoryLabel}: {translatedLabel[badges[activeBadge].label as keyof typeof translatedLabel]}
                </p>
              </div>
            </div>

            {/* Orbiting Glass Tag Badges */}
            {badges.map((b, idx) => {
              const Icon = b.icon;
              const isActive = activeBadge === idx;
              // Map positions for perfect circular/staggered floaters
              const positions = [
                'top-4 -left-4',
                'bottom-12 -left-8',
                'top-8 -right-6',
                'bottom-20 -right-8',
                '-bottom-4 left-1/4'
              ];
              return (
                <div
                  key={b.label}
                  onClick={() => setActiveBadge(idx)}
                  className={`absolute ${positions[idx]} cursor-pointer flex items-center gap-2 px-3.5 py-2 rounded-2xl border transition-all duration-300 backdrop-blur-sm ${
                    isActive
                      ? 'bg-blue-600 border-blue-500 text-white shadow-lg scale-110 z-20'
                      : 'bg-white/40 dark:bg-[#0e1712]/40 border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/80'
                  }`}
                  id={`orbit-badge-${b.label}`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-blue-500 dark:text-cyan-400'}`} />
                  <span className="text-[11px] font-medium font-mono">{translatedLabel[b.label as keyof typeof translatedLabel]}</span>
                </div>
              );
            })}

          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ShoppingCart, Zap, ArrowRight, ShoppingBag, Check } from 'lucide-react';

export interface Slide {
  id: string;
  image: string;
  // All text is optional: a slide with only an image renders the full marketing poster.
  brand?: string;
  name?: string;         // white part of the title
  highlight?: string;    // lime-green accent part of the title
  tagline?: string;
  features?: string[];
  price?: string;        // numeric string, currency added in render
  oldPrice?: string;
  badge?: string;
}

// Built-in default deck: the 7 detailed slides + the 9 poster-only slides.
// Used when Site Settings has no custom slider configured yet.
export const DEFAULT_SLIDES: Slide[] = [
  { id: 'r50i', image: '/images/slider/earbuds-r50i.png', brand: 'Soundcore by Anker', name: 'R50i True Wireless', highlight: 'Earbuds', tagline: 'Powerful sound. Total freedom.', features: ['BassUp™ Tech', 'IPX5 Waterproof', '30H Playtime', 'Bluetooth 5.3'], price: '49.99', oldPrice: '69.99', badge: 'Best Seller' },
  { id: 'watch', image: '/images/slider/watch-ultimate.png', brand: 'HainoTeko Germany', name: 'Watch', highlight: 'Ultimate', tagline: 'RW-68 • BT Call • 3 Pairs Strap', features: ['AMOLED Display', 'Bluetooth Calling', 'IP68 Waterproof', '100+ Sports Modes'], price: '59.99', oldPrice: '89.99', badge: 'New Arrival' },
  { id: 'a396', image: '/images/slider/powerbank-a396.png', brand: 'Aspor A396', name: 'All-In-One', highlight: 'Power Bank', tagline: 'Fast charge. Power everywhere.', features: ['20000mAh Capacity', '22.5W Fast Charge', 'Digital LED Display', '3 Outputs'], price: '34.99', badge: 'Pro Pick' },
  { id: 'a301', image: '/images/slider/powerbank-a301.png', brand: 'Aspor A301', name: '4-in-1 20000mAh', highlight: 'Power Bank', tagline: 'Support for all mobile devices.', features: ['4-in-1 Multi Cable', 'Fast Charging', 'Dual USB Output', 'Safe & Reliable'], price: '29.99' },
  { id: 'j100', image: '/images/slider/powerbank-j100.png', brand: 'hoco J100', name: 'Ultra-Thin', highlight: 'Power Bank Pro', tagline: '10000mAh • Smart Balance Technology', features: ['10000mAh Real', 'Ultra-Thin Body', 'LED Indicator', 'Flight Approved'], price: '24.99' },
  { id: 'speaker', image: '/images/slider/speaker-md1317.png', brand: 'Meier MD-1317BT', name: 'Retro Wireless', highlight: 'Speaker', tagline: 'Vintage sound. Modern connectivity.', features: ['Rich Stereo Sound', 'Bluetooth 5.0', 'FM / AM Radio', 'TF · USB · AUX'], price: '39.99', badge: 'Editor’s Choice' },
  { id: 'wifi', image: '/images/slider/wifi-repeater.png', brand: 'Wireless-N', name: 'WiFi', highlight: 'Repeater', tagline: 'More range. Stronger connection.', features: ['Extends WiFi Range', 'Universal Setup', 'WPS Security', 'Compact Design'], price: '19.99' },
  // Poster-only slides (self-contained marketing artwork)
  { id: 'poster-01', image: '/images/slider/poster-01.png' },
  { id: 'poster-02', image: '/images/slider/poster-02.png' },
  { id: 'poster-03', image: '/images/slider/poster-03.png' },
  { id: 'poster-04', image: '/images/slider/poster-04.png' },
  { id: 'poster-05', image: '/images/slider/poster-05.png' },
  { id: 'poster-06', image: '/images/slider/poster-06.png' },
  { id: 'poster-07', image: '/images/slider/poster-07.png' },
  { id: 'poster-08', image: '/images/slider/poster-08.png' },
  { id: 'poster-09', image: '/images/slider/poster-09.png' },
];

interface ProductSliderProps {
  onShopNow: () => void;
  language?: 'en' | 'ar';
  slides?: Slide[];
}

const AUTOPLAY_MS = 6000;

export default function ProductSlider({ onShopNow, language = 'en', slides }: ProductSliderProps) {
  const deck = (slides && slides.length > 0) ? slides : DEFAULT_SLIDES;
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = deck.length;
  const isRtl = language === 'ar';

  const t = {
    en: { buyNow: 'Buy Now', addToCart: 'Add to Cart', ribbonSub: 'Trusted Quality. Ultimate Experience.', from: 'From' },
    ar: { buyNow: 'اشترِ الآن', addToCart: 'أضف إلى السلة', ribbonSub: 'جودة موثوقة. تجربة استثنائية.', from: 'ابتداءً من' },
  }[language];

  // Keep index in range if the deck size changes (admin edits).
  useEffect(() => { if (index >= count) setIndex(0); }, [count, index]);

  const goTo = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (isPaused || count <= 1) return;
    const timer = setInterval(() => setIndex((p) => (p + 1) % count), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [isPaused, count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') isRtl ? prev() : next();
      if (e.key === 'ArrowLeft') isRtl ? next() : prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, isRtl]);

  const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next() : prev());
    touchStartX.current = null;
  };

  if (count === 0) return null;

  return (
    <section
      dir="ltr"
      className="relative w-full overflow-hidden bg-[#050806] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-roledescription="carousel"
      aria-label="Featured products"
    >
      {/* Ambient design — black base, lime radial glow, hex grid */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -bottom-40 -left-40 h-[520px] w-[520px] rounded-full bg-lime-500/20 blur-[120px]" />
        <div className="absolute -top-24 right-0 h-[380px] w-[380px] rounded-full bg-emerald-500/10 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #a3e63533 1px, transparent 1px), linear-gradient(to bottom, #a3e63533 1px, transparent 1px)',
            backgroundSize: '46px 46px',
          }}
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />
      </div>

      {/* Slide viewport */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)]"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {deck.map((slide, i) => (
              <div
                key={slide.id}
                className="min-w-full"
                aria-hidden={i !== index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}`}
              >
                {slide.name ? (
                  /* ---- DETAILED SLIDE: text panel + poster ---- */
                  <div className="grid grid-cols-1 items-center gap-6 py-8 lg:grid-cols-2 lg:gap-4 lg:py-14 min-h-[520px] lg:min-h-[600px]">
                    <div className={`order-2 flex flex-col items-start gap-5 lg:order-1 transition-all duration-700 ${i === index ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                      {slide.badge && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/40 bg-lime-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-lime-300">
                          <Zap className="h-3.5 w-3.5 fill-lime-300" /> {slide.badge}
                        </span>
                      )}
                      {slide.brand && <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime-400/90">{slide.brand}</p>}
                      <h2 className="text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                        {slide.name}{' '}
                        {slide.highlight && (
                          <span className="bg-gradient-to-r from-lime-300 via-lime-400 to-green-500 bg-clip-text text-transparent">{slide.highlight}</span>
                        )}
                      </h2>
                      {slide.tagline && <p className="max-w-md text-sm text-gray-300 sm:text-base">{slide.tagline}</p>}
                      {slide.features && slide.features.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {slide.features.map((f) => (
                            <span key={f} className="inline-flex items-center gap-1.5 rounded-lg border border-lime-500/25 bg-lime-500/[0.06] px-2.5 py-1.5 text-[11px] font-medium text-gray-200">
                              <Check className="h-3.5 w-3.5 text-lime-400" /> {f}
                            </span>
                          ))}
                        </div>
                      )}
                      {slide.price && (
                        <div className="flex items-end gap-3">
                          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{t.from}</span>
                          <span className="text-3xl font-black text-white sm:text-4xl"><span className="text-lime-400">€</span>{slide.price}</span>
                          {slide.oldPrice && <span className="mb-1 text-base font-medium text-gray-500 line-through">€{slide.oldPrice}</span>}
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3">
                        <button onClick={onShopNow} className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-green-500 px-7 py-3.5 text-sm font-black uppercase tracking-wide text-black shadow-lg shadow-lime-500/30 transition-all hover:-translate-y-0.5 hover:shadow-lime-400/50">
                          <ShoppingBag className="h-4.5 w-4.5" /> {t.buyNow}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </button>
                        <button onClick={onShopNow} className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-lime-400/40 hover:bg-white/10">
                          <ShoppingCart className="h-4 w-4" /> {t.addToCart}
                        </button>
                      </div>
                    </div>
                    <div className="order-1 flex justify-center lg:order-2">
                      <div className="relative">
                        <div className="absolute inset-0 scale-90 rounded-[2rem] bg-lime-500/20 blur-3xl" />
                        <img src={slide.image} alt={`${slide.brand || ''} ${slide.name} ${slide.highlight || ''}`} loading={i === 0 ? 'eager' : 'lazy'} className="relative z-10 h-[360px] w-auto rounded-2xl object-contain drop-shadow-2xl sm:h-[440px] lg:h-[540px]" draggable={false} />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ---- POSTER-ONLY SLIDE: full self-contained artwork ---- */
                  <div className="flex flex-col items-center justify-center gap-6 py-8 lg:py-12 min-h-[520px] lg:min-h-[600px]">
                    <div className="relative">
                      <div className="absolute inset-0 scale-90 rounded-[2rem] bg-lime-500/20 blur-3xl" />
                      <img src={slide.image} alt={slide.name || 'Featured product'} loading={i === 0 ? 'eager' : 'lazy'} className="relative z-10 h-[400px] w-auto rounded-2xl object-contain drop-shadow-2xl sm:h-[500px] lg:h-[600px]" draggable={false} />
                    </div>
                    <button onClick={onShopNow} className="group relative z-10 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-lime-400 to-green-500 px-8 py-3.5 text-sm font-black uppercase tracking-wide text-black shadow-lg shadow-lime-500/30 transition-all hover:-translate-y-0.5 hover:shadow-lime-400/50">
                      <ShoppingBag className="h-4.5 w-4.5" /> {t.buyNow}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Arrows */}
      <button onClick={prev} aria-label="Previous slide" className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/10 bg-black/40 p-2.5 text-white backdrop-blur-sm transition-all hover:border-lime-400/50 hover:bg-black/70 hover:text-lime-300 sm:left-4 md:p-3">
        <ChevronLeft className="h-5 w-5 md:h-6 md:w-6" />
      </button>
      <button onClick={next} aria-label="Next slide" className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/10 bg-black/40 p-2.5 text-white backdrop-blur-sm transition-all hover:border-lime-400/50 hover:bg-black/70 hover:text-lime-300 sm:right-4 md:p-3">
        <ChevronRight className="h-5 w-5 md:h-6 md:w-6" />
      </button>

      {/* Dots */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2 pb-5">
        {deck.map((s, i) => (
          <button key={s.id} onClick={() => goTo(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === index}
            className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-lime-400' : 'w-2 bg-white/25 hover:bg-white/50'}`} />
        ))}
      </div>

      {/* BENCHMARKT PRO ribbon */}
      <div className="relative z-20 border-t border-lime-500/15 bg-black/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShoppingCart className="h-6 w-6 shrink-0 text-lime-400" />
            <div className="leading-tight">
              <p className="text-sm font-black uppercase tracking-wide text-white sm:text-base"><span className="text-lime-400">BENCHMARKT</span> PRO PRODUCT</p>
              <p className="hidden text-[10px] uppercase tracking-[0.2em] text-gray-400 sm:block">{t.ribbonSub}</p>
            </div>
          </div>
          <button onClick={onShopNow} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-lime-400 to-green-500 px-5 py-2.5 text-xs font-black uppercase tracking-wide text-black transition-transform hover:-translate-y-0.5 sm:text-sm">
            <ShoppingBag className="h-4 w-4" /> {t.buyNow}
          </button>
        </div>
      </div>
    </section>
  );
}

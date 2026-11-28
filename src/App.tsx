import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Hero from './components/Hero';
import ProductSlider, { DEFAULT_SLIDES } from './components/ProductSlider';
import Categories from './components/Categories';
import ProductCard from './components/ProductCard';
import ProductPage from './components/ProductPage';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import CustomerDashboard from './components/CustomerDashboard';
import AdminDashboard from './components/AdminDashboard';
import Chatbot from './components/Chatbot';
import SupportModal from './components/SupportModal';
import AdminLoginModal from './components/AdminLoginModal';
import Login from './components/Login';
import { translations } from './data/translations';

import { 
  INITIAL_PRODUCTS, INITIAL_CUSTOMERS, INITIAL_COUPONS, INITIAL_ORDERS, 
  INITIAL_REVIEWS, INITIAL_QUESTIONS, INITIAL_ABANDONED_CARTS, 
  INITIAL_VISITOR_STATS, INITIAL_ACTIVITY_LOGS 
} from './data/initialData';
import { Product, Order, Customer, Coupon, CartItem, Review, ProductQuestion, Address, GPSLocation, Notification, SiteSettings, CategorySetting } from './types';
import { Sliders, Filter, Check, ArrowUpDown, ChevronDown } from 'lucide-react';

// ---- Auth helpers: attach the JWT to requests; identity is proven by the server, not localStorage ----
const getToken = () => localStorage.getItem('authToken') || '';
const setToken = (t: string) => { if (t) localStorage.setItem('authToken', t); else localStorage.removeItem('authToken'); };
const authFetch = (url: string, opts: any = {}) => {
  const t = getToken();
  return fetch(url, { ...opts, headers: { ...(opts.headers || {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) } });
};

export default function App() {
  
  // ================= STATE INITIALIZATIONS =================
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [questions, setQuestions] = useState<ProductQuestion[]>(INITIAL_QUESTIONS);
  const [abandonedCarts, setAbandonedCarts] = useState(INITIAL_ABANDONED_CARTS);
  const [visitorStats, setVisitorStats] = useState(INITIAL_VISITOR_STATS);
  const [activityLogs, setActivityLogs] = useState(INITIAL_ACTIVITY_LOGS);

  // Support Hub State
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [supportActiveTab, setSupportActiveTab] = useState<'faqs' | 'terms' | 'privacy' | 'logs'>('faqs');

  // Shop & Navigation State
  // View + route are persisted so a refresh keeps you on the same screen (see effects below).
  const [currentView, setCurrentView] = useState<'customer' | 'admin'>(() =>
    localStorage.getItem('currentView') === 'admin' ? 'admin' : 'customer'
  );
  const [pageRoute, setPageRoute] = useState<string>(() => {
    // 'details'/'checkout' rely on transient state (selected product, cart) so fall back to home.
    if (localStorage.getItem('currentView') === 'admin') return 'admin';
    const saved = localStorage.getItem('pageRoute') || 'home';
    return ['home', 'profile', 'categories'].includes(saved) ? saved : 'home';
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  // Persisted so a page refresh keeps the customer signed in (see effect below).
  const [currentCustomerId, setCurrentCustomerId] = useState<string>(() => localStorage.getItem('currentCustomerId') || '');
  // True once the initial DB fetch finishes — lets us show a loader instead of flashing the login page.
  const [bootstrapped, setBootstrapped] = useState<boolean>(false);
  // Persisted admin session, so an admin can move between the shop and the console without re-authenticating.
  const [isAdmin, setIsAdmin] = useState<boolean>(() => localStorage.getItem('isAdmin') === 'true');
  // After a GUEST checkout we invite the shopper to sign in / sign up (never auto-login).
  const [postOrderInfo, setPostOrderInfo] = useState<{ orderId: string; email: string; points: number; accountExists: boolean } | null>(null);

  // Filter & Search states
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('featured'); // featured, low-high, high-low, rating
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);

  // Cart & Wishlist state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [wishlist, setWishlist] = useState<string[]>(['prod-mouse-superlight', 'prod-kb-g915']);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // Dark Mode Toggle
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : true; // Defaults to dark (poster look) when unset
  });

  // Admin Active Tab State
  const [adminActiveTab, setAdminActiveTab] = useState<'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize'>('analytics');

  // Language State
  const [language, setLanguage] = useState<'en' | 'ar'>(() => {
    return (localStorage.getItem('language') as 'en' | 'ar') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);


  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isPWAInstallable, setIsPWAInstallable] = useState<boolean>(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState<boolean>(false);

  // Site Settings Customization State
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    heroShow: true,
    heroBadge: 'Everything Your Needs',
    heroTitle: 'Upgrade Your Tech Setup',
    heroSubtitle: 'Discover premium PC accessories, high-performance gaming gear, ultrafast enterprise network devices, smart cameras, and premium electronics. Curated for professionals, gamers, and developers.',
    categoriesShow: true,
    categoriesTitle: 'Explore Tech Categories',
    categoriesSubtitle: 'Select a category to view high-performance parts and hardware matches.',
    categoriesList: [
      { name: 'PC Components', iconName: 'Cpu', color: 'from-blue-600 to-indigo-500' },
      { name: 'Keyboards', iconName: 'Keyboard', color: 'from-purple-600 to-pink-500' },
      { name: 'Mouse', iconName: 'MousePointer', color: 'from-emerald-600 to-teal-500' },
      { name: 'Headsets', iconName: 'Headphones', color: 'from-orange-600 to-amber-500' },
      { name: 'SSD', iconName: 'HardDrive', color: 'from-cyan-600 to-blue-500' },
      { name: 'Networking', iconName: 'Wifi', color: 'from-red-600 to-rose-500' },
      { name: 'Gaming', iconName: 'Gamepad2', color: 'from-blue-600 to-cyan-500' },
      { name: 'Cameras', iconName: 'Camera', color: 'from-fuchsia-600 to-purple-500' },
      { name: 'Power', iconName: 'BatteryCharging', color: 'from-yellow-500 to-orange-500' },
      { name: 'Phone Accessories', iconName: 'Smartphone', color: 'from-lime-600 to-emerald-500' },
      { name: 'Printers', iconName: 'Printer', color: 'from-pink-600 to-rose-500' }
    ],
    catalogShow: true,
    catalogTitle: 'Filtered matches',
    catalogSubtitle: 'Try widening search or clearing criteria filters.',
    defaultShippingFee: 15.00,
    freeShippingThreshold: 150,
    taxRate: 19,
    sliderShow: true,
    sliderSlides: DEFAULT_SLIDES
  });

  // Sync dark class on body element and persist to localStorage
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Persist the signed-in customer so a refresh does not log them out.
  useEffect(() => {
    if (currentCustomerId) {
      localStorage.setItem('currentCustomerId', currentCustomerId);
    } else {
      localStorage.removeItem('currentCustomerId');
    }
  }, [currentCustomerId]);

  // Persist the current view + route so a refresh keeps you on the same screen.
  useEffect(() => { localStorage.setItem('currentView', currentView); }, [currentView]);
  useEffect(() => { localStorage.setItem('pageRoute', pageRoute); }, [pageRoute]);

  // Persist the admin session flag.
  useEffect(() => {
    if (isAdmin) localStorage.setItem('isAdmin', 'true');
    else localStorage.removeItem('isAdmin');
  }, [isAdmin]);

  // PWA beforeinstallprompt lifecycle hook
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsPWAInstallable(true);
      console.log('[PWA] beforeinstallprompt event captured.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) {
      alert('To install Benchmark-T as an App on iOS (Safari), click the Share button, then scroll and select "Add to Home Screen". On Chrome, Edge or other browsers, use their built-in application installer options.');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`[PWA] User response to the install prompt: ${outcome}`);
    setDeferredPrompt(null);
    setIsPWAInstallable(false);
  };

  // Fetch initial system states from Database Server
  useEffect(() => {
    async function loadDatabaseData() {
      try {
        // 1) Validate the session token with the server — this is the source of truth for role/identity.
        let role: 'admin' | 'customer' | 'guest' = 'guest';
        let me: any = null;
        const hasToken = !!getToken();
        // Fire EVERYTHING in one parallel wave — no waterfall. Auth-gated endpoints are simply
        // attempted with the token; the server enforces roles, and disallowed results come back
        // null and are ignored. This cuts load time to a single round-trip.
        const [meRes, prodRes, couponRes, settingsRes, orderRes, custRes, statsRes] = await Promise.all([
          hasToken ? authFetch('/api/auth/me').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null),
          fetch('/api/products').then(r => r.json()).catch(() => null),
          fetch('/api/coupons').then(r => r.json()).catch(() => null),
          fetch('/api/settings').then(r => r.json()).catch(() => null),
          hasToken ? authFetch('/api/orders').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null),
          hasToken ? authFetch('/api/customers').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null),
          hasToken ? authFetch('/api/stats').then(r => r.ok ? r.json() : null).catch(() => null) : Promise.resolve(null)
        ]);

        if (meRes) {
          role = meRes.role;
          me = meRes.user;
        } else if (hasToken) {
          setToken(''); // invalid/expired token
        }

        if (role === 'admin') {
          setIsAdmin(true);
          setCurrentCustomerId('');
          if (Array.isArray(custRes)) setCustomers(custRes);
          if (statsRes) {
            if (statsRes.visitorStats) setVisitorStats(statsRes.visitorStats);
            if (statsRes.activityLogs) setActivityLogs(statsRes.activityLogs);
            if (statsRes.abandonedCarts) setAbandonedCarts(statsRes.abandonedCarts);
          }
        } else if (role === 'customer' && me) {
          setIsAdmin(false);
          setCurrentCustomerId(me.id);
          setCustomers([me]);
        } else {
          // Not authenticated: clear any forged flags.
          setIsAdmin(false);
          setCurrentCustomerId('');
        }

        if (prodRes && Array.isArray(prodRes) && prodRes.length) setProducts(prodRes);
        if (couponRes && Array.isArray(couponRes)) setCoupons(couponRes);
        // Merge with defaults so settings rows saved before a field existed still work.
        if (settingsRes && settingsRes.heroTitle) setSiteSettings(prev => ({ ...prev, ...settingsRes }));
        setOrders(Array.isArray(orderRes) ? orderRes : []);
      } catch (err) {
        console.error('Error fetching database data on bootstrap:', err);
      } finally {
        setBootstrapped(true);
      }
    }
    loadDatabaseData();
  }, []);

  // Debounced site customizations sync to Neon DB (admin-only; server also enforces this).
  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      authFetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(siteSettings)
      }).catch(err => console.error('Failed to sync settings:', err));
    }, 1000);
    return () => clearTimeout(timer);
  }, [siteSettings, isAdmin]);

  // ================= CART HANDLERS =================
  const handleAddToCart = (product: Product, qty: number) => {
    setCartItems((prevItems) => {
      const existing = prevItems.find((item) => item.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + qty);
        return prevItems.map((item) => 
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [...prevItems, { product, quantity: Math.min(product.stock, qty) }];
    });
    
    // Add activity log
    const activeCustomerName = customers.find(c => c.id === currentCustomerId)?.name || 'Saber';
    const nextLog = {
      id: `log-${Date.now()}`,
      ip: '197.12.83.241',
      timestamp: new Date().toISOString(),
      action: 'Cart Add',
      userRole: `Customer (${activeCustomerName})`,
      details: `Added ${product.name} to shopping cart.`
    };
    setActivityLogs(prev => [nextLog, ...prev]);
    setIsCartOpen(true);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    setCartItems((prev) => 
      prev.map((item) => 
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleBuyNow = (product: Product) => {
    // Add to cart and redirect straight to checkout
    const existing = cartItems.find((item) => item.product.id === product.id);
    if (!existing) {
      setCartItems((prev) => [...prev, { product, quantity: 1 }]);
    }
    setPageRoute('checkout');
    setIsCartOpen(false);
  };

  // ================= WISHLIST HANDLERS =================
  const handleToggleFavorite = (product: Product) => {
    setWishlist((prev) => {
      if (prev.includes(product.id)) {
        return prev.filter((id) => id !== product.id);
      }
      return [...prev, product.id];
    });
  };

  const handleMoveToCart = (product: Product) => {
    handleAddToCart(product, 1);
  };

  const handleRemoveFromWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((id) => id !== productId));
  };

  // ================= ADMIN MUTATIONS =================
  const handleAddProduct = (newProd: Product) => {
    authFetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProd)
    }).then(r => r.json())
      .then(saved => {
        setProducts(prev => [saved, ...prev.filter(p => p.id !== newProd.id)]);
      }).catch(err => console.error(err));

    setProducts((prev) => [newProd, ...prev]);
    // Log
    const log = {
      id: `log-${Date.now()}`,
      ip: '41.226.12.50',
      timestamp: new Date().toISOString(),
      action: 'Admin Product Create',
      userRole: 'Admin (Main)',
      details: `Created new product ${newProd.name} (SKU: ${newProd.sku}).`
    };
    setActivityLogs(prev => [log, ...prev]);
  };

  const handleUpdateProduct = (updatedProd: Product) => {
    authFetch(`/api/products/${updatedProd.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProd)
    }).catch(err => console.error(err));

    setProducts((prev) => prev.map((p) => p.id === updatedProd.id ? updatedProd : p));
    // Log
    const log = {
      id: `log-${Date.now()}`,
      ip: '41.226.12.50',
      timestamp: new Date().toISOString(),
      action: 'Admin Product Update',
      userRole: 'Admin (Main)',
      details: `Updated details for ${updatedProd.name}.`
    };
    setActivityLogs(prev => [log, ...prev]);
  };

  const handleDeleteProduct = (id: string) => {
    authFetch(`/api/products/${id}`, {
      method: 'DELETE'
    }).catch(err => console.error(err));

    const prod = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    // Log
    const log = {
      id: `log-${Date.now()}`,
      ip: '41.226.12.50',
      timestamp: new Date().toISOString(),
      action: 'Admin Product Delete',
      userRole: 'Admin (Main)',
      details: `Removed product ${prod?.name || id} from database.`
    };
    setActivityLogs(prev => [log, ...prev]);
  };

  const handleUpdateOrder = (id: string, updated: Partial<Order>) => {
    authFetch(`/api/orders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    })
      .then(() => {
        // Delivering/cancelling an order changes stock — refresh the catalog to reflect it.
        if (updated.status === 'delivered' || updated.status === 'cancelled') {
          fetch('/api/products').then(r => r.json()).then(d => { if (Array.isArray(d)) setProducts(d); }).catch(() => {});
        }
      })
      .catch(err => console.error(err));

    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, ...updated } : o));
    // Log
    const log = {
      id: `log-${Date.now()}`,
      ip: '41.226.12.50',
      timestamp: new Date().toISOString(),
      action: 'Admin Order Update',
      userRole: 'Admin (Main)',
      details: `Advanced order #${id} status/tracking values.`
    };
    setActivityLogs(prev => [log, ...prev]);
  };

  const handleAddCoupon = (newCoupon: Coupon) => {
    authFetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCoupon)
    }).then(() => {
      fetch('/api/coupons').then(r => r.json()).then(setCoupons);
    }).catch(err => console.error(err));

    setCoupons((prev) => [newCoupon, ...prev]);
  };

  // ================= CHECKOUT FINAL CONFIRM =================
  const handleConfirmOrder = (orderDetails: {
    personalInfo: { name: string; surname: string; phone: string; email: string };
    address: Address;
    gps?: GPSLocation;
    paymentMethod: string;
  }) => {
    const isGuestCheckout = !currentCustomerId;
    const activeCustomerName = customers.find(c => c.id === currentCustomerId)?.name || orderDetails.personalInfo.name || 'Guest';
    const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const shippingFee = subtotal >= siteSettings.freeShippingThreshold ? 0 : siteSettings.defaultShippingFee;
    
    let discountAmount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'percent') {
        discountAmount = parseFloat((subtotal * (appliedCoupon.discountValue / 100)).toFixed(2));
      } else {
        discountAmount = appliedCoupon.discountValue;
      }
    }

    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxAmount = parseFloat((taxableAmount * (siteSettings.taxRate / 100)).toFixed(2));
    const totalAmount = parseFloat((taxableAmount + shippingFee + taxAmount).toFixed(2));

    const newOrder: Order = {
      id: `ord-${Math.floor(Math.random() * 9000 + 1001)}`,
      customerId: currentCustomerId,
      customerName: `${orderDetails.personalInfo.name} ${orderDetails.personalInfo.surname}`,
      customerEmail: orderDetails.personalInfo.email,
      customerPhone: orderDetails.personalInfo.phone,
      address: orderDetails.address,
      gps: orderDetails.gps,
      items: cartItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.images[0]
      })),
      subtotal,
      shippingFee,
      discount: discountAmount,
      tax: taxAmount,
      total: totalAmount,
      couponCode: appliedCoupon?.code,
      status: 'received',
      trackingTimeline: [
        {
          status: 'received',
          date: new Date().toISOString().split('T')[0],
          time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          note: 'Order submitted successfully via checkout.'
        }
      ],
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      paymentMethod: orderDetails.paymentMethod
    };

    // Checkout is public so guests can order; the token (if any) is sent so the server can attach it.
    authFetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder)
    })
      .then(res => res.json())
      .then(savedOrder => {
        // Refetch fresh data (guarded so a transient DB fallback can't wipe the catalog).
        fetch('/api/products').then(r => r.json()).then(d => { if (Array.isArray(d) && d.length) setProducts(d); });
        if (!isGuestCheckout) {
          // Signed-in customer: refresh their own orders + profile (points).
          authFetch('/api/orders').then(r => r.ok ? r.json() : []).then(d => { if (Array.isArray(d)) setOrders(d); }).catch(() => {});
          authFetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => { if (d && d.user) setCustomers([d.user]); }).catch(() => {});
        }

        // GUEST checkout: never silently log them in. If the email already belongs to a
        // real account, steer them to Sign In; otherwise steer them to Sign Up (claim).
        if (isGuestCheckout && savedOrder && savedOrder.customerExisted) {
          setPostOrderInfo(prev => prev ? { ...prev, accountExists: true, orderId: savedOrder.id || prev.orderId } : prev);
        }
      })
      .catch(err => console.error(err));

    setOrders((prev) => [newOrder, ...prev]);

    // Stock is NOT reduced at checkout — it is deducted when the order is marked delivered.

    setCartItems([]);
    setAppliedCoupon(null);

    // Save Customer spending
    setCustomers((prevCustomers) => 
      prevCustomers.map((c) => {
        if (c.id === currentCustomerId) {
          return {
            ...c,
            totalSpent: parseFloat((c.totalSpent + totalAmount).toFixed(2)),
            orderCount: c.orderCount + 1,
            rewardPoints: c.rewardPoints + Math.round(totalAmount / 10)
          };
        }
        return c;
      })
    );

    // Create system log
    const log = {
      id: `log-${Date.now()}`,
      ip: '197.12.83.241',
      timestamp: new Date().toISOString(),
      action: 'Order Creation',
      userRole: `Customer (${activeCustomerName})`,
      details: `Created Order #${newOrder.id} successfully.`
    };
    setActivityLogs(prev => [log, ...prev]);

    // Guest checkout: show a friendly sign in / sign up invitation (defaults to Sign Up so
    // they can claim the order + loyalty points). Refined to "Sign In" if the account exists.
    if (isGuestCheckout) {
      setPostOrderInfo({
        orderId: newOrder.id,
        email: orderDetails.personalInfo.email,
        points: Math.floor(totalAmount * 0.05),
        accountExists: false
      });
    }

    // Take customer to profile page (their dashboard if signed in, otherwise the sign-in prompt)
    setPageRoute('profile');
  };

  // ================= REVIEWS AND QUESTIONS SUBMITS =================
  const handleAddReview = (newReview: Omit<Review, 'id' | 'date'>) => {
    const completeReview: Review = {
      ...newReview,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setReviews((prev) => [completeReview, ...prev]);
  };

  const handleAddQuestion = (newQ: Omit<ProductQuestion, 'id' | 'date' | 'answer'>) => {
    const completeQuestion: ProductQuestion = {
      ...newQ,
      id: `q-${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    setQuestions((prev) => [completeQuestion, ...prev]);
  };

  // ================= PRODUCT FILTERING & SORTING LOGIC =================
  const filteredCatalogProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStock = onlyInStock ? p.stock > 0 : true;
    return matchesCategory && matchesSearch && matchesStock;
  });

  const sortedProducts = [...filteredCatalogProducts].sort((a, b) => {
    if (sortBy === 'low-high') return a.price - b.price;
    if (sortBy === 'high-low') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    return 0; // default featured / database order
  });

  // Enter the admin console after a verified admin login (token already stored) and hydrate admin data.
  const enterAdminSession = () => {
    setIsAdmin(true);
    setCurrentCustomerId('');
    setCurrentView('admin');
    setPageRoute('admin');
    authFetch('/api/customers').then(r => r.ok ? r.json() : []).then(d => { if (Array.isArray(d)) setCustomers(d); }).catch(() => {});
    authFetch('/api/orders').then(r => r.ok ? r.json() : []).then(d => { if (Array.isArray(d)) setOrders(d); }).catch(() => {});
    authFetch('/api/stats').then(r => r.ok ? r.json() : null).then(d => {
      if (d) {
        if (d.visitorStats) setVisitorStats(d.visitorStats);
        if (d.activityLogs) setActivityLogs(d.activityLogs);
        if (d.abandonedCarts) setAbandonedCarts(d.abandonedCarts);
      }
    }).catch(() => {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Simulated alerts drops (Notifications)
  const notificationsList: Notification[] = [
    { id: 'n-1', text: '🔥 FLASH SALE: Use coupon Welcome5 to get 5% off on entire cart!', date: 'Today', type: 'promo', isRead: false },
    { id: 'n-2', text: '🔌 SSD Samsung 990 PRO 2TB is fully back in stock! Order yours now.', date: 'Yesterday', type: 'alert', isRead: false },
    { id: 'n-3', text: '📦 Your order #ord-1001 has been signed and delivered successfully.', date: '2 days ago', type: 'info', isRead: false }
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#060b08] text-gray-900 dark:text-[#F8FAFC] flex flex-col font-sans transition-colors duration-300">
      <Helmet>
        {/* Default site metadata */}
        <title>
          {pageRoute === 'home'
            ? `${translations[language].appName} | ${translations[language].appSlogan}`
            : pageRoute === 'checkout'
            ? `${language === 'ar' ? 'إتمام الشراء والطلب الآمن' : 'Secure Checkout'} - ${translations[language].appName}`
            : pageRoute === 'profile'
            ? `${translations[language].navProfile} - ${translations[language].appName}`
            : pageRoute === 'categories'
            ? `${translations[language].navCategories} - ${translations[language].appName}`
            : currentView === 'admin'
            ? `${language === 'ar' ? 'لوحة تحكم الإدارة' : 'Admin Control Panel'} - ${translations[language].appName}`
            : `${translations[language].appName}`}
        </title>
        <meta
          name="description"
          content={
            pageRoute === 'home'
              ? siteSettings.heroSubtitle
              : language === 'ar'
              ? 'بوابة الدفع والملف الشخصي والبحث الآمن عن قطع الغيار ومعدات الألعاب في بنشمارك-تي.'
              : `Secure shopping, customer profile dashboard, and high-performance hardware category filters at Benchmark-T.`
          }
        />
        <meta name="keywords" content="benchmark-t, computer parts, ssd, rgb mouse, gaming setups, pc, netgear, smart camera, developers, gamers" />
        <meta name="robots" content="index, follow" />
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`${translations[language].appName} | ${translations[language].appSlogan}`} />
        <meta property="og:description" content={siteSettings.heroSubtitle} />
        {/* Twitter */}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={`${translations[language].appName} | ${translations[language].appSlogan}`} />
        <meta name="twitter:description" content={siteSettings.heroSubtitle} />
      </Helmet>
      
      {/* Sticky top level header navbar */}
      <Navbar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
        wishlistCount={wishlist.length}
        isDarkMode={isDarkMode}
        toggleTheme={() => setIsDarkMode(!isDarkMode)}
        currentView={currentView}
        setCurrentView={(view) => {
          setCurrentView(view);
          if (view === 'admin') setPageRoute('admin');
          else setPageRoute('home');
        }}
        onNavigate={(view) => {
          // Profile icon toggles: on profile already -> back to the shop; otherwise open profile.
          if (view === 'profile' && pageRoute === 'profile') {
            setPageRoute('home');
            setSelectedProduct(null);
            return;
          }
          setPageRoute(view);
          if (view === 'home') setSelectedProduct(null);
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => {
          setPageRoute('profile');
          // Dashboard handles scroll or tab switching via state. Simple route jump.
        }}
        isPWAInstallable={isPWAInstallable}
        onInstallPWA={handleInstallPWA}
        language={language}
        onLanguageToggle={() => setLanguage(prev => prev === 'en' ? 'ar' : 'en')}
        activeCustomerName={customers.find(c => c.id === currentCustomerId)?.name || ''}
        isAdmin={isAdmin}
        onAdminLogout={() => {
          setToken('');
          setIsAdmin(false);
          setCurrentView('customer');
          setPageRoute('home');
        }}
      />

      {/* Main Content Area Routing */}
      <main className="flex-1 pb-16 md:pb-6">
        
        {/* VIEW: ADMIN PANEL — only when the session is a verified admin (server-enforced too) */}
        {currentView === 'admin' && isAdmin && (
          <AdminDashboard
            products={products}
            orders={orders}
            customers={customers}
            coupons={coupons}
            abandonedCarts={abandonedCarts}
            visitorStats={visitorStats}
            activityLogs={activityLogs}
            siteSettings={siteSettings}
            onUpdateSiteSettings={setSiteSettings}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrder={handleUpdateOrder}
            onAddCoupon={handleAddCoupon}
            activeTab={adminActiveTab}
            onTabChange={setAdminActiveTab}
            language={language}
          />
        )}

        {/* VIEW: CUSTOMER / SHOP — also the fallback when a non-admin lands on the admin view */}
        {!(currentView === 'admin' && isAdmin) && (
          <div>
            {/* Route: Details Page */}
            {pageRoute === 'details' && selectedProduct && (
              <ProductPage
                product={selectedProduct}
                allProducts={products}
                onBack={() => {
                  setPageRoute('home');
                  setSelectedProduct(null);
                }}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                isFavorite={wishlist.includes(selectedProduct.id)}
                onToggleFavorite={handleToggleFavorite}
                reviews={reviews}
                onAddReview={handleAddReview}
                questions={questions}
                onAddQuestion={handleAddQuestion}
              />
            )}

            {/* Route: Checkout Page */}
            {pageRoute === 'checkout' && (() => {
              const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
              const shippingFee = subtotal >= siteSettings.freeShippingThreshold ? 0 : siteSettings.defaultShippingFee;
              const discount = appliedCoupon ? (appliedCoupon.discountType === 'percent' ? parseFloat((subtotal * (appliedCoupon.discountValue / 100)).toFixed(2)) : appliedCoupon.discountValue) : 0;
              const taxableAmount = Math.max(0, subtotal - discount);
              const tax = parseFloat((taxableAmount * (siteSettings.taxRate / 100)).toFixed(2));
              const total = parseFloat((taxableAmount + shippingFee + tax).toFixed(2));
              return (
                <Checkout
                  cartItems={cartItems}
                  subtotal={subtotal}
                  shippingFee={shippingFee}
                  discount={discount}
                  tax={tax}
                  total={total}
                  appliedCoupon={appliedCoupon}
                  onConfirmOrder={handleConfirmOrder}
                  onCancel={() => setPageRoute('home')}
                  language={language}
                  taxRate={siteSettings.taxRate}
                  customer={currentCustomerId ? customers.find(c => c.id === currentCustomerId) : undefined}
                />
              );
            })()}

            {/* Route: Profile Page */}
            {pageRoute === 'profile' && (
              currentCustomerId && customers.some(c => c.id === currentCustomerId) ? (
                <CustomerDashboard
                  customer={customers.find(c => c.id === currentCustomerId)!}
                  orders={orders.filter(o => o.customerId === currentCustomerId)}
                  allProducts={products}
                  notifications={notificationsList}
                  wishlist={wishlist}
                  onMoveToCart={handleMoveToCart}
                  onRemoveFromWishlist={handleRemoveFromWishlist}
                  onBuyAgain={(order) => {
                    order.items.forEach(it => {
                      const match = products.find(p => p.id === it.productId);
                      if (match) handleAddToCart(match, it.quantity);
                    });
                  }}
                  onNavigate={(route) => setPageRoute(route)}
                  language={language}
                  allCustomers={customers}
                  onSwitchCustomer={(id) => {
                    if (!id) {
                      // Logout — drop the token and session.
                      setToken('');
                      setCurrentCustomerId('');
                      setCustomers([]);
                      setOrders([]);
                    } else {
                      setCurrentCustomerId(id);
                    }
                  }}
                />
              ) : currentCustomerId && !bootstrapped ? (
                <div className="max-w-md mx-auto my-24 flex flex-col items-center justify-center gap-3 text-gray-400">
                  <div className="h-8 w-8 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
                  <p className="text-xs font-mono">{language === 'ar' ? 'جارٍ تحميل حسابك...' : 'Loading your account…'}</p>
                </div>
              ) : (
                <Login
                  customers={customers}
                  notice={postOrderInfo}
                  onDismissNotice={() => setPostOrderInfo(null)}
                  onLogin={(id) => {
                    // The Login component has already stored the JWT; hydrate profile + orders from it.
                    setPostOrderInfo(null);
                    setIsAdmin(false);
                    setCurrentCustomerId(id);
                    authFetch('/api/auth/me')
                      .then(r => r.ok ? r.json() : null)
                      .then(d => { if (d && d.user) setCustomers([d.user]); })
                      .catch(err => console.error('Error hydrating profile after login:', err));
                    authFetch('/api/orders')
                      .then(r => r.ok ? r.json() : [])
                      .then(o => { if (Array.isArray(o)) setOrders(o); })
                      .catch(() => {});
                  }}
                  onAdminLogin={() => {
                    setIsAdminLoginOpen(true);
                  }}
                  onAdminSuccess={enterAdminSession}
                  language={language}
                />
              )
            )}

            {/* Route: Categories View (especially on phone/tablet) */}
            {pageRoute === 'categories' && (
              <Categories
                selectedCategory={selectedCategory}
                setSelectedCategory={(cat) => {
                  setSelectedCategory(cat);
                  setPageRoute('home');
                  // Scroll to products catalog shelf
                  setTimeout(() => {
                    const target = document.getElementById('catalog-shelf');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                categoriesList={siteSettings.categoriesList}
                title={translations[language].exploreCategories}
                subtitle={translations[language].categoriesSubtitle}
                language={language}
              />
            )}

            {/* Route: Default Home Catalog Grid */}
            {pageRoute === 'home' && (
              <div>
                {/* 0. Big featured product slider (poster carousel) — configurable in admin */}
                {siteSettings.sliderShow !== false && (
                  <ProductSlider
                    onShopNow={() => {
                      const target = document.getElementById('catalog-shelf');
                      target?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    language={language}
                    slides={siteSettings.sliderSlides}
                  />
                )}

                {/* 1. Immersive Hero Landing Header */}
                <Hero
                  onShopNow={() => {
                    const target = document.getElementById('catalog-shelf');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }} 
                  showSection={siteSettings.heroShow}
                  badgeText={siteSettings.heroBadge === 'Everything Your Needs' ? translations[language].heroBadge : siteSettings.heroBadge}
                  title={siteSettings.heroTitle === 'Upgrade Your Tech Setup' ? translations[language].heroTitle : siteSettings.heroTitle}
                  subtitle={siteSettings.heroSubtitle === 'Discover premium PC accessories, high-performance gaming gear, ultrafast enterprise network devices, smart cameras, and premium electronics. Curated for professionals, gamers, and developers.' ? translations[language].heroSubtitle : siteSettings.heroSubtitle}
                  language={language}
                />

                {/* 2. Interactive neon category selector slider */}
                {siteSettings.categoriesShow && (
                  <Categories
                    selectedCategory={selectedCategory}
                    setSelectedCategory={setSelectedCategory}
                    categoriesList={siteSettings.categoriesList}
                    title={siteSettings.categoriesTitle === 'Explore Tech Categories' ? translations[language].exploreCategories : siteSettings.categoriesTitle}
                    subtitle={siteSettings.categoriesSubtitle === 'Select a category to view high-performance parts and hardware matches.' ? translations[language].categoriesSubtitle : siteSettings.categoriesSubtitle}
                    language={language}
                  />
                )}

                {/* 3. Product Catalog shelf listing and filtration console */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="catalog-shelf">
                  
                  {/* Search and sort control header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-gray-50/50 dark:bg-[#0e1712]/40 p-4 rounded-3xl border border-gray-100 dark:border-gray-800/80">
                    <div className="flex items-center gap-2">
                      <Sliders className="h-4 w-4 text-blue-500" />
                      <span className="text-xs font-semibold font-sans">
                        {translations[language].filteredMatches}: <span className="text-blue-600 dark:text-cyan-400 font-mono">{sortedProducts.length} {translations[language].items}</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto text-xs" id="sorting-dock">
                      {/* Only in stock checkbox */}
                      <label className="flex items-center gap-2 cursor-pointer text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
                        <input
                          type="checkbox"
                          checked={onlyInStock}
                          onChange={(e) => setOnlyInStock(e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>{translations[language].inStockOnly}</span>
                      </label>

                      {/* Sort parameters */}
                      <div className="flex items-center gap-1">
                        <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="py-1.5 px-3 bg-white dark:bg-[#060b08] border border-gray-200 dark:border-gray-800 rounded-xl outline-none text-gray-700 dark:text-gray-300"
                        >
                          <option value="featured">{translations[language].featuredItems}</option>
                          <option value="low-high">{translations[language].priceLowHigh}</option>
                          <option value="high-low">{translations[language].priceHighLow}</option>
                          <option value="rating">{translations[language].highestRated}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Grid layout containing actual product cards */}
                  {sortedProducts.length === 0 ? (
                    <div className="py-20 text-center text-gray-400 font-sans" id="no-products-screen">
                      {language === 'ar' 
                        ? `لا توجد قطع مطابقة للبحث "${searchTerm}" في فئة "${translations[language].categories[selectedCategory] || selectedCategory}". حاول توسيع نطاق البحث أو مسح التصفية.`
                        : `No hardware match for "${searchTerm}" in category "${selectedCategory}". Try widening search or clearing criteria filters.`}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" id="product-grid-board">
                      {sortedProducts.map((prod) => (
                        <ProductCard
                          key={prod.id}
                          product={prod}
                          onAddToCart={handleAddToCart}
                          onBuyNow={handleBuyNow}
                          onViewDetails={(p) => {
                            setSelectedProduct(p);
                            setPageRoute('details');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          isFavorite={wishlist.includes(prod.id)}
                          onToggleFavorite={handleToggleFavorite}
                          language={language}
                        />
                      ))}
                    </div>
                  )}

                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Floating sliding cart drawer overlay */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div 
            onClick={() => setIsCartOpen(false)} 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          ></div>
          
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
            <div className="w-screen max-w-md">
              <Cart
                cartItems={cartItems}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveCartItem}
                onClose={() => setIsCartOpen(false)}
                coupons={coupons}
                appliedCoupon={appliedCoupon}
                onApplyCoupon={setAppliedCoupon}
                onCheckout={() => {
                  setPageRoute('checkout');
                  setIsCartOpen(false);
                }}
                freeShippingThreshold={siteSettings.freeShippingThreshold}
                defaultShippingFee={siteSettings.defaultShippingFee}
                taxRate={siteSettings.taxRate}
              />
            </div>
          </div>
        </div>
      )}

      {/* Floating Gemini AI Chatbot Support assistant */}
      <Chatbot language={language} />

      {/* Mobile-first bottom utility tab rail */}
      <BottomNav
        currentTab={pageRoute}
        setCurrentTab={(tab) => {
          // Profile tab toggles back to the shop when tapped while already on the profile.
          if (tab === 'profile' && pageRoute === 'profile') {
            setPageRoute('home');
            setSelectedProduct(null);
            return;
          }
          setPageRoute(tab);
          if (tab === 'home') setSelectedProduct(null);
        }}
        cartCount={cartItems.reduce((sum, i) => sum + i.quantity, 0)}
        currentView={currentView}
        onOpenCart={() => setIsCartOpen(true)}
        language={language}
        onViewToggle={(view) => {
          setCurrentView(view);
          setPageRoute(view === 'admin' ? 'admin' : 'home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        adminTab={adminActiveTab}
        setAdminTab={setAdminActiveTab}
        isAdmin={isAdmin}
      />

      {/* Slogan & brand Footer banner */}
      <footer className="w-full py-8 border-t border-gray-200 dark:border-gray-800/80 bg-gray-50 dark:bg-[#060b08] text-gray-500 dark:text-gray-400 text-xs transition-colors duration-300 pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center gap-4">
          <div className="space-y-1">
            <p className="font-sans font-bold text-sm text-gray-800 dark:text-gray-200">
              Benchmark-T.com — {siteSettings.heroBadge === 'Everything Your Needs' ? translations[language].heroBadge : siteSettings.heroBadge}.
            </p>
            <p className="text-[10px] text-gray-400 select-none">
              <span
                onClick={() => {
                  if (isAdmin) {
                    // Already authenticated this session — go straight in, no re-auth.
                    setCurrentView('admin');
                    setPageRoute('admin');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else {
                    setIsAdminLoginOpen(true);
                  }
                }}
                className="hover:text-blue-500 cursor-pointer font-bold transition-all p-1"
                title="Admin Authentication Portal"
              >
                ©
              </span>{' '}
              {new Date().getFullYear()} Benchmark-T. All rights reserved. High performance computer parts and tech accessories.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-[10px] font-mono">
            <span onClick={() => { setSupportActiveTab('faqs'); setIsSupportOpen(true); }} className="hover:underline cursor-pointer hover:text-blue-600 dark:hover:text-cyan-400 transition-colors">{language === 'ar' ? 'الأسئلة الشائعة' : 'FAQs'}</span>
            <span>•</span>
            <span onClick={() => { setSupportActiveTab('terms'); setIsSupportOpen(true); }} className="hover:underline cursor-pointer hover:text-blue-600 dark:hover:text-cyan-400 transition-colors">{language === 'ar' ? 'شروط الخدمة' : 'Support Terms'}</span>
            <span>•</span>
            <span onClick={() => { setSupportActiveTab('privacy'); setIsSupportOpen(true); }} className="hover:underline cursor-pointer hover:text-blue-600 dark:hover:text-cyan-400 transition-colors">{language === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}</span>
          </div>
        </div>
      </footer>

      {/* Support Hub Modal */}
      <SupportModal 
        isOpen={isSupportOpen} 
        onClose={() => setIsSupportOpen(false)} 
        activeTab={supportActiveTab} 
        language={language} 
      />

      {/* Hidden Admin Login Modal */}
      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={enterAdminSession}
        language={language}
      />

    </div>
  );
}

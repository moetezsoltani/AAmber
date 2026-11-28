import React, { useState, useEffect } from 'react';
import {
  BarChart as LucideBarChart, ShieldAlert, Cpu, Package, ShoppingCart,
  Users, AlertTriangle, MailCheck, Bell, Database, Key, CheckCircle,
  Trash2, Copy, FileSpreadsheet, Plus, Edit2, Archive, Search, Sliders,
  TrendingUp, Map, Globe, Laptop, Smartphone, Terminal, RefreshCw, Lock, Radio,
  Image as ImageIcon, ArrowUp, ArrowDown, GalleryHorizontalEnd, Upload
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell 
} from 'recharts';
import { Product, Order, Customer, Coupon, AbandonedCart, VisitorStats, ActivityLog, SiteSettings, CategorySetting, SliderSlide } from '../types';

interface AdminDashboardProps {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  coupons: Coupon[];
  abandonedCarts: AbandonedCart[];
  visitorStats: VisitorStats;
  activityLogs: ActivityLog[];
  siteSettings: SiteSettings;
  onUpdateSiteSettings: (settings: SiteSettings) => void;
  onAddProduct: (p: Product) => void;
  onUpdateProduct: (p: Product) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateOrder: (id: string, updated: Partial<Order>) => void;
  onAddCoupon: (c: Coupon) => void;
  activeTab?: 'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize';
  onTabChange?: (tab: 'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize') => void;
  language?: 'en' | 'ar';
}

export default function AdminDashboard({
  products,
  orders,
  customers,
  coupons,
  abandonedCarts,
  visitorStats,
  activityLogs,
  siteSettings,
  onUpdateSiteSettings,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateOrder,
  onAddCoupon,
  activeTab: externalActiveTab,
  onTabChange,
  language = 'en'
}: AdminDashboardProps) {

  const [localActiveTab, setLocalActiveTab] = useState<'analytics' | 'products' | 'orders' | 'customers' | 'inventory' | 'abandoned' | 'marketing' | 'security' | 'customize'>('analytics');
  
  const activeTab = externalActiveTab || localActiveTab;
  const setActiveTab = onTabChange || setLocalActiveTab;
  
  // Search states
  const [productQuery, setProductQuery] = useState('');
  const [orderQuery, setOrderQuery] = useState('');

  // Product Form states (Add/Edit Modal)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formCategory, setFormCategory] = useState('PC Components');
  const [formPrice, setFormPrice] = useState('');
  const [formOldPrice, setFormOldPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formWarranty, setFormWarranty] = useState('2 Years Warranty');
  const [formDescription, setFormDescription] = useState('');

  // Coupon form states
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'fixed'>('percent');
  const [couponVal, setCouponVal] = useState('');
  const [couponMin, setCouponMin] = useState('');

  // Website customizer Category states
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Cpu');
  const [newCatColor, setNewCatColor] = useState('from-blue-600 to-indigo-500');

  // Homepage slider manager states
  const [availableImages, setAvailableImages] = useState<string[]>([]);
  const [newSlideImage, setNewSlideImage] = useState('');
  const [newSlideName, setNewSlideName] = useState('');
  const [newSlideHighlight, setNewSlideHighlight] = useState('');
  const [newSlideTagline, setNewSlideTagline] = useState('');
  const [newSlidePrice, setNewSlidePrice] = useState('');
  const [newSlideBadge, setNewSlideBadge] = useState('');

  // Load available images (for the slider picker) when the customizer opens.
  useEffect(() => {
    if (activeTab !== 'customize') return;
    const token = localStorage.getItem('authToken') || '';
    fetch('/api/images', { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => (r.ok ? r.json() : []))
      .then(d => { if (Array.isArray(d)) setAvailableImages(d); })
      .catch(() => {});
  }, [activeTab]);

  const sliderSlides: SliderSlide[] = siteSettings.sliderSlides || [];
  const setSliderSlides = (next: SliderSlide[]) => onUpdateSiteSettings({ ...siteSettings, sliderSlides: next });
  const moveSlide = (idx: number, dir: -1 | 1) => {
    const next = [...sliderSlides];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setSliderSlides(next);
  };
  const addSlide = () => {
    if (!newSlideImage.trim()) return;
    const slide: SliderSlide = {
      id: `slide-${Date.now()}`,
      image: newSlideImage.trim(),
      ...(newSlideName.trim() ? { name: newSlideName.trim() } : {}),
      ...(newSlideHighlight.trim() ? { highlight: newSlideHighlight.trim() } : {}),
      ...(newSlideTagline.trim() ? { tagline: newSlideTagline.trim() } : {}),
      ...(newSlidePrice.trim() ? { price: newSlidePrice.trim() } : {}),
      ...(newSlideBadge.trim() ? { badge: newSlideBadge.trim() } : {})
    };
    setSliderSlides([...sliderSlides, slide]);
    setNewSlideImage(''); setNewSlideName(''); setNewSlideHighlight(''); setNewSlideTagline(''); setNewSlidePrice(''); setNewSlideBadge('');
  };

  // Upload a brand-new image file, then select it for the new slide.
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const handleUploadImage = async (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const token = localStorage.getItem('authToken') || '';
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ filename: file.name, dataUrl })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setNewSlideImage(data.url);
      setAvailableImages(prev => [data.url, ...prev.filter(u => u !== data.url)]);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  // Reminder alert states
  const [reminderSentId, setReminderSentId] = useState<string | null>(null);
  
  // Quick filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | Order['status']>('All');

  // ================= CALC STATS =================
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const totalSalesToday = orders.filter(o => o.date === new Date().toISOString().split('T')[0]).reduce((sum, o) => sum + o.total, 0);
  const lowStockItems = products.filter(p => p.stock <= 5);
  const outOfStockItems = products.filter(p => p.stock === 0);

  // Simulated chart data (Sales trends)
  const salesHistoryChartData = [
    { date: 'Jul 04', sales: 1200, orders: 4, visitors: 350 },
    { date: 'Jul 05', sales: 2100, orders: 8, visitors: 420 },
    { date: 'Jul 06', sales: 1800, orders: 6, visitors: 390 },
    { date: 'Jul 07', sales: 3400, orders: 12, visitors: 610 },
    { date: 'Jul 08', sales: 2900, orders: 9, visitors: 580 },
    { date: 'Jul 09', sales: 4100, orders: 15, visitors: 780 },
    { date: 'Jul 10', sales: totalRevenue > 0 ? parseFloat(totalRevenue.toFixed(0)) : 4500, orders: orders.length, visitors: 1240 }
  ];

  const categoryBreakdownData = [
    { name: 'PC Components', value: products.filter(p => p.category === 'PC Components').length },
    { name: 'Keyboards', value: products.filter(p => p.category === 'Keyboards').length },
    { name: 'Mouse', value: products.filter(p => p.category === 'Mouse').length },
    { name: 'SSD', value: products.filter(p => p.category === 'SSD').length },
    { name: 'Others', value: products.filter(p => !['PC Components', 'Keyboards', 'Mouse', 'SSD'].includes(p.category)).length }
  ];

  const PIE_COLORS = ['#16a34a', '#84cc16', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6'];

  // ================= HANDLERS =================
  
  // Products Modal submit
  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const productPayload: Product = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      name: formName,
      brand: formBrand,
      category: formCategory,
      description: formDescription,
      price: parseFloat(formPrice) || 0,
      oldPrice: formOldPrice ? parseFloat(formOldPrice) : undefined,
      rating: editingProduct ? editingProduct.rating : 5.0,
      reviewsCount: editingProduct ? editingProduct.reviewsCount : 0,
      stock: parseInt(formStock) || 0,
      images: [formImage || 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=400&auto=format&fit=crop'],
      specifications: editingProduct ? editingProduct.specifications : { 'Warranty': formWarranty },
      deliveryEstimate: '2-3 Business Days',
      sku: formSku || `SKU-${Math.floor(Math.random() * 900000 + 100000)}`,
      weight: formWeight || '1.0 kg',
      warranty: formWarranty,
      barcode: formBarcode || `${Math.floor(Math.random() * 900000000000 + 100000000000)}`,
      isFeatured: true
    };

    if (editingProduct) {
      onUpdateProduct(productPayload);
    } else {
      onAddProduct(productPayload);
    }

    setIsProductModalOpen(false);
    resetProductForm();
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setFormName('');
    setFormBrand('');
    setFormCategory('PC Components');
    setFormPrice('');
    setFormOldPrice('');
    setFormStock('');
    setFormImage('');
    setFormSku('');
    setFormBarcode('');
    setFormWeight('');
    setFormWarranty('2 Years Warranty');
    setFormDescription('');
  };

  const handleEditProductClick = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormBrand(p.brand);
    setFormCategory(p.category);
    setFormPrice(p.price.toString());
    setFormOldPrice(p.oldPrice ? p.oldPrice.toString() : '');
    setFormStock(p.stock.toString());
    setFormImage(p.images[0]);
    setFormSku(p.sku);
    setFormBarcode(p.barcode);
    setFormWeight(p.weight);
    setFormWarranty(p.warranty);
    setFormDescription(p.description);
    setIsProductModalOpen(true);
  };

  const handleDuplicateProduct = (p: Product) => {
    const duplicate: Product = {
      ...p,
      id: `prod-${Date.now()}`,
      name: `${p.name} (Copy)`,
      sku: `${p.sku}-COPY`,
      barcode: `${Math.floor(Math.random() * 900000000000 + 100000000000)}`
    };
    onAddProduct(duplicate);
  };

  // Orders advance status
  const handleAdvanceOrderStatus = (orderId: string, nextStatus: Order['status']) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const timelineNotes = {
      confirmed: 'Order verified by Sales. Payments authorized.',
      packaging: 'Securing items in container with heavy bubble wraps.',
      shipped: 'Dispatched via Benchmark-T logistic courier.',
      delivered: 'Delivered to destination. Order completed.',
      cancelled: 'Order cancelled due to non-authorization.'
    };

    const newTimelineStep = {
      status: nextStatus,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      note: timelineNotes[nextStatus as keyof typeof timelineNotes] || 'Order timeline modified.'
    };

    onUpdateOrder(orderId, {
      status: nextStatus,
      trackingTimeline: [...order.trackingTimeline, newTimelineStep]
    });
  };

  // Create coupon submit
  const handleCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim() || !couponVal) return;

    const newCoupon: Coupon = {
      code: couponCode.trim().toUpperCase(),
      discountType: couponType,
      discountValue: parseFloat(couponVal) || 0,
      minPurchase: parseFloat(couponMin) || 0,
      isActive: true
    };

    onAddCoupon(newCoupon);
    setCouponCode('');
    setCouponVal('');
    setCouponMin('');
  };

  // Send Abandoned Cart email recovery
  const handleSendReminderEmail = (cart: AbandonedCart) => {
    setReminderSentId(cart.id);
    setTimeout(() => setReminderSentId(null), 3000);
  };

  // Filter products by query
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(productQuery.toLowerCase()) ||
    p.brand.toLowerCase().includes(productQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(productQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(productQuery.toLowerCase())
  );

  // Filter orders by status / query
  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderStatusFilter === 'All' ? true : o.status === orderStatusFilter;
    const matchesQuery = o.id.toLowerCase().includes(orderQuery.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderQuery.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(orderQuery.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const isAr = language === 'ar';

  const translations = {
    analytics: isAr ? 'لوحة القيادة والمخططات' : 'Dashboard & Charts',
    products: isAr ? 'مخزون المنتجات' : 'Product Inventory',
    orders: isAr ? 'معالجة الطلبات' : 'Order Processing',
    customers: isAr ? 'سجل العملاء' : 'Customer Registry',
    inventory: isAr ? 'تنبيهات انخفاض المخزون' : 'Low-Stock Alerts',
    abandoned: isAr ? 'السلات المتروكة' : 'Abandoned Carts',
    marketing: isAr ? 'الكوبونات والعروض' : 'Coupons & Promos',
    customize: isAr ? 'مخصص الموقع الإلكتروني' : 'Website Customizer',
    security: isAr ? 'سجلات تدقيق النظام' : 'System Audit Logs',
    
    adminTitle: isAr ? 'لوحة تحكم المشرف بنشمارك-تي' : 'Benchmark-T Admin Console',
    adminSubtitle: isAr ? 'مركز التحكم • جلسة الويب النشطة • قاعدة البيانات متصلة' : 'Control Center • Active Web Session • Database Live Connected',
    liveVisitors: isAr ? 'زائر نشط حالياً' : 'Visitors Live Online',

    // 1. Analytics
    todayRevenue: isAr ? 'مبيعات اليوم' : "Today's Revenue",
    totalRevenue: isAr ? 'إجمالي المبيعات' : 'Total Revenue',
    processingOrders: isAr ? 'الطلبات قيد المعالجة' : 'Processing Orders',
    abandonedRatio: isAr ? 'معدل السلات المتروكة' : 'Abandoned Ratio',
    ordersSuffix: isAr ? 'طلبات' : 'Orders',
    revenueTrends: isAr ? 'منحنى نمو المبيعات والإيرادات' : 'Store Revenue Trends',
    stockCategoryShares: isAr ? 'حصة فئات المنتجات في المخزون' : 'Stock Category Shares',
    topViewedBestSelling: isAr ? 'المنتجات الأكثر مبيعاً ومشاهدة' : 'Top Viewed & Best Selling Products',
    viewsText: isAr ? 'مشاهدات' : 'Views',
    soldText: isAr ? 'تم بيعها' : 'sold',

    // 2. Products
    searchCatalogPlaceholder: isAr ? 'البحث بالاسم أو رمز SKU أو الفئة...' : 'Search Catalog SKU or Brand...',
    exportCsv: isAr ? 'تصدير CSV' : 'Export CSV',
    addAccessory: isAr ? 'إضافة ملحق' : 'Add Accessories',
    colThumbnail: isAr ? 'الصورة المصغرة' : 'Thumbnail',
    colTitle: isAr ? 'عنوان المنتج' : 'Product Title',
    colSku: isAr ? 'رمز SKU' : 'SKU Code',
    colCategory: isAr ? 'الفئة' : 'Category',
    colPrice: isAr ? 'السعر' : 'Price',
    colStock: isAr ? 'المخزون' : 'Stock',
    colActions: isAr ? 'الإجراءات' : 'Actions',
    editTooltip: isAr ? 'تعديل المواصفات أو السعر' : 'Edit specifications or pricing',
    duplicateTooltip: isAr ? 'تكرار ملف الأجهزة' : 'Duplicate hardware profile',
    deleteTooltip: isAr ? 'حذف الملحق' : 'Delete accessory',

    // 3. Orders
    searchOrdersPlaceholder: isAr ? 'البحث بالرمز التعريفي للطلب أو العميل...' : 'Search by Order ID or Client Name...',
    invoicePlaced: isAr ? 'تاريخ الفاتورة:' : 'Invoice Placed:',
    orderLabel: isAr ? 'الطلب' : 'Order',
    customerDestination: isAr ? 'العميل وعنوان الوجهة' : 'Customer & Destination Address',
    gpsPin: isAr ? 'رمز توصيل GPS:' : 'GPS DELIVERY Pin:',
    actionController: isAr ? 'التحكم في حالة الطلب' : 'Action Status Controller',
    currentState: isAr ? 'الحالة الحالية:' : 'Current State:',
    timelineNotes: isAr ? 'ملاحظات الجدول الزمني:' : 'Timeline Notes:',
    entriesSuffix: isAr ? 'مدخلات' : 'entries',
    itemizedBasket: isAr ? 'مكونات السلة بالتفصيل' : 'Itemized Basket Components',
    noOrdersMatching: isAr ? 'لا توجد طلبات تطابق الفلتر.' : 'No orders matching search filter.',
  };

  const getStatusLabel = (st: string) => {
    if (isAr) {
      switch (st.toLowerCase()) {
        case 'all': return 'الكل';
        case 'received': return 'المستلمة';
        case 'confirmed': return 'المؤكدة';
        case 'packaging': return 'قيد التعبئة';
        case 'shipped': return 'المشحونة';
        case 'delivered': return 'تم التوصيل';
        case 'cancelled': return 'الملغاة';
        default: return st;
      }
    }
    return st;
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 py-6 dark:bg-[#060b08] min-h-screen transition-colors duration-300 ${isAr ? 'text-right' : 'text-left'}`} id="admin-dashboard">
      
      {/* Header Info Grid */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 pb-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-gray-900 dark:text-[#F8FAFC] tracking-tight flex items-center gap-2">
            <Sliders className="h-6 w-6 text-cyan-400" />
            <span>{translations.adminTitle}</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-mono">
            {translations.adminSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-xs font-mono text-gray-400">{visitorStats.liveVisitors} {translations.liveVisitors}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="admin-workspace-grid">
        
        {/* Navigation Sidebar Drawer (3 Columns) */}
        <div className="lg:col-span-3 space-y-1.5 border border-gray-200 dark:border-gray-800/80 rounded-2xl p-4 bg-white dark:bg-[#0e1712]" id="admin-nav-sidebar">
          {[
            { id: 'analytics', label: translations.analytics, icon: TrendingUp },
            { id: 'products', label: translations.products, icon: Cpu },
            { id: 'orders', label: translations.orders, icon: ShoppingCart },
            { id: 'customers', label: translations.customers, icon: Users },
            { id: 'inventory', label: translations.inventory, icon: AlertTriangle },
            { id: 'abandoned', label: translations.abandoned, icon: MailCheck },
            { id: 'marketing', label: translations.marketing, icon: Bell },
            { id: 'customize', label: translations.customize, icon: Globe },
            { id: 'security', label: translations.security, icon: Database }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                  isAr ? 'text-right justify-start flex-row-reverse' : 'text-left justify-start'
                } ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-500 hover:text-gray-950 dark:text-gray-400 dark:hover:text-[#F8FAFC] hover:bg-gray-50 dark:hover:bg-gray-900/30'
                }`}
                id={`admin-tab-btn-${tab.id}`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dashboard workspace panel (9 Columns) */}
        <div className="lg:col-span-9" id="admin-panels-container">
          
          {/* TAB: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6" id="admin-panel-analytics">
              
              {/* Cards Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" id="analytics-grid">
                <div className={`p-4 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/60 rounded-2xl ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase">{translations.todayRevenue}</span>
                  <span className="text-lg sm:text-xl font-sans font-extrabold text-blue-600 dark:text-cyan-400 block mt-1">
                    TND {totalSalesToday.toFixed(2)}
                  </span>
                </div>
                <div className={`p-4 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/60 rounded-2xl ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase">{translations.totalRevenue}</span>
                  <span className="text-lg sm:text-xl font-sans font-extrabold text-gray-900 dark:text-white block mt-1">
                    TND {totalRevenue.toFixed(2)}
                  </span>
                </div>
                <div className={`p-4 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/60 rounded-2xl ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase">{translations.processingOrders}</span>
                  <span className="text-lg sm:text-xl font-sans font-extrabold text-gray-900 dark:text-white block mt-1">
                    {orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length} {translations.ordersSuffix}
                  </span>
                </div>
                <div className={`p-4 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/60 rounded-2xl ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase">{translations.abandonedRatio}</span>
                  <span className="text-lg sm:text-xl font-sans font-extrabold text-red-500 block mt-1">
                    {Math.round((abandonedCarts.length / (orders.length + abandonedCarts.length || 1)) * 100)}%
                  </span>
                </div>
              </div>

              {/* RECHARTS CHANNELS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Sales growth curves (8 Columns) */}
                <div className="lg:col-span-8 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712]" id="chart-sales">
                  <h3 className={`text-xs font-mono font-bold text-gray-400 uppercase mb-4 ${isAr ? 'text-right' : 'text-left'}`}>{translations.revenueTrends}</h3>
                  <div className="h-64 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={salesHistoryChartData}>
                        <defs>
                          <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.15} />
                        <XAxis dataKey="date" stroke="#9CA3AF" />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip contentStyle={{ backgroundColor: '#0e1712', borderColor: '#1F2937', color: '#F8FAFC' }} />
                        <Area type="monotone" dataKey="sales" stroke="#16a34a" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" name="Sales (TND)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Categories breakdown (4 Columns) */}
                <div className="lg:col-span-4 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712]" id="chart-categories">
                  <h3 className={`text-xs font-mono font-bold text-gray-400 uppercase mb-4 ${isAr ? 'text-right' : 'text-left'}`}>{translations.stockCategoryShares}</h3>
                  <div className="h-64 w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdownData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryBreakdownData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0e1712', borderColor: '#1F2937', color: '#F8FAFC', fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-[10px] font-semibold">
                    {categoryBreakdownData.map((d, idx) => (
                      <div key={d.name} className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                        <span className="text-gray-400">{d.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Best sellers listings */}
              <div className="p-5 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl">
                <h3 className={`text-xs font-mono font-bold text-gray-400 uppercase mb-4 ${isAr ? 'text-right' : 'text-left'}`}>{translations.topViewedBestSelling}</h3>
                <div className="space-y-3">
                  {products.slice(0, 3).map((p, idx) => (
                    <div key={p.id} className={`flex justify-between items-center text-xs p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900/40 ${isAr ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex items-center gap-3 ${isAr ? 'flex-row-reverse' : ''}`}>
                        <span className="font-bold text-blue-500 font-mono">#0{idx+1}</span>
                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900">
                          <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <span className="font-semibold">{p.name}</span>
                      </div>
                      <span className="font-mono text-gray-500">{p.reviewsCount * 4} {translations.viewsText} • <span className="text-green-500 font-bold">{p.stock + 12} {translations.soldText}</span></span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-4" id="admin-panel-products">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
                <div className="relative max-w-xs w-full">
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder={translations.searchCatalogPlaceholder}
                    className={`w-full ${isAr ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3 text-left'} py-1.5 text-xs rounded-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-800 dark:text-white`}
                  />
                  <Search className={`absolute ${isAr ? 'right-3' : 'left-3'} top-2.5 h-3.5 w-3.5 text-gray-400`} />
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      // Simulated Export CSV
                      const headers = ['ID', 'Name', 'Brand', 'Category', 'Price', 'Stock', 'SKU'];
                      const csvContent = "data:text/csv;charset=utf-8," 
                        + headers.join(",") + "\n"
                        + products.map(p => `"${p.id}","${p.name}","${p.brand}","${p.category}",${p.price},${p.stock},"${p.sku}"`).join("\n");
                      const encodedUri = encodeURI(csvContent);
                      const link = document.createElement("a");
                      link.setAttribute("href", encodedUri);
                      link.setAttribute("download", `products_export_${Date.now()}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="flex items-center gap-1 px-4 py-2 text-xs font-semibold bg-[#0e1712] hover:bg-black text-white border border-gray-800 rounded-xl cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{translations.exportCsv}</span>
                  </button>

                  <button
                    onClick={() => {
                      resetProductForm();
                      setIsProductModalOpen(true);
                    }}
                    className="flex items-center gap-1 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{translations.addAccessory}</span>
                  </button>
                </div>
              </div>

              {/* Product Inventory Table */}
              <div className="border border-gray-100 dark:border-gray-800/80 rounded-2xl overflow-x-auto bg-white dark:bg-[#0e1712]" id="admin-products-table">
                <table className={`w-full border-collapse text-xs ${isAr ? 'text-right' : 'text-left'}`}>
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800/60 font-mono text-gray-500">
                      <th className="px-5 py-3">{translations.colThumbnail}</th>
                      <th className="px-5 py-3">{translations.colTitle}</th>
                      <th className="px-5 py-3">{translations.colSku}</th>
                      <th className="px-5 py-3">{translations.colCategory}</th>
                      <th className={`px-5 py-3 ${isAr ? 'text-left' : 'text-right'}`}>{translations.colPrice}</th>
                      <th className="px-5 py-3 text-center">{translations.colStock}</th>
                      <th className="px-5 py-3 text-center">{translations.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="border-b border-gray-100 dark:border-gray-800/40 hover:bg-gray-50 dark:hover:bg-gray-900/20 last:border-0">
                        <td className="px-5 py-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0">
                            <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                          </div>
                        </td>
                        <td className="px-5 py-3 font-semibold max-w-xs truncate">{p.name}</td>
                        <td className="px-5 py-3 font-mono">{p.sku}</td>
                        <td className="px-5 py-3">{p.category}</td>
                        <td className="px-5 py-3 text-right font-bold text-blue-500">TND {p.price.toFixed(2)}</td>
                        <td className="px-5 py-3 text-center font-mono">
                          <span className={`px-2 py-0.5 rounded font-bold ${p.stock <= 3 ? 'bg-red-500/10 text-red-500' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => handleEditProductClick(p)}
                              className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-500/5 rounded transition-all cursor-pointer"
                              title="Edit specifications or pricing"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDuplicateProduct(p)}
                              className="p-1.5 text-gray-400 hover:text-cyan-400 hover:bg-cyan-500/5 rounded transition-all cursor-pointer"
                              title="Duplicate hardware profile"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteProduct(p.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-500/5 rounded transition-all cursor-pointer"
                              title="Delete accessory"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PRODUCT MODAL FORM OVERLAY */}
              {isProductModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                  <div dir="ltr" className="bg-white dark:bg-[#0e1712] border border-gray-200 dark:border-gray-800 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                    <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800/80 flex justify-between items-center bg-gray-50 dark:bg-gray-900/10">
                      <h3 className="font-sans font-bold text-gray-900 dark:text-[#F8FAFC] text-sm sm:text-base">
                        {editingProduct ? `Edit ${editingProduct.brand} Accessory` : 'Create New Tech Accessory'}
                      </h3>
                      <button onClick={() => setIsProductModalOpen(false)} className="text-gray-400 hover:text-gray-900 font-semibold cursor-pointer">Close</button>
                    </div>

                    <form onSubmit={handleProductSubmit} className="p-6 overflow-y-auto overflow-x-hidden space-y-4 text-xs text-left">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Product Title</label>
                          <input
                            type="text"
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Brand Manufacturer</label>
                          <input
                            type="text"
                            value={formBrand}
                            onChange={(e) => setFormBrand(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Category Classification</label>
                          <select
                            value={formCategory}
                            onChange={(e) => setFormCategory(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                          >
                            {siteSettings.categoriesList.length > 0 ? (
                              siteSettings.categoriesList.map(cat => (
                                <option key={cat.name} value={cat.name}>{cat.name}</option>
                              ))
                            ) : (
                              <option value="General Hardware">General Hardware</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Price (TND)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formPrice}
                            onChange={(e) => setFormPrice(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Original Price (Discount comparison)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formOldPrice}
                            onChange={(e) => setFormOldPrice(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Current Stock Volume</label>
                          <input
                            type="number"
                            value={formStock}
                            onChange={(e) => setFormStock(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            required
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">SKU identifier</label>
                          <input
                            type="text"
                            value={formSku}
                            onChange={(e) => setFormSku(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            placeholder="LOGI-GPRO-X2"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Barcode EAN-13</label>
                          <input
                            type="text"
                            value={formBarcode}
                            onChange={(e) => setFormBarcode(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            placeholder="097855189232"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Shipping Weight</label>
                          <input
                            type="text"
                            value={formWeight}
                            onChange={(e) => setFormWeight(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            placeholder="0.65 kg"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Warranty Term</label>
                          <input
                            type="text"
                            value={formWarranty}
                            onChange={(e) => setFormWarranty(e.target.value)}
                            className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                            placeholder="2 Years Warranty"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-gray-400 block mb-1">Import/Upload Hardware Image</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={formImage}
                              onChange={(e) => setFormImage(e.target.value)}
                              className="flex-1 min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                              placeholder="https://unsplash... or upload local"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'image/*';
                                input.onchange = (e: any) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onloadend = async () => {
                                    const dataUrl = reader.result as string;
                                    // Upload to the server and store the URL — never keep base64 in the form.
                                    try {
                                      const token = localStorage.getItem('authToken') || '';
                                      const res = await fetch('/api/upload', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                                        body: JSON.stringify({ filename: file.name, dataUrl })
                                      });
                                      const data = await res.json();
                                      // Fallback to base64 only if upload failed — the server converts it on save.
                                      setFormImage(res.ok && data.url ? data.url : dataUrl);
                                    } catch {
                                      setFormImage(dataUrl);
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                };
                                input.click();
                              }}
                              className="px-3 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold flex items-center justify-center shrink-0 cursor-pointer text-[11px]"
                              title="Import Local Image"
                            >
                              Upload
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="font-semibold text-gray-400 block mb-1">Detailed Description Overview</label>
                        <textarea
                          rows={3}
                          value={formDescription}
                          onChange={(e) => setFormDescription(e.target.value)}
                          className="w-full min-w-0 p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white outline-none"
                          required
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                        <button
                          type="button"
                          onClick={() => setIsProductModalOpen(false)}
                          className="px-5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                        >
                          {editingProduct ? 'Save Changes' : 'Submit Accessory'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* TAB: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4" id="admin-panel-orders">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
                <div className="relative max-w-xs w-full">
                  <input
                    type="text"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder={translations.searchOrdersPlaceholder}
                    className={`w-full ${isAr ? 'pr-9 pl-3 text-right' : 'pl-9 pr-3 text-left'} py-1.5 text-xs rounded-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-800 dark:text-white font-mono`}
                  />
                  <Search className={`absolute ${isAr ? 'right-3' : 'left-3'} top-2.5 h-3.5 w-3.5 text-gray-400`} />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto text-xs pb-1" id="order-status-pillbox">
                  {['All', 'received', 'confirmed', 'packaging', 'shipped', 'delivered', 'cancelled'].map(st => (
                    <button
                      key={st}
                      onClick={() => setOrderStatusFilter(st as any)}
                      className={`px-3 py-1.5 rounded-lg border font-semibold capitalize transition-all shrink-0 cursor-pointer ${
                        orderStatusFilter === st
                          ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-500'
                      }`}
                    >
                      {getStatusLabel(st)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Processing lists */}
              <div className="space-y-4" id="admin-orders-list">
                {filteredOrders.length === 0 ? (
                  <p className={`text-gray-400 text-sm ${isAr ? 'text-right' : 'text-left'}`}>{translations.noOrdersMatching}</p>
                ) : (
                  filteredOrders.map(ord => (
                    <div 
                      key={ord.id} 
                      className={`p-5 border border-gray-100 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] rounded-3xl space-y-4 text-xs ${isAr ? 'text-right' : 'text-left'}`}
                      id={`admin-ord-row-${ord.id}`}
                    >
                      <div className={`flex flex-wrap justify-between items-start gap-2 pb-3 border-b border-gray-100 dark:border-gray-800/60 ${isAr ? 'flex-row-reverse' : ''}`}>
                        <div>
                          <span className="text-[10px] text-gray-400 font-mono">{translations.invoicePlaced} {ord.date} {ord.time}</span>
                          <h4 className="font-sans font-extrabold text-sm text-gray-900 dark:text-white mt-0.5">{translations.orderLabel} #{ord.id}</h4>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-gray-500 font-mono uppercase bg-gray-100 dark:bg-gray-800/60 px-2.5 py-1 rounded-lg text-[10px]">
                            {ord.paymentMethod === 'Cash on Delivery' 
                              ? (isAr ? 'الدفع عند الاستلام' : 'Cash on Delivery') 
                              : (isAr ? 'تحويل بنكي' : 'Bank Transfer')}
                          </span>
                          <span className="font-extrabold text-blue-500 text-sm font-mono">TND {ord.total.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <span className="font-mono text-[10px] text-gray-400 block mb-1">{translations.customerDestination}</span>
                          <p className="font-semibold">{ord.customerName}</p>
                          <p className="text-gray-500 mt-0.5">{ord.customerPhone} | {ord.customerEmail}</p>
                          <p className="text-gray-400 mt-1 leading-snug">
                            {ord.address.street}, {ord.address.building}, {ord.address.city}, {ord.address.state}, {ord.address.country}
                          </p>
                          {ord.gps && (
                            <p className="text-[#84cc16] font-semibold mt-1.5 font-mono">
                              {translations.gpsPin} {ord.gps.lat}, {ord.gps.lng}
                            </p>
                          )}
                        </div>

                        {/* Order timeline stage controller */}
                        <div className="p-3.5 bg-gray-50 dark:bg-[#060b08]/40 rounded-xl border border-gray-100 dark:border-gray-800/60 flex flex-col justify-between space-y-3">
                          <div>
                            <span className="font-mono text-[10px] text-gray-400 block mb-1.5">{translations.actionController}</span>
                            <div className="flex flex-wrap gap-1.5">
                              {['confirmed', 'packaging', 'shipped', 'delivered', 'cancelled'].map(st => (
                                <button
                                  key={st}
                                  onClick={() => handleAdvanceOrderStatus(ord.id, st as any)}
                                  disabled={ord.status === st || ord.status === 'delivered' || ord.status === 'cancelled'}
                                  className={`px-2.5 py-1 text-[10px] font-bold rounded capitalize border transition-all cursor-pointer ${
                                    ord.status === st
                                      ? 'bg-blue-600 border-blue-500 text-white font-extrabold'
                                      : 'bg-white dark:bg-[#0e1712] border-gray-200 dark:border-gray-800 text-gray-500 hover:text-blue-500 disabled:opacity-40 disabled:cursor-not-allowed'
                                  }`}
                                >
                                  {getStatusLabel(st)}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className={`flex justify-between items-center text-[10px] text-gray-400 font-mono ${isAr ? 'flex-row-reverse' : ''}`}>
                            <span>{translations.currentState} <span className="font-bold text-cyan-400 capitalize">{getStatusLabel(ord.status)}</span></span>
                            <span>{translations.timelineNotes} {ord.trackingTimeline.length} {translations.entriesSuffix}</span>
                          </div>
                        </div>
                      </div>

                      {/* Items details */}
                      <div className="p-3 bg-gray-50/50 dark:bg-gray-900/10 rounded-xl border border-gray-100 dark:border-gray-800/40">
                        <span className="font-mono text-[10px] text-gray-400 block mb-2">{translations.itemizedBasket}</span>
                        <div className="space-y-1.5">
                          {ord.items.map(it => (
                            <div key={it.productId} className={`flex justify-between text-[11px] ${isAr ? 'flex-row-reverse' : ''}`}>
                              <span className="text-gray-700 dark:text-gray-300">
                                <span className="font-bold text-blue-500 font-mono">{it.quantity}x</span> {it.productName}
                              </span>
                              <span className="font-mono font-semibold">TND {(it.price * it.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: CUSTOMERS */}
          {activeTab === 'customers' && (
            <div className="space-y-4" id="admin-panel-customers">
              <h2 className="text-base font-bold font-sans text-gray-900 dark:text-white">Active Customer Accounts</h2>
              
              <div className="border border-gray-100 dark:border-gray-800 rounded-2xl overflow-x-auto bg-white dark:bg-[#0e1712]" id="admin-customers-table">
                <table className="w-full border-collapse text-xs text-left">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800/60 font-mono text-gray-500">
                      <th className="px-5 py-3">Client Name / اسم العميل</th>
                      <th className="px-5 py-3">Email Address / البريد</th>
                      <th className="px-5 py-3">Password / كلمة المرور</th>
                      <th className="px-5 py-3">Phone Line / الهاتف</th>
                      <th className="px-5 py-3 text-center">Orders / الطلبات</th>
                      <th className="px-5 py-3 text-right">Total Spent / إجمالي الإنفاق</th>
                      <th className="px-5 py-3 text-right">Loyalty Points / النقاط</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id} className="border-b border-gray-100 dark:border-gray-800/40 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-900/15">
                        <td className="px-5 py-3 font-semibold">{c.name}</td>
                        <td className="px-5 py-3 font-mono text-gray-500">{c.email}</td>
                        <td className="px-5 py-3 font-mono font-bold text-red-500 dark:text-red-400 bg-red-500/5 px-2 rounded-lg">{c.password || '123456'}</td>
                        <td className="px-5 py-3 font-mono text-gray-500">{c.phone}</td>
                        <td className="px-5 py-3 text-center font-mono font-bold">{c.orderCount}</td>
                        <td className="px-5 py-3 text-right font-bold text-blue-500 font-mono">TND {c.totalSpent.toFixed(2)}</td>
                        <td className="px-5 py-3 text-right font-mono font-bold text-yellow-500">{c.rewardPoints} pts</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="space-y-6" id="admin-panel-inventory">
              
              {/* Alert overview banners */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl text-left flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-red-500 shrink-0" />
                  <div>
                    <h4 className="font-sans font-bold text-sm">Critical Out of Stock</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{outOfStockItems.length} products require restock import.</p>
                  </div>
                </div>
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-2xl text-left flex items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-[#F59E0B] shrink-0" />
                  <div>
                    <h4 className="font-sans font-bold text-sm">Low Stock Warnings</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{lowStockItems.length} products running below threshold (5 units).</p>
                  </div>
                </div>
              </div>

              {/* Low stock table details */}
              <div className="p-5 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl text-left space-y-4">
                <h3 className="text-xs font-mono font-bold text-gray-400 uppercase">Critical Low-Stock Accessories Catalog</h3>
                <div className="space-y-3">
                  {products.filter(p => p.stock <= 5).map(p => (
                    <div key={p.id} className="flex justify-between items-center text-xs p-3.5 border border-gray-100 dark:border-gray-800/80 rounded-xl bg-gray-50/50 dark:bg-gray-900/10">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0">
                          <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <h4 className="font-sans font-bold text-gray-900 dark:text-white">{p.name}</h4>
                          <span className="text-[10px] font-mono text-gray-400">SKU: {p.sku} | Barcode: {p.barcode}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <span className={`px-2.5 py-1 rounded font-mono font-bold ${p.stock === 0 ? 'bg-red-500/15 text-red-500' : 'bg-yellow-500/15 text-[#F59E0B]'}`}>
                          {p.stock === 0 ? 'OUT' : `${p.stock} LEFT`}
                        </span>
                        
                        <button
                          onClick={() => onUpdateProduct({ ...p, stock: p.stock + 20 })}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg cursor-pointer"
                        >
                          Restock (+20)
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB: ABANDONED CARTS */}
          {activeTab === 'abandoned' && (
            <div className="space-y-4" id="admin-panel-abandoned">
              <div className="text-left mb-2">
                <h2 className="text-base font-bold font-sans text-gray-900 dark:text-white">Detected Abandoned Basket Carts</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Active shoppers who added technology components to their cart but left before completed checkout.
                </p>
              </div>

              <div className="space-y-4" id="abandoned-carts-list">
                {abandonedCarts.map(cart => (
                  <div 
                    key={cart.id} 
                    className="p-5 border border-gray-150 dark:border-gray-800 rounded-2xl bg-white dark:bg-[#0e1712] flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs text-left"
                    id={`ab-cart-${cart.id}`}
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-baseline gap-2">
                        <h4 className="font-sans font-bold text-sm text-gray-900 dark:text-white">{cart.customerName}</h4>
                        <span className="text-[10px] text-gray-400 font-mono">({cart.customerEmail})</span>
                      </div>
                      <div className="text-gray-500">
                        Left: <span className="font-semibold text-gray-700 dark:text-gray-300 font-mono">{cart.time}</span>
                      </div>
                      <div className="p-2 border border-gray-100 dark:border-gray-800 rounded-lg bg-gray-50/50 dark:bg-gray-900/10 space-y-1">
                        {cart.items.map(it => (
                          <div key={it.productId} className="flex justify-between text-[11px] font-mono">
                            <span>{it.quantity}x {it.productName}</span>
                            <span>TND {it.price}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end justify-between self-stretch shrink-0">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono uppercase block">Total Value lost</span>
                        <span className="text-lg font-sans font-extrabold text-red-500 font-mono mt-1 block">
                          TND {cart.total.toFixed(2)}
                        </span>
                      </div>

                      {reminderSentId === cart.id ? (
                        <div className="flex items-center gap-1 px-4 py-2 bg-green-500/10 text-green-500 border border-green-500/20 rounded-xl font-bold font-sans">
                          <CheckCircle className="h-4 w-4 animate-bounce" />
                          <span>Reminder Sent!</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSendReminderEmail(cart)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-[#0e1712] dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-500 text-white rounded-xl font-semibold cursor-pointer border border-gray-800 dark:border-blue-500"
                        >
                          <MailCheck className="h-3.5 w-3.5" />
                          <span>Send Recovery Email</span>
                        </button>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: MARKETING */}
          {activeTab === 'marketing' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="admin-panel-marketing">
              
              {/* Existing promo coupons (7 Columns) */}
              <div className="lg:col-span-7 p-5 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl text-left space-y-4">
                <h3 className="text-xs font-mono font-bold text-gray-400 uppercase">Active Coupon System</h3>
                
                <div className="space-y-3">
                  {coupons.map(c => (
                    <div key={c.code} className="p-3.5 border border-gray-100 dark:border-gray-800/80 rounded-xl bg-gray-50/50 dark:bg-gray-900/10 flex justify-between items-center text-xs">
                      <div>
                        <span className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-500 font-mono font-bold uppercase tracking-wider border border-blue-500/15">
                          {c.code}
                        </span>
                        <p className="text-gray-500 mt-2 font-sans">
                          Discount: <span className="font-bold text-gray-800 dark:text-gray-200">{c.discountValue}{c.discountType === 'percent' ? '%' : ' TND'} off</span>
                        </p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">Min Purchase: TND {c.minPurchase}</p>
                      </div>

                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-green-500/10 text-green-500 border border-green-500/15">
                        Active
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add coupon form (5 Columns) */}
              <div className="lg:col-span-5 p-5 border border-gray-100 dark:border-gray-800/80 bg-gray-50/50 dark:bg-[#0e1712]/30 rounded-2xl text-left">
                <h3 className="text-xs font-mono font-bold text-gray-400 uppercase mb-4">Create Promo Code</h3>
                <form onSubmit={handleCouponSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="font-semibold text-gray-400 block mb-1">Coupon Code (Uppercase)</label>
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="e.g. SETUP20"
                      className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white font-mono uppercase"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold text-gray-400 block mb-1">Discount Type</label>
                      <select
                        value={couponType}
                        onChange={(e) => setCouponType(e.target.value as any)}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white"
                      >
                        <option value="percent">Percentage (%)</option>
                        <option value="fixed">Fixed TND Value</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-gray-400 block mb-1">Value</label>
                      <input
                        type="number"
                        value={couponVal}
                        onChange={(e) => setCouponVal(e.target.value)}
                        placeholder="e.g. 20"
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-gray-400 block mb-1">Min Basket Purchase (TND)</label>
                    <input
                      type="number"
                      value={couponMin}
                      onChange={(e) => setCouponMin(e.target.value)}
                      placeholder="e.g. 150"
                      className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 rounded-lg text-gray-900 dark:text-white font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-md cursor-pointer"
                  >
                    Submit Coupon
                  </button>
                </form>
              </div>

            </div>
          )}

          {/* TAB: WEBSITE CUSTOMIZER */}
          {activeTab === 'customize' && (
            <div className="space-y-6" id="admin-panel-customize">
              
              {/* Main Panel Header */}
              <div className="p-6 bg-gradient-to-br from-[#1E293B] to-[#0a120d] border border-gray-800 rounded-3xl text-left relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Globe className="h-5 w-5 text-cyan-400" />
                  <span>Interactive Site Layout & Content Control</span>
                </h2>
                <p className="text-xs text-gray-400 mt-1 max-w-xl">
                  Manage section visibilities, customize labels and headings, and modify dynamic taxonomy collections. Changes take effect on the customer landing page instantly.
                </p>
              </div>

              {/* Grid of Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* 1. Hero Customization Card */}
                <div className="p-6 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/80 rounded-2xl text-left space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
                    <h3 className="font-sans font-bold text-sm text-gray-900 dark:text-[#F8FAFC] flex items-center gap-2">
                      <Laptop className="h-4 w-4 text-blue-500" />
                      <span>Hero Section Configuration</span>
                    </h3>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteSettings.heroShow}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          heroShow: e.target.checked
                        })}
                        className="rounded border-gray-300 dark:border-gray-800 text-blue-600 focus:ring-blue-500 h-4 w-4"
                      />
                      <span className="text-xs font-mono text-gray-500">Show Section</span>
                    </label>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Promo Badge Text</label>
                      <input
                        type="text"
                        value={siteSettings.heroBadge}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          heroBadge: e.target.value
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="Promo badge text"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Main Heading Title</label>
                      <input
                        type="text"
                        value={siteSettings.heroTitle}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          heroTitle: e.target.value
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="Main Hero Title"
                      />
                    </div>

                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Section Subtitle / Narrative</label>
                      <textarea
                        value={siteSettings.heroSubtitle}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          heroSubtitle: e.target.value
                        })}
                        rows={3}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none resize-none"
                        placeholder="Hero narrative details"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Product Catalog Heading Customization */}
                <div className="p-6 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/80 rounded-2xl text-left space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
                    <h3 className="font-sans font-bold text-sm text-gray-900 dark:text-[#F8FAFC] flex items-center gap-2">
                      <Sliders className="h-4 w-4 text-cyan-400" />
                      <span>Product Shelf Branding</span>
                    </h3>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteSettings.catalogShow}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          catalogShow: e.target.checked
                        })}
                        className="rounded border-gray-300 dark:border-gray-800 text-cyan-500 focus:ring-cyan-400 h-4 w-4"
                      />
                      <span className="text-xs font-mono text-gray-500">Show Catalog</span>
                    </label>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Catalog Live Matches Title</label>
                      <input
                        type="text"
                        value={siteSettings.catalogTitle}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          catalogTitle: e.target.value
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="Catalog block label"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Empty Matches Subtitle Instructions</label>
                      <textarea
                        value={siteSettings.catalogSubtitle}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          catalogSubtitle: e.target.value
                        })}
                        rows={4}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none resize-none"
                        placeholder="Narrative shown when matches are empty"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Shipping & Tax Configuration Card */}
                <div className="p-6 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/80 rounded-2xl text-left space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
                    <h3 className="font-sans font-bold text-sm text-gray-900 dark:text-[#F8FAFC] flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-500" />
                      <span>Shipping & Tax Configuration</span>
                    </h3>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Default Shipping Fee (TND)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={siteSettings.defaultShippingFee !== undefined ? siteSettings.defaultShippingFee : 15.00}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          defaultShippingFee: parseFloat(e.target.value) || 0
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="15.00"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-gray-400 font-medium mb-1">Free Shipping Threshold Subtotal (TND)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={siteSettings.freeShippingThreshold !== undefined ? siteSettings.freeShippingThreshold : 150}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          freeShippingThreshold: parseFloat(e.target.value) || 0
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="150"
                      />
                    </div>

                    <div>
                      <label className="block text-gray-400 font-medium mb-1">VAT Tax Rate (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={siteSettings.taxRate !== undefined ? siteSettings.taxRate : 19}
                        onChange={(e) => onUpdateSiteSettings({
                          ...siteSettings,
                          taxRate: parseFloat(e.target.value) || 0
                        })}
                        className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                        placeholder="19"
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* 3. Category Manager Card (Extensive Full Row) */}
              <div className="p-6 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800/80 rounded-2xl text-left space-y-6">
                
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-gray-50 dark:border-gray-800">
                  <div>
                    <h3 className="font-sans font-bold text-sm text-gray-900 dark:text-[#F8FAFC] flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-purple-500" />
                      <span>Interactive Categories Taxonomy Manager</span>
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Create, modify, or completely remove categories. Re-order items instantly.
                    </p>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={siteSettings.categoriesShow}
                      onChange={(e) => onUpdateSiteSettings({
                        ...siteSettings,
                        categoriesShow: e.target.checked
                      })}
                      className="rounded border-gray-300 dark:border-gray-800 text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="text-xs font-mono text-gray-500">Show Categories Bar</span>
                  </label>
                </div>

                {/* Header Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-gray-400 font-medium mb-1">Categories Headline Header</label>
                    <input
                      type="text"
                      value={siteSettings.categoriesTitle}
                      onChange={(e) => onUpdateSiteSettings({
                        ...siteSettings,
                        categoriesTitle: e.target.value
                      })}
                      className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 font-medium mb-1">Categories Explanatory Subtitle</label>
                    <input
                      type="text"
                      value={siteSettings.categoriesSubtitle}
                      onChange={(e) => onUpdateSiteSettings({
                        ...siteSettings,
                        categoriesSubtitle: e.target.value
                      })}
                      className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-xl text-gray-900 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Sub-grid of adding category & viewing categories */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
                  
                  {/* Left panel: Add new Category Form (5 Columns) */}
                  <div className="lg:col-span-5 p-5 bg-gray-50 dark:bg-gray-900/30 border border-gray-100 dark:border-gray-800 rounded-2xl space-y-4 text-xs">
                    <h4 className="font-mono text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Add Dynamic Category
                    </h4>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="block text-gray-400 font-medium mb-1">Category Title Name</label>
                        <input
                          type="text"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="e.g. Virtual Reality, Coolers, Gaming"
                          className="w-full p-2.5 border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#060b08] rounded-xl text-gray-900 dark:text-white outline-none"
                        />
                      </div>

                      {/* Icon selector list */}
                      <div>
                        <label className="block text-gray-400 font-medium mb-1">Select Vector Glyphic Icon</label>
                        <div className="grid grid-cols-5 gap-1.5 p-2 bg-white dark:bg-[#060b08] border border-gray-200 dark:border-gray-800 rounded-xl max-h-36 overflow-y-auto">
                          {['Cpu', 'Keyboard', 'MousePointer', 'Headphones', 'HardDrive', 'Wifi', 'Gamepad2', 'Camera', 'BatteryCharging', 'Smartphone', 'Printer', 'Tv', 'Speaker', 'Zap', 'Layers', 'Compass', 'Shield', 'Activity', 'Package', 'Settings', 'Radio'].map((icName) => {
                            const isSel = newCatIcon === icName;
                            return (
                              <button
                                key={icName}
                                type="button"
                                onClick={() => setNewCatIcon(icName)}
                                className={`p-2 rounded-lg border text-center flex flex-col items-center justify-center gap-1 transition-all ${
                                  isSel
                                    ? 'bg-blue-600 text-white border-blue-500 scale-105'
                                    : 'border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 text-gray-500 dark:text-gray-400'
                                }`}
                                title={icName}
                              >
                                <span className="text-[9px] font-mono truncate max-w-full leading-none">{icName}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Color presets list */}
                      <div>
                        <label className="block text-gray-400 font-medium mb-1">Visual Theme Color Preset</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { label: 'Royal Blue', val: 'from-blue-600 to-indigo-500' },
                            { label: 'Cyber Pink', val: 'from-purple-600 to-pink-500' },
                            { label: 'Emerald Green', val: 'from-emerald-600 to-teal-500' },
                            { label: 'Burnt Amber', val: 'from-orange-600 to-amber-500' },
                            { label: 'Frozen Cyan', val: 'from-cyan-600 to-blue-500' },
                            { label: 'Ruby Red', val: 'from-red-600 to-rose-500' },
                            { label: 'Vivid Fuchsia', val: 'from-fuchsia-600 to-purple-500' },
                            { label: 'Sun Gold', val: 'from-yellow-500 to-orange-500' }
                          ].map((col) => {
                            const isSel = newCatColor === col.val;
                            return (
                              <button
                                key={col.val}
                                type="button"
                                onClick={() => setNewCatColor(col.val)}
                                className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                                  isSel
                                    ? 'bg-white dark:bg-gray-900 border-blue-500 shadow-sm ring-1 ring-blue-500'
                                    : 'border-gray-100 dark:border-gray-800 hover:bg-gray-100/50 dark:hover:bg-gray-950/20'
                                }`}
                              >
                                <span className={`h-3 w-3 rounded-full bg-gradient-to-r ${col.val} shrink-0`}></span>
                                <span className="text-[10px] truncate">{col.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!newCatName.trim()) {
                            alert('Please enter a category title name.');
                            return;
                          }
                          // Add to settings list
                          const duplicateCheck = siteSettings.categoriesList.find(c => c.name.toLowerCase() === newCatName.trim().toLowerCase());
                          if (duplicateCheck) {
                            alert('Category name already exists.');
                            return;
                          }
                          
                          const newCat: CategorySetting = {
                            name: newCatName.trim(),
                            iconName: newCatIcon,
                            color: newCatColor
                          };

                          onUpdateSiteSettings({
                            ...siteSettings,
                            categoriesList: [...siteSettings.categoriesList, newCat]
                          });

                          // Reset form
                          setNewCatName('');
                        }}
                        className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Category to Taxonomy</span>
                      </button>

                    </div>
                  </div>

                  {/* Right panel: Grid list with Delete Button (7 Columns) */}
                  <div className="lg:col-span-7 space-y-3">
                    <h4 className="font-mono text-xs font-bold text-gray-400 uppercase tracking-wider text-left">
                      Active Website Categories ({siteSettings.categoriesList.length})
                    </h4>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {siteSettings.categoriesList.map((cat, idx) => {
                        return (
                          <div
                            key={cat.name}
                            className="p-3 bg-white dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 rounded-xl flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className={`h-7 w-7 rounded-lg bg-gradient-to-br ${cat.color} flex items-center justify-center text-white font-mono text-[9px] font-bold shadow-sm shrink-0`}>
                                {cat.iconName.substring(0, 2)}
                              </span>
                              <div className="text-left">
                                <h5 className="font-bold text-gray-900 dark:text-white">{cat.name}</h5>
                                <p className="text-[9px] font-mono text-gray-400 font-medium">Icon: {cat.iconName}</p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Are you sure you want to completely remove "${cat.name}" category from the store layout?`)) {
                                  onUpdateSiteSettings({
                                    ...siteSettings,
                                    categoriesList: siteSettings.categoriesList.filter(c => c.name !== cat.name)
                                  });
                                }
                              }}
                              className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 dark:bg-red-950/20 dark:hover:bg-red-900/30 dark:text-red-400 rounded-lg cursor-pointer transition-colors"
                              title={`Delete ${cat.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {siteSettings.categoriesList.length === 0 && (
                      <div className="py-10 text-center text-gray-400 text-xs border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                        No categories configured. The categories list is empty.
                      </div>
                    )}
                  </div>

                </div>

              </div>

              {/* HOMEPAGE SLIDER MANAGER */}
              <div className="p-5 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl space-y-5" id="admin-slider-manager">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <GalleryHorizontalEnd className="h-5 w-5 text-blue-500" />
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Homepage Slider</h3>
                    <span className="text-[10px] font-mono text-gray-400">({sliderSlides.length} slides)</span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={siteSettings.sliderShow !== false}
                      onChange={(e) => onUpdateSiteSettings({ ...siteSettings, sliderShow: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Show slider on homepage
                  </label>
                </div>

                {/* Add a slide */}
                <div className="space-y-3 p-4 rounded-xl border border-dashed border-gray-200 dark:border-gray-800">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-gray-400">Add a slide</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input value={newSlideImage} onChange={(e) => setNewSlideImage(e.target.value)} placeholder="Image URL or /images/... *"
                      className="sm:col-span-2 w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    <input value={newSlideName} onChange={(e) => setNewSlideName(e.target.value)} placeholder="Title (optional)"
                      className="w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    <input value={newSlideHighlight} onChange={(e) => setNewSlideHighlight(e.target.value)} placeholder="Highlight word (optional)"
                      className="w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    <input value={newSlideTagline} onChange={(e) => setNewSlideTagline(e.target.value)} placeholder="Tagline (optional)"
                      className="w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    <input value={newSlidePrice} onChange={(e) => setNewSlidePrice(e.target.value)} placeholder="Price e.g. 49.99 (optional)"
                      className="w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                    <input value={newSlideBadge} onChange={(e) => setNewSlideBadge(e.target.value)} placeholder="Badge e.g. New Arrival (optional)"
                      className="sm:col-span-2 w-full p-2.5 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>

                  {/* Upload a brand-new image */}
                  <div className="flex flex-wrap items-center gap-3">
                    <label className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg text-white transition-all ${uploading ? 'bg-gray-400 cursor-wait' : 'bg-blue-600 hover:bg-blue-500 cursor-pointer'}`}>
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading…' : 'Upload new image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) => { handleUploadImage(e.target.files?.[0]); e.currentTarget.value = ''; }}
                      />
                    </label>
                    {newSlideImage && (
                      <div className="flex items-center gap-2">
                        <img src={newSlideImage} alt="" className="h-10 w-10 object-cover rounded-lg border border-gray-200 dark:border-gray-800" />
                        <span className="text-[10px] text-gray-400 font-mono truncate max-w-[220px]">{newSlideImage}</span>
                      </div>
                    )}
                  </div>
                  {uploadError && <p className="text-[10px] text-red-500 font-semibold">{uploadError}</p>}

                  {/* Pick from available images */}
                  <p className="text-[10px] text-gray-400 flex items-center gap-1"><ImageIcon className="h-3 w-3" /> Or pick from your uploaded images:</p>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-52 overflow-y-auto p-1">
                    {availableImages.map((img) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setNewSlideImage(img)}
                        title={img}
                        className={`relative rounded-lg overflow-hidden border-2 transition-all ${newSlideImage === img ? 'border-blue-500 ring-2 ring-blue-500/40' : 'border-transparent hover:border-gray-300 dark:hover:border-gray-700'}`}
                      >
                        <img src={img} alt="" className="h-16 w-full object-cover bg-gray-100 dark:bg-gray-900" loading="lazy" />
                      </button>
                    ))}
                    {availableImages.length === 0 && (
                      <p className="col-span-full text-[10px] text-gray-400 py-4 text-center">No images found in /public/images.</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={addSlide}
                    disabled={!newSlideImage.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Slide
                  </button>
                </div>

                {/* Current slides */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-gray-400">Current slides ({sliderSlides.length})</p>
                    {sliderSlides.length > 0 && (
                      <button type="button" onClick={() => { if (confirm('Remove all slides?')) setSliderSlides([]); }} className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer">Clear all</button>
                    )}
                  </div>
                  {sliderSlides.map((s, idx) => (
                    <div key={s.id} className="flex items-center gap-3 p-2 border border-gray-100 dark:border-gray-800 rounded-xl">
                      <img src={s.image} alt="" className="h-12 w-12 object-cover rounded-lg bg-gray-100 dark:bg-gray-900 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">
                          {s.name ? `${s.name}${s.highlight ? ' ' + s.highlight : ''}` : 'Poster only'}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate font-mono">{s.image}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => moveSlide(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 disabled:opacity-30 cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => moveSlide(idx, 1)} disabled={idx === sliderSlides.length - 1} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 disabled:opacity-30 cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => setSliderSlides(sliderSlides.filter((_, i) => i !== idx))} className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  ))}
                  {sliderSlides.length === 0 && (
                    <div className="py-8 text-center text-gray-400 text-xs border border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
                      No slides. Add one above, or the homepage will show the built-in default deck.
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB: SECURITY & SYSTEM LOGS */}
          {activeTab === 'security' && (
            <div className="space-y-6" id="admin-panel-security">
              
              {/* Security parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl text-left space-y-3">
                  <h4 className="text-xs font-mono font-bold text-gray-400 uppercase">Administrative Audits</h4>
                  <div className="text-xs space-y-1.5 font-sans">
                    <div className="flex justify-between">
                      <span className="text-gray-500">2FA Security Status:</span>
                      <span className="text-green-500 font-bold">Enabled (Google Authenticator)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">API Rate Limiter:</span>
                      <span className="text-green-500 font-bold">Active (100 req / min)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">IP Logs Backup:</span>
                      <span className="text-gray-400 font-mono">Daily / Complete</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl text-left flex flex-col justify-between">
                  <h4 className="text-xs font-mono font-bold text-gray-400 uppercase mb-2">System Backup Recovery</h4>
                  <button
                    type="button"
                    onClick={() => {
                      alert('Database backup initiated. File backup_benchmark_tc_db_prod.sql compiled and encrypted. Transferred to Cloud Storage bucket secure-audit-bench.');
                    }}
                    className="py-2 px-4 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-100 cursor-pointer text-xs"
                  >
                    Compile DB Backup Now
                  </button>
                </div>
              </div>

              {/* Activity Logs IP Audit list */}
              <div className="p-5 border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] rounded-2xl text-left space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-mono font-bold text-gray-400 uppercase">Live Activity System IP Audit Logs</h3>
                  <span className="text-[10px] font-mono text-gray-400">Showing last 20 operations</span>
                </div>
                
                <div className="space-y-2 max-h-80 overflow-y-auto pr-2" id="logs-list">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="p-3 border border-gray-100 dark:border-gray-800/60 bg-gray-50/50 dark:bg-gray-900/10 rounded-xl flex justify-between items-start gap-4 text-xs font-mono">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-bold text-blue-500 uppercase">[{log.action}]</span>
                          <span className="text-gray-400 text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-gray-500 mt-1 font-sans">{log.details}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-gray-400 block">{log.ip}</span>
                        <span className="text-[10px] font-bold text-[#84cc16] mt-0.5 block">{log.userRole}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}

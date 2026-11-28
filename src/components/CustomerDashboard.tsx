import React, { useState } from 'react';
import { 
  User, Package, Heart, Bell, Award, MapPin, Download, ShoppingCart, 
  Trash2, Search, CheckCircle, Clock, Truck, Box, Calendar, HelpCircle, ArrowRight
} from 'lucide-react';
import { Order, Product, Notification, Customer } from '../types';
import { translations } from '../data/translations';

interface CustomerDashboardProps {
  customer: Customer;
  orders: Order[];
  allProducts: Product[];
  notifications: Notification[];
  wishlist: string[];
  onMoveToCart: (product: Product) => void;
  onRemoveFromWishlist: (productId: string) => void;
  onBuyAgain: (order: Order) => void;
  onNavigate: (view: string) => void;
  language?: 'en' | 'ar';
  allCustomers?: Customer[];
  onSwitchCustomer?: (customerId: string) => void;
}

export default function CustomerDashboard({
  customer,
  orders,
  allProducts,
  notifications,
  wishlist,
  onMoveToCart,
  onRemoveFromWishlist,
  onBuyAgain,
  onNavigate,
  language = 'en',
  allCustomers = [],
  onSwitchCustomer
}: CustomerDashboardProps) {
  const t = translations[language];
  
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'wishlist' | 'notifications'>('overview');
  const [selectedOrderTracking, setSelectedOrderTracking] = useState<Order | null>(orders[0] || null);

  // Filter products in wishlist
  const wishlistProducts = allProducts.filter(p => wishlist.includes(p.id));

  // Get current status icon
  const getStatusBadge = (status: Order['status']) => {
    const isAr = language === 'ar';
    const label = isAr ? (
      status === 'received' ? 'المستلمة' :
      status === 'confirmed' ? 'المؤكدة' :
      status === 'packaging' ? 'قيد التعبئة' :
      status === 'shipped' ? 'المشحونة' :
      status === 'delivered' ? 'تم التوصيل' :
      status === 'cancelled' ? 'الملغاة' : status
    ) : (
      status.charAt(0).toUpperCase() + status.slice(1)
    );

    switch (status) {
      case 'received':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/15">{label}</span>;
      case 'confirmed':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-cyan-500/10 text-cyan-500 border border-cyan-500/15">{label}</span>;
      case 'packaging':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-yellow-500/10 text-yellow-500 border border-yellow-500/15">{label}</span>;
      case 'shipped':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-500/10 text-purple-500 border border-purple-500/15">{label}</span>;
      case 'delivered':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-green-500/10 text-green-500 border border-green-500/15">{label}</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-500/10 text-red-500 border border-red-500/15">{label}</span>;
      default:
        return null;
    }
  };

  // Timeline Step styling helper
  const getTimelineIcon = (stepStatus: string) => {
    switch (stepStatus) {
      case 'received': return <HelpCircle className="h-4.5 w-4.5 text-blue-500" />;
      case 'confirmed': return <CheckCircle className="h-4.5 w-4.5 text-cyan-400" />;
      case 'packaging': return <Box className="h-4.5 w-4.5 text-yellow-500" />;
      case 'shipped': return <Truck className="h-4.5 w-4.5 text-purple-500" />;
      case 'delivered': return <CheckCircle className="h-4.5 w-4.5 text-green-500" />;
      default: return <Clock className="h-4.5 w-4.5 text-gray-400" />;
    }
  };

  // Generate / print beautiful PDF Invoice template
  const handlePrintInvoice = (order: Order) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isAr = language === 'ar';
    const htmlContent = `
      <html dir="${isAr ? 'rtl' : 'ltr'}" lang="${language}">
        <head>
          <title>Invoice_Benchmark_T_${order.id}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #333; margin: 40px; line-height: 1.5; text-align: ${isAr ? 'right' : 'left'}; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #16a34a; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #16a34a; }
            .invoice-title { font-size: 28px; font-weight: bold; color: #0e1712; text-align: ${isAr ? 'left' : 'right'}; }
            .info-block { display: flex; justify-content: space-between; margin-bottom: 30px; gap: 20px; }
            .info-col { width: 48%; }
            .info-title { font-weight: bold; font-size: 14px; text-transform: uppercase; color: #6b7280; margin-bottom: 5px; }
            .info-text { font-size: 14px; margin: 0 0 5px 0; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            th { background: #f3f4f6; padding: 12px; font-size: 13px; font-weight: bold; text-align: ${isAr ? 'right' : 'left'}; border-bottom: 2px solid #e5e7eb; }
            td { padding: 12px; font-size: 13px; border-bottom: 1px solid #e5e7eb; text-align: ${isAr ? 'right' : 'left'}; }
            .totals { display: flex; justify-content: flex-end; }
            .totals-table { width: 300px; }
            .totals-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 13px; }
            .totals-grand { font-size: 16px; font-weight: bold; color: #16a34a; border-top: 2px solid #16a34a; padding-top: 10px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 50px; font-size: 11px; color: #9ca3af; border-top: 1px dashed #e5e7eb; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">${isAr ? 'بنشمارك-تي' : 'Benchmark-T.com'}</div>
              <p style="font-size: 11px; color: #6b7280; margin: 5px 0 0 0;">${isAr ? 'كل ما يحتاجه حاسوبك.' : 'Everything Your PC Needs.'}</p>
            </div>
            <div class="invoice-title">
              ${isAr ? 'فاتورة شراء' : 'INVOICE'}<br/>
              <span style="font-size: 14px; font-weight: normal; color: #6b7280;">#${order.id}</span>
            </div>
          </div>

          <div class="info-block">
            <div class="info-col">
              <div class="info-title">${isAr ? 'فاتورة إلى:' : 'Billed To:'}</div>
              <p class="info-text"><strong>${order.customerName}</strong></p>
              <p class="info-text">${order.customerPhone}</p>
              <p class="info-text">${order.customerEmail}</p>
              <p class="info-text">${order.address.street}, ${order.address.building}</p>
              <p class="info-text">${order.address.city}, ${order.address.country}</p>
            </div>
            <div class="info-col" style="text-align: ${isAr ? 'left' : 'right'};">
              <div class="info-title">${isAr ? 'معلومات الفاتورة:' : 'Invoice Information:'}</div>
              <p class="info-text"><strong>${isAr ? 'التاريخ:' : 'Date:'}</strong> ${order.date} ${order.time}</p>
              <p class="info-text"><strong>${isAr ? 'طريقة الدفع:' : 'Payment Method:'}</strong> ${isAr && order.paymentMethod === 'Cash on Delivery' ? 'الدفع عند الاستلام' : order.paymentMethod}</p>
              <p class="info-text"><strong>${isAr ? 'حالة الطلب:' : 'Order Status:'}</strong> ${isAr ? 'مكتمل' : order.status.toUpperCase()}</p>
              ${order.gps ? `<p class="info-text" style="font-size: 11px; color: #6b7280;"><strong>${isAr ? 'إحداثيات التوصيل:' : 'GPS Target Tagged:'}</strong> ${order.gps.lat}, ${order.gps.lng}</p>` : ''}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 50%;">${isAr ? 'تفاصيل المنتج' : 'Product Details'}</th>
                <th style="width: 15%; text-align: ${isAr ? 'left' : 'right'};">${isAr ? 'السعر' : 'Price'}</th>
                <th style="width: 15%; text-align: center;">${isAr ? 'الكمية' : 'Qty'}</th>
                <th style="width: 20%; text-align: ${isAr ? 'left' : 'right'};">${isAr ? 'الإجمالي' : 'Total Amount'}</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map(item => `
                <tr>
                  <td>
                    <strong>${item.productName}</strong>
                  </td>
                  <td style="text-align: ${isAr ? 'left' : 'right'};">${isAr ? `${item.price.toFixed(2)} د.ت` : `TND ${item.price.toFixed(2)}`}</td>
                  <td style="text-align: center;">${item.quantity}</td>
                  <td style="text-align: ${isAr ? 'left' : 'right'}; font-weight: bold;">${isAr ? `${(item.price * item.quantity).toFixed(2)} د.ت` : `TND ${(item.price * item.quantity).toFixed(2)}`}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals" style="justify-content: ${isAr ? 'flex-start' : 'flex-end'};">
            <div class="totals-table">
              <div class="totals-row">
                <span>${isAr ? 'المجموع الفرعي:' : 'Items Subtotal:'}</span>
                <span>${isAr ? `${order.subtotal.toFixed(2)} د.ت` : `TND ${order.subtotal.toFixed(2)}`}</span>
              </div>
              ${order.discount > 0 ? `
                <div class="totals-row" style="color: #22c55e;">
                  <span>${isAr ? 'خصم الكوبون:' : 'Coupon Discount:'} (${order.couponCode || 'Promo'}):</span>
                  <span>-${isAr ? `${order.discount.toFixed(2)} د.ت` : `TND ${order.discount.toFixed(2)}`}</span>
                </div>
              ` : ''}
              <div class="totals-row">
                <span>${isAr ? 'الشحن والتوصيل:' : 'Shipping & Delivery:'}</span>
                <span>${order.shippingFee === 0 ? (isAr ? 'مجاني' : 'FREE') : (isAr ? `${order.shippingFee.toFixed(2)} د.ت` : `TND ${order.shippingFee.toFixed(2)}`)}</span>
              </div>
              <div class="totals-row">
                <span>${(() => {
                  const taxRatePct = order.tax > 0 && (order.subtotal - order.discount) > 0
                    ? Math.round((order.tax / (order.subtotal - order.discount)) * 100)
                    : 19;
                  return isAr ? `ضريبة القيمة المضافة (${taxRatePct}%):` : `Standard VAT (${taxRatePct}%):`;
                })()}</span>
                <span>${isAr ? `${order.tax.toFixed(2)} د.ت` : `TND ${order.tax.toFixed(2)}`}</span>
              </div>
              <div class="totals-row totals-grand">
                <span>${isAr ? 'الإجمالي الكلي:' : 'Grand Total:'}</span>
                <span>${isAr ? `${order.total.toFixed(2)} د.ت` : `TND ${order.total.toFixed(2)}`}</span>
              </div>
            </div>
          </div>

          <div class="footer">
            <p>${isAr ? 'نشكركم على تسوقكم معنا في بنشمارك-تي. كل ما يحتاجه حاسوبك.' : 'Thank you for shopping at Benchmark-T.com. Everything Your PC Needs.'}</p>
            <p>${isAr ? 'للاستفسار أو الدعم الفني، يرجى التواصل عبر help@benchmark-t.com' : 'For questions or support, reach out to help@benchmark-t.com'}</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const isAr = language === 'ar';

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

  const localTranslations = {
    welcomeBack: isAr ? 'مرحباً بعودتك،' : 'Welcome Back,',
    verifiedDev: isAr ? 'حساب مطور معتمد' : 'Verified Developer Account',
    lastLogin: isAr ? 'آخر تسجيل دخول:' : 'Last Login:',
    loyaltyPoints: isAr ? 'نقاط مكافآت الولاء' : 'Reward Loyalty Points',
    pointsSuffix: isAr ? 'نقطة' : 'Points',
    
    // Sidebar tabs
    overviewTab: isAr ? 'نظرة عامة على الحساب' : 'Dashboard Overview',
    ordersTab: isAr ? 'سجل الطلبات وتتبعها' : 'Order History & Tracking',
    wishlistTab: isAr ? 'قائمة الأمنيات المفضلة' : 'My Saved Wishlist',
    alertsTab: isAr ? 'التنبيهات والعروض الترويجية' : 'Alerts & Promotions',

    // Quick metrics
    totalInvestments: isAr ? 'إجمالي الاستثمارات التقنية' : 'Total Tech Investments',
    successfulOrders: isAr ? 'الطلبات الناجحة' : 'Successful Orders',
    activeWishlist: isAr ? 'قائمة المفضلات النشطة' : 'Active Wishlist Items',
    itemsSuffix: isAr ? 'عناصر' : 'Items',
    ordersSuffix: isAr ? 'طلبات' : 'Orders',
  };

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 dark:bg-[#060b08] min-h-screen transition-colors duration-300 ${isAr ? 'text-right' : 'text-left'}`} id="customer-dashboard">
      
      {/* Dashboard Greetings Header */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 bg-gradient-to-r from-blue-600/10 via-cyan-500/5 to-transparent p-6 rounded-3xl border border-gray-100 dark:border-gray-800 ${isAr ? 'md:flex-row-reverse' : ''}`} id="dashboard-header-block">
        <div className={`flex items-center gap-4 ${isAr ? 'flex-row-reverse' : ''}`}>
          <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white font-bold text-xl shadow-lg">
            {customer.name[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-sans font-bold text-gray-900 dark:text-[#F8FAFC]">
              {localTranslations.welcomeBack} {customer.name}!
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
              {localTranslations.verifiedDev} • {localTranslations.lastLogin} {new Date(customer.lastLogin).toLocaleDateString()}
            </p>
            {/* Action buttons: back to shop + logout */}
            <div className={`mt-3 flex items-center gap-2 ${isAr ? 'flex-row-reverse' : ''}`}>
              <button
                onClick={() => onNavigate('home')}
                className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-cyan-400 text-[10px] font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
              >
                <ShoppingCart className="h-3 w-3" />
                <span>{isAr ? 'متابعة التسوق' : 'Continue Shopping'}</span>
              </button>
              <button
                onClick={() => onSwitchCustomer?.('')}
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[10px] font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
              >
                <span>{isAr ? 'تسجيل الخروج 🔓' : 'Logout 🔓'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Loyalty Reward points details */}
        <div className={`flex items-center gap-3 px-5 py-3.5 bg-white dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm ${isAr ? 'flex-row-reverse text-right' : 'text-left'}`} id="loyalty-stats-pill">
          <div className="p-2 rounded-xl bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-gray-400 tracking-wider block">{localTranslations.loyaltyPoints}</span>
            <span className="text-lg font-sans font-extrabold text-gray-900 dark:text-white block -mt-0.5">
              {customer.rewardPoints} {localTranslations.pointsSuffix}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="dashboard-workspace">
        
        {/* Navigation Sidebar (3 Grid Columns) */}
        <div className="lg:col-span-3 space-y-2 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 bg-white dark:bg-[#0e1712]" id="dashboard-nav-sidebar">
          {[
            { id: 'overview', label: localTranslations.overviewTab, icon: User },
            { id: 'orders', label: localTranslations.ordersTab, icon: Package },
            { id: 'wishlist', label: localTranslations.wishlistTab, icon: Heart },
            { id: 'notifications', label: localTranslations.alertsTab, icon: Bell }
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
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                    : 'text-gray-500 hover:text-gray-950 dark:text-gray-400 dark:hover:text-[#F8FAFC] hover:bg-gray-50 dark:hover:bg-gray-900/30'
                }`}
                id={`tab-btn-${tab.id}`}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dashboard Workspace Panels (9 Grid Columns) */}
        <div className="lg:col-span-9" id="dashboard-panels-area">
          
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6" id="panel-overview">
              
              {/* Account Quick metrics cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" id="overview-metrics">
                <div className={`p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{localTranslations.totalInvestments}</span>
                  <span className="text-xl font-sans font-extrabold text-gray-900 dark:text-[#F8FAFC] block mt-1">
                    TND {customer.totalSpent.toFixed(2)}
                  </span>
                </div>
                <div className={`p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{localTranslations.successfulOrders}</span>
                  <span className="text-xl font-sans font-extrabold text-gray-900 dark:text-[#F8FAFC] block mt-1">
                    {customer.orderCount} {localTranslations.ordersSuffix}
                  </span>
                </div>
                 <div className={`p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] ${isAr ? 'text-right' : 'text-left'}`}>
                  <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider block">{localTranslations.activeWishlist}</span>
                  <span className="text-xl font-sans font-extrabold text-gray-900 dark:text-[#F8FAFC] block mt-1">
                    {wishlist.length} {localTranslations.itemsSuffix}
                  </span>
                </div>
              </div>

              {/* Dynamic Live Order Tracking Widget */}
              {selectedOrderTracking ? (
                <div className="p-6 border border-gray-100 dark:border-gray-800 rounded-3xl bg-white dark:bg-[#0e1712]" id="tracking-widget">
                  <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100 dark:border-gray-800/80 ${isAr ? 'sm:flex-row-reverse text-right' : 'text-left'}`}>
                    <div>
                      <span className="text-xs font-mono font-bold text-blue-500 uppercase block">{isAr ? 'تتبع الطلب المباشر' : 'Live Order Tracker'}</span>
                      <h3 className="font-sans font-extrabold text-gray-900 dark:text-white text-base mt-0.5">
                        {isAr ? 'الطلب' : 'Order'} #{selectedOrderTracking.id}
                      </h3>
                    </div>
                    <div className={`flex items-center gap-3 ${isAr ? 'flex-row-reverse' : ''}`}>
                      {getStatusBadge(selectedOrderTracking.status)}
                      <button
                        onClick={() => handlePrintInvoice(selectedOrderTracking)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-blue-500 hover:underline cursor-pointer"
                        title={t.downloadInvoice}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{t.printInvoice}</span>
                      </button>
                    </div>
                  </div>

                  {/* Tracking Timeline Graphic */}
                  <div className="pt-6" id="tracking-timeline-bar">
                    <span className={`text-[10px] text-gray-400 font-mono uppercase block mb-6 ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'سير عملية التوصيل' : 'Delivery Timeline Progression'}</span>
                    <div className={`relative space-y-6 border-gray-200 dark:border-gray-800 ${isAr ? 'pr-6 border-r text-right' : 'pl-6 border-l text-left'}`}>
                      
                      {selectedOrderTracking.trackingTimeline.map((step, idx) => {
                        const isLast = idx === selectedOrderTracking.trackingTimeline.length - 1;
                        return (
                          <div key={idx} className={`relative ${isAr ? 'text-right' : 'text-left'}`} id={`timeline-step-${step.status}`}>
                            {/* Dot indicator */}
                            <div className={`absolute ${isAr ? '-right-9.5' : '-left-9.5'} top-0.5 p-1 rounded-full bg-white dark:bg-[#060b08] border-2 border-blue-500 shadow`}>
                              {getTimelineIcon(step.status)}
                            </div>
                            
                            <div>
                              <div className={`flex flex-wrap items-baseline gap-2 ${isAr ? 'flex-row-reverse' : ''}`}>
                                <span className="text-xs font-sans font-extrabold text-gray-900 dark:text-white capitalize">
                                  {getStatusLabel(step.status)}
                                </span>
                                <span className="text-[10px] text-gray-400 font-mono">
                                  {step.date} {isAr ? 'في' : 'at'} {step.time}
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-sans">
                                {step.note}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-6 border border-dashed border-gray-200 dark:border-gray-800 rounded-3xl text-center text-gray-400 text-sm ${isAr ? 'text-right' : 'text-left'}`}>
                  {isAr ? 'لا توجد طلبات نشطة لتتبعها حالياً.' : 'No active orders to track.'}
                </div>
              )}

              {/* Saved Addresses Summary */}
              <div className={`p-5 border border-gray-100 dark:border-gray-800 rounded-2xl bg-white dark:bg-[#0e1712] ${isAr ? 'text-right' : 'text-left'}`} id="saved-address-card">
                <h3 className={`text-xs font-mono font-bold uppercase text-gray-400 mb-3 ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'عنوان الشحن الرئيسي المحفوظ' : 'Saved Primary Shipping Address'}</h3>
                {customer.address ? (
                  <div className={`flex items-start gap-3 ${isAr ? 'flex-row-reverse text-right' : 'text-left'}`}>
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1">
                      <p className="font-semibold text-gray-900 dark:text-white">{customer.name}</p>
                      <p>{customer.phone}</p>
                      <p>{customer.address.street}, {customer.address.building}</p>
                      <p>{customer.address.city}, {customer.address.state} {customer.address.postalCode}</p>
                      <p className="font-semibold text-gray-400 font-mono uppercase">{customer.address.country}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">No primary shipping address saved on this profile.</p>
                )}
              </div>

            </div>
          )}

          {/* TAB: ORDER HISTORY */}
          {activeTab === 'orders' && (
            <div className="space-y-4" id="panel-orders">
              <h2 className={`text-base font-bold font-sans text-gray-900 dark:text-white mb-2 ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'سجل الفواتير والطلبات' : 'Invoice & Order History'}</h2>
              
              {orders.length === 0 ? (
                <p className={`text-gray-400 text-sm ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'لم يتم العثور على فواتير سابقة.' : 'No historical invoices found.'}</p>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div 
                      key={ord.id} 
                      className={`p-5 border border-gray-100 dark:border-gray-800 rounded-2xl bg-white dark:bg-[#0e1712] space-y-4 ${isAr ? 'text-right' : 'text-left'}`}
                      id={`order-history-row-${ord.id}`}
                    >
                      <div className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800/80 ${isAr ? 'flex-row-reverse' : ''}`}>
                        <div>
                          <span className="text-[10px] text-gray-400 font-mono">{isAr ? 'تاريخ الفاتورة:' : 'Invoice Date:'} {ord.date}</span>
                          <h4 className="font-sans font-extrabold text-sm text-gray-900 dark:text-white mt-0.5">{isAr ? 'الطلب' : 'Order'} #{ord.id}</h4>
                        </div>
                        <div className={`flex items-center gap-3 ${isAr ? 'flex-row-reverse' : ''}`}>
                          {getStatusBadge(ord.status)}
                          <button
                            onClick={() => {
                              setSelectedOrderTracking(ord);
                              setActiveTab('overview');
                            }}
                            className="text-xs px-3 py-1 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 cursor-pointer"
                          >
                            {isAr ? 'تتبع مباشر' : 'Track Live'}
                          </button>
                        </div>
                      </div>

                      {/* Products list in order */}
                      <div className="space-y-2">
                        {ord.items.map((item) => (
                          <div key={item.productId} className={`flex justify-between items-center text-xs ${isAr ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex items-center gap-2 ${isAr ? 'flex-row-reverse' : ''}`}>
                              <span className="font-semibold text-blue-500 font-mono">{item.quantity}x</span>
                              <span className="text-gray-700 dark:text-gray-300 truncate max-w-md">{item.productName}</span>
                            </div>
                            <span className="font-mono text-gray-500">TND {(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Summary invoice total */}
                      <div className={`flex flex-wrap justify-between items-end pt-3 border-t border-t-gray-100 dark:border-t-gray-850 text-xs ${isAr ? 'flex-row-reverse' : ''}`}>
                        <div className="text-gray-400">
                          {isAr ? 'طريقة الدفع:' : 'Payment:'} <span className="font-semibold text-gray-700 dark:text-gray-300">
                            {ord.paymentMethod === 'Cash on Delivery' 
                              ? (isAr ? 'الدفع عند الاستلام' : 'Cash on Delivery') 
                              : (isAr ? 'تحويل بنكي' : 'Bank Transfer')}
                          </span>
                        </div>
                        <div className={`flex items-center gap-4 ${isAr ? 'flex-row-reverse' : ''}`}>
                          <span className="font-extrabold text-blue-600 dark:text-cyan-400 text-sm">
                            TND {ord.total.toFixed(2)}
                          </span>
                          
                          <button
                            onClick={() => handlePrintInvoice(ord)}
                            className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-cyan-400 text-gray-500 hover:text-blue-500 cursor-pointer"
                            title={t.downloadInvoice}
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => onBuyAgain(ord)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold cursor-pointer"
                            title="Re-add all products to cart"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            <span>{isAr ? 'إعادة الشراء' : 'Buy Again'}</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="space-y-4" id="panel-wishlist">
              <h2 className={`text-base font-bold font-sans text-gray-900 dark:text-white mb-2 ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'قائمة الأمنيات المفضلة' : 'Saved Favorites Wishlist'}</h2>
              
              {wishlistProducts.length === 0 ? (
                <p className={`text-gray-400 text-sm ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'لا توجد عناصر محفوظة في مفضلتك بعد.' : 'No items saved to your favorites yet.'}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="wishlist-grid">
                  {wishlistProducts.map((p) => (
                    <div 
                      key={p.id} 
                      className={`flex p-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] gap-4 ${isAr ? 'text-right flex-row-reverse' : 'text-left'} relative`}
                      id={`wish-item-${p.id}`}
                    >
                      {/* Trash Wishlist item */}
                      <button
                        onClick={() => onRemoveFromWishlist(p.id)}
                        className={`absolute top-4 ${isAr ? 'left-4' : 'right-4'} text-gray-400 hover:text-red-500 transition-colors cursor-pointer`}
                        title={isAr ? 'إزالة من المفضلات' : 'Remove from favorites'}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0">
                        <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                      </div>

                      <div className={`flex flex-col justify-between flex-1 min-w-0 ${isAr ? 'pl-6' : 'pr-6'}`}>
                        <div>
                          <h4 className="font-sans font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{p.name}</h4>
                          <span className="text-[10px] text-blue-500 font-mono uppercase">{p.brand}</span>
                        </div>
                        <div className={`flex justify-between items-end mt-2 ${isAr ? 'flex-row-reverse' : ''}`}>
                          <span className="text-xs font-bold text-gray-900 dark:text-gray-200 font-mono">TND {p.price.toFixed(2)}</span>
                          
                          <button
                            onClick={() => {
                              onMoveToCart(p);
                              onRemoveFromWishlist(p.id);
                            }}
                            className="flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg cursor-pointer"
                          >
                            <ShoppingCart className="h-3 w-3" />
                            <span>{isAr ? 'نقل إلى السلة' : 'Move to Cart'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="space-y-4" id="panel-notifications">
              <h2 className={`text-base font-bold font-sans text-gray-900 dark:text-white mb-2 ${isAr ? 'text-right' : 'text-left'}`}>{isAr ? 'العروض الترويجية وتنبيهات المخزون المباشرة' : 'Live Promotions & Stock Alerts'}</h2>
              
              <div className="space-y-3" id="notifications-list">
                {notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-4 border rounded-2xl flex items-start gap-3 bg-white dark:bg-[#0e1712] ${isAr ? 'text-right flex-row-reverse' : 'text-left'} ${
                      n.type === 'promo' ? 'border-pink-500/20 bg-pink-500/5' :
                      n.type === 'alert' ? 'border-yellow-500/20 bg-yellow-500/5' :
                      'border-gray-100 dark:border-gray-800'
                    }`}
                    id={`notify-item-${n.id}`}
                  >
                    <div className="p-2 bg-blue-500/10 text-blue-500 rounded-xl mt-0.5 shrink-0">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 font-sans leading-relaxed">{n.text}</p>
                      <span className="text-[9px] text-gray-400 font-mono mt-1 block">{n.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

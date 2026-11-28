import React, { useState, useEffect } from 'react';
import { ShieldCheck, User, Navigation, Eye, CheckCircle, ChevronRight, ChevronLeft, CreditCard } from 'lucide-react';
import { CartItem, Address, GPSLocation, Order, Customer } from '../types';

interface CheckoutProps {
  cartItems: CartItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  tax: number;
  total: number;
  appliedCoupon: any;
  onConfirmOrder: (orderDetails: {
    personalInfo: { name: string; surname: string; phone: string; email: string };
    address: Address;
    gps?: GPSLocation;
    paymentMethod: string;
  }) => void;
  onCancel: () => void;
  language?: 'en' | 'ar';
  taxRate?: number;
  customer?: Customer;
}

export default function Checkout({
  cartItems,
  subtotal,
  shippingFee,
  discount,
  tax,
  total,
  appliedCoupon,
  onConfirmOrder,
  onCancel,
  language = 'en',
  taxRate = 19,
  customer
}: CheckoutProps) {
  
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form Step 1: Personal info (empty by default; prefilled from `customer` when signed in)
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Form Step 2: Address
  const [country, setCountry] = useState('Tunisia');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [building, setBuilding] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Sync state if customer changes
  useEffect(() => {
    if (customer) {
      const parts = customer.name.split(' ');
      setName(parts[0] || '');
      setSurname(parts.slice(1).join(' ') || '');
      setPhone(customer.phone);
      setEmail(customer.email);
      if (customer.address) {
        setCountry(customer.address.country || 'Tunisia');
        setState(customer.address.state || '');
        setCity(customer.address.city || '');
        setStreet(customer.address.street || '');
        setBuilding(customer.address.building || '');
        setPostalCode(customer.address.postalCode || '');
      }
    }
  }, [customer]);

  // Form Step 3: Geolocation
  const [gps, setGps] = useState<GPSLocation | undefined>({ lat: 36.8794, lng: 10.3242 }); // Default to Marsa/Tunis
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [mapQuery, setMapQuery] = useState('');
  const [searchVal, setSearchVal] = useState('');

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');

  // Fetch Browser Geolocation
  const handleUseCurrentLocation = () => {
    setGpsLoading(true);
    setGpsError('');
    setGpsSuccess(false);

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGps({
          lat: parseFloat(position.coords.latitude.toFixed(6)),
          lng: parseFloat(position.coords.longitude.toFixed(6))
        });
        setGpsLoading(false);
        setGpsSuccess(true);
      },
      (error) => {
        console.error("Geolocation error:", error);
        // Fallback to Tunisia coordinates but log error
        const errMsg = language === 'ar'
          ? 'تعذر تحديد الموقع الجغرافي (تم حظر الإذن أو الإطار). تم تحديد موقع تونس العاصمة كخيار بديل.'
          : 'Could not acquire GPS coordinates (permission denied or blocked in frame). Falling back to Tunis coordinates.';
        setGpsError(errMsg);
        setGps({ lat: 36.8065, lng: 10.1815 });
        setGpsLoading(false);
        setGpsSuccess(true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Form Validation Handlers
  const handleNextStep = () => {
    if (step === 1) {
      if (!name || !surname || !phone || !email) return;
    }
    setStep((prev) => (prev + 1) as any);
  };

  const handlePrevStep = () => {
    setStep((prev) => (prev - 1) as any);
  };

  // Confirm order execution
  const handleSubmitOrder = () => {
    onConfirmOrder({
      personalInfo: { name, surname, phone, email },
      address: { country, state, city, street, building, postalCode },
      gps,
      paymentMethod
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 dark:bg-[#060b08] min-h-screen text-left transition-colors duration-300" id="checkout-container">
      
      {/* Checkout Header Progress Bar */}
      <div className="mb-8" id="checkout-header">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-gray-900 dark:text-[#F8FAFC] tracking-tight">
            Checkout Process
          </h1>
          <button 
            onClick={onCancel}
            className="text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-[#F8FAFC]"
          >
            Cancel and Return
          </button>
        </div>

        {/* Stepper Header Pills */}
        <div className="grid grid-cols-3 gap-2 text-center" id="stepper-indicator">
          {[
            { stepNum: 1, label: 'Profile', icon: User },
            { stepNum: 2, label: 'GPS Location', icon: Navigation },
            { stepNum: 3, label: 'Review', icon: Eye }
          ].map((s) => {
            const Icon = s.icon;
            const isCompleted = step > s.stepNum;
            const isActive = step === s.stepNum;
            return (
              <div 
                key={s.stepNum} 
                className={`p-3 rounded-2xl border transition-all duration-300 ${
                  isActive 
                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/10' 
                    : isCompleted 
                      ? 'bg-green-500/10 border-green-500/20 text-green-500' 
                      : 'bg-white dark:bg-[#0e1712] border-gray-100 dark:border-gray-800 text-gray-400'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-semibold hidden sm:inline">{s.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="checkout-workspace">
        
        {/* Step Forms (70% Grid Width) */}
        <div className="lg:col-span-8 p-6 sm:p-8 rounded-3xl border border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0e1712] shadow-md" id="checkout-form-panel">
          
          {/* Step 1: Personal Info */}
          {step === 1 && (
            <div className="space-y-6" id="checkout-step-1">
              <h2 className="text-lg font-bold font-sans text-gray-900 dark:text-white flex items-center gap-2">
                <User className="h-5 w-5 text-blue-500" />
                <span>Step 1: Contact Information</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">First Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. Saber"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">Surname Name</label>
                  <input
                    type="text"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. Dev"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. +216 98 765 432"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-900/40 text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g. saber.dev@gmail.com"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: GPS Geolocation */}
          {step === 2 && (
            <div className="space-y-6" id="checkout-step-3">
              <div className={`text-left ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                <h2 className={`text-lg font-bold font-sans text-gray-900 dark:text-white flex items-center gap-2 ${language === 'ar' ? 'flex-row-reverse' : ''}`}>
                  <Navigation className="h-5 w-5 text-blue-500 animate-pulse animate-duration-1000" />
                  <span>{language === 'ar' ? 'الخطوة 2: تحديد الموقع الجغرافي للتوصيل عبر GPS' : 'Step 2: Precise GPS Delivery Tag'}</span>
                </h2>
                <p className="text-xs text-gray-500 mt-1 max-w-md">
                  {language === 'ar' 
                    ? 'تحديد موقعك الدقيق يساعد سائقي التوصيل لدينا في إيصال طلبك بدقة إلى باب بيتك دون عناء.' 
                    : 'Tagging your exact GPS coordinate helps our tech delivery drivers drop your components precisely at your door.'}
                </p>
              </div>

              {/* Action trigger button */}
              <div className={`flex flex-col sm:flex-row gap-4 items-start sm:items-center ${language === 'ar' ? 'sm:flex-row-reverse' : ''}`}>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={gpsLoading}
                  className="flex items-center justify-center gap-2 px-6 h-12 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-md shadow-blue-500/15 cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed shrink-0"
                >
                  <Navigation className={`h-4 w-4 ${gpsLoading ? 'animate-spin' : ''}`} />
                  <span>
                    {gpsLoading 
                      ? (language === 'ar' ? 'جاري تحديد إشارات GPS...' : 'Acquiring GPS Signal...') 
                      : (language === 'ar' ? 'تحديد موقعي التلقائي' : 'Use My Current Location')}
                  </span>
                </button>

                {gpsSuccess && (
                  <div className={`flex items-center gap-1.5 text-xs text-green-500 font-semibold bg-green-500/5 px-3 py-2 border border-green-500/10 rounded-xl ${language === 'ar' ? 'flex-row-reverse' : ''}`}>
                    <CheckCircle className="h-4 w-4" />
                    <span>
                      {language === 'ar' ? 'تم حفظ الإحداثيات:' : 'Coordinates Saved:'} {gps?.lat.toFixed(4)}, {gps?.lng.toFixed(4)}
                    </span>
                  </div>
                )}
              </div>

              {gpsError && (
                <p className={`text-xs text-[#F59E0B] font-semibold font-mono bg-yellow-500/5 border border-yellow-500/10 p-3 rounded-xl leading-relaxed ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                  {gpsError}
                </p>
              )}

              {/* INTERACTIVE ADDRESS SEARCH */}
              <div className={`space-y-2 ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 block font-mono">
                  {language === 'ar' ? 'البحث عن عنوان أو مدينة على الخريطة:' : 'Search for address or city on map:'}
                </span>
                <div className={`flex gap-2 w-full max-w-md ${language === 'ar' ? 'flex-row-reverse' : ''}`}>
                  <input
                    type="text"
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    placeholder={language === 'ar' ? 'أدخل عنواناً أو مدينة للبحث (مثل: المرسى، تونس)...' : 'Enter address or city to search (e.g., La Marsa)...'}
                    className={`flex-1 px-3 py-2 text-xs rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${language === 'ar' ? 'text-right' : 'text-left'}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (searchVal.trim()) {
                        setMapQuery(searchVal);
                        setGpsSuccess(true);
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold bg-[#0e1712] dark:bg-gray-850 hover:bg-black text-white rounded-lg transition-all cursor-pointer shrink-0"
                  >
                    {language === 'ar' ? 'ابحث' : 'Search'}
                  </button>
                </div>
              </div>

              {/* MANUAL GPS COORDINATE EDITING */}
              <div className={`grid grid-cols-2 gap-4 max-w-md ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                <div>
                  <label className="text-[10px] font-mono text-gray-400 block mb-1">{language === 'ar' ? 'خط العرض (Latitude)' : 'Latitude'}</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={gps?.lat || 36.8794}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setGps(prev => prev ? { ...prev, lat: val } : { lat: val, lng: 10.3242 });
                      setMapQuery(''); // reset search query to use coordinates
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-800 dark:text-white ${language === 'ar' ? 'text-right' : 'text-left'}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-gray-400 block mb-1">{language === 'ar' ? 'خط الطول (Longitude)' : 'Longitude'}</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={gps?.lng || 10.3242}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setGps(prev => prev ? { ...prev, lng: val } : { lat: 36.8794, lng: val });
                      setMapQuery(''); // reset search query to use coordinates
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-800 dark:text-white ${language === 'ar' ? 'text-right' : 'text-left'}`}
                  />
                </div>
              </div>

              {/* LIVE GOOGLE MAPS PREVIEW */}
              {gps && (
                <div className={`space-y-2 ${language === 'ar' ? 'text-right' : 'text-left'}`} id="gps-maps-preview">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 block font-mono">
                    {language === 'ar' ? 'معاينة حية للموقع الجغرافي' : 'Live Geolocation Tag Preview'}
                  </span>
                  <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-900 shadow-inner relative">
                    <iframe
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery || `${gps.lat},${gps.lng}`)}&z=15&output=embed`}
                      className="absolute inset-0 w-full h-full"
                      style={{ border: 0 }}
                      allowFullScreen={false}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      title="Google Maps geolocation marker"
                      id="leaflet-google-maps-iframe"
                    ></iframe>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Review Order */}
          {step === 3 && (
            <div className="space-y-6" id="checkout-step-4">
              <h2 className="text-lg font-bold font-sans text-gray-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-green-500" />
                <span>Step 3: Verify Your Technology Purchase</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6" id="step-4-review-grid">
                
                {/* Delivery and Profile Summary Card */}
                <div className="p-4 border border-gray-100 dark:border-gray-800 rounded-2xl space-y-3 bg-gray-50/50 dark:bg-gray-900/10">
                  <h3 className="text-xs font-mono font-bold uppercase text-blue-500">Contact</h3>
                  <div className="text-xs space-y-1.5 font-sans">
                    <p className="font-semibold text-sm">{name} {surname}</p>
                    <p className="text-gray-500">{phone} | {email}</p>
                    <p className="text-gray-400 mt-2">
                      {language === 'ar' ? 'التوصيل عبر إحداثيات GPS المحددة أدناه.' : 'Delivery via the GPS coordinates tagged below.'}
                    </p>
                  </div>
                </div>

                {/* GPS and payment method */}
                <div className="p-4 border border-gray-100 dark:border-gray-800 rounded-2xl space-y-3 bg-gray-50/50 dark:bg-gray-900/10 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-mono font-bold uppercase text-[#84cc16]">GPS Coordinates</h3>
                    {gps ? (
                      <p className="text-xs font-mono mt-1 text-gray-500">
                        LAT: <span className="text-gray-800 dark:text-gray-200 font-semibold">{gps.lat}</span><br />
                        LNG: <span className="text-gray-800 dark:text-gray-200 font-semibold">{gps.lng}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-yellow-500 font-semibold mt-1">No coordinates tagged.</p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xs font-sans font-bold text-gray-400 mb-2">
                      {language === 'ar' ? 'طريقة الدفع' : 'Payment Method'}
                    </h3>
                    <div className="p-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                        {language === 'ar' ? 'الدفع عند الاستلام' : 'Cash on Delivery'}
                      </span>
                      <span className="text-[10px] text-green-500 font-bold bg-green-500/10 px-2 py-0.5 rounded-full">
                        {language === 'ar' ? 'نشط' : 'Active'}
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Items row summary */}
              <div className="space-y-2" id="step-4-items-summary">
                <span className="text-xs font-mono font-bold uppercase text-gray-400 block mb-2">Itemized Basket Overview</span>
                <div className="space-y-2 max-h-40 overflow-y-auto border-t border-b border-gray-100 dark:border-gray-800/60 py-2">
                  {cartItems.map((item) => (
                    <div key={item.product.id} className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-blue-500">{item.quantity}x</span>
                        <span className="text-gray-700 dark:text-gray-300 truncate max-w-sm">{item.product.name}</span>
                      </div>
                      <span className="font-mono text-gray-900 dark:text-[#F8FAFC]">TND {(item.product.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* Stepper Wizard Foot Navigation Controls */}
          <div className="flex justify-between items-center pt-6 mt-8 border-t border-gray-100 dark:border-gray-800/80" id="wizard-controls">
            {step > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                className="flex items-center justify-center gap-1.5 py-2.5 px-5 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                id="wizard-prev-btn"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="flex items-center justify-center gap-1.5 py-2.5 px-6 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/10 cursor-pointer"
                id="wizard-next-btn"
              >
                <span>Continue</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitOrder}
                className="flex items-center justify-center gap-1.5 py-3 px-8 text-xs font-bold rounded-xl bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-500/10 cursor-pointer"
                id="confirm-checkout-btn"
              >
                <ShieldCheck className="h-4.5 w-4.5" />
                <span>Confirm Hardware Order</span>
              </button>
            )}
          </div>

        </div>

        {/* Small Sticky Summary Panel (30% Grid Width) */}
        <div className="lg:col-span-4 p-5 rounded-3xl border border-gray-200 dark:border-gray-800/80 bg-gray-50/50 dark:bg-[#0e1712]/60 backdrop-blur-sm sticky top-24" id="checkout-summary-sticky">
          <h3 className="text-sm font-bold font-sans text-gray-900 dark:text-white mb-4 flex items-center gap-1.5">
            <CreditCard className="h-4 w-4 text-blue-500" />
            <span>Summary Invoice</span>
          </h3>

          <div className="space-y-2 border-b border-gray-100 dark:border-gray-800/60 pb-3 text-xs" id="summary-metrics">
            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Accessories Subtotal</span>
              <span className="font-mono text-gray-900 dark:text-white">TND {subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-500">
                <span>Applied Discount</span>
                <span className="font-mono">-TND {discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Standard Shipping</span>
              <span className="font-mono text-gray-900 dark:text-white">
                {shippingFee === 0 ? 'FREE' : `TND ${shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="flex justify-between text-gray-500 dark:text-gray-400">
              <span>Standard VAT ({taxRate}%)</span>
              <span className="font-mono text-gray-900 dark:text-white">TND {tax.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-between items-end pt-3 pb-1">
            <span className="text-xs font-semibold">Order Total</span>
            <div className="text-right">
              <span className="text-lg font-sans font-extrabold text-blue-600 dark:text-cyan-400">
                TND {total.toFixed(2)}
              </span>
              <p className="text-[8px] text-gray-400 font-mono">TND Currency</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

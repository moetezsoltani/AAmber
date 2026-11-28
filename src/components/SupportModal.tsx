import React, { useState, useEffect } from 'react';
import { X, HelpCircle, FileText, ShieldAlert, Terminal, CheckCircle, RefreshCw } from 'lucide-react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'faqs' | 'terms' | 'privacy' | 'logs';
  language?: 'en' | 'ar';
}

export default function SupportModal({
  isOpen,
  onClose,
  activeTab: initialActiveTab,
  language = 'en'
}: SupportModalProps) {
  const [activeTab, setActiveTab] = useState(initialActiveTab);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const [systemStats, setSystemStats] = useState({
    cpuLoad: '0.0%',
    memUsed: '0 MB',
    activeUsers: '0',
    dbStatus: 'Idle'
  });

  useEffect(() => {
    setActiveTab(initialActiveTab);
  }, [initialActiveTab, isOpen]);

  // Simulate console logs for the Specialist Logs tab
  useEffect(() => {
    if (!isOpen || activeTab !== 'logs') return;

    setLogMessages([
      '[INIT] Bootstrapping React app context...',
      '[SYSTEM] Checking hardware capabilities & graphic engines...',
      '[AI] Initializing Gemini 3.5-flash AI core advisor...',
      '[AI] System instructions loaded successfully.'
    ]);

    const initialStats = {
      cpuLoad: `${(Math.random() * 2 + 1).toFixed(1)}%`,
      memUsed: `${Math.floor(Math.random() * 10 + 35)} MB / 512 MB`,
      activeUsers: `${Math.floor(Math.random() * 15 + 30)} online`,
      dbStatus: 'Connecting...'
    };
    setSystemStats(initialStats);

    // Load DB status via API
    fetch('/api/stats')
      .then(r => r.json())
      .then(data => {
        const isDbOk = data.visitorStats !== undefined;
        setSystemStats(prev => ({
          ...prev,
          dbStatus: isDbOk ? 'POSTGRES LIVE (Neon Serverless)' : 'OFFLINE (In-Memory Fallback)'
        }));
        setLogMessages(prev => [
          ...prev,
          isDbOk 
            ? '[DB] Established connection with Neon Serverless database pool.' 
            : '[DB] WARNING: No DATABASE_URL found. Running in-memory database fallback.'
        ]);
      })
      .catch(() => {
        setSystemStats(prev => ({ ...prev, dbStatus: 'Offline Fallback' }));
        setLogMessages(prev => [...prev, '[DB] Connection failure. Reverting to local session state.']);
      });

    const interval = setInterval(() => {
      const logs = [
        `[NET] Keep-alive ping sent to api gateway. Latency: ${Math.floor(Math.random() * 45 + 10)}ms`,
        `[SYSTEM] Heartbeat OK. CPU Load: ${(Math.random() * 1.5 + 0.5).toFixed(1)}%`,
        `[AI] Chatbot session processed tokens: ${Math.floor(Math.random() * 120 + 20)}`,
        `[DB] Query transaction completed successfully.`
      ];
      const randomLog = logs[Math.floor(Math.random() * logs.length)];
      setLogMessages(prev => {
        const updated = [...prev, randomLog];
        if (updated.length > 10) updated.shift();
        return updated;
      });

      setSystemStats(prev => ({
        ...prev,
        cpuLoad: `${(Math.random() * 1.8 + 0.8).toFixed(1)}%`,
        memUsed: `${Math.floor(Math.random() * 4 + 42)} MB / 512 MB`
      }));
    }, 4000);

    return () => clearInterval(interval);
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const faqs = language === 'ar' ? [
    {
      q: 'ما هي طرق الدفع المتوفرة لديكم؟',
      a: 'نحن نقبل الدفع عند الاستلام (Cash on Delivery) في جميع أنحاء تونس، والتحويل البنكي المباشر، والدفع الآمن بالبطاقات البنكية.'
    },
    {
      q: 'كم يستغرق شحن الطلبات؟',
      a: 'يستغرق التوصيل العادي من 24 إلى 48 ساعة. الطلبات التي يتم تأكيدها قبل الساعة 2 بعد الظهر يتم شحنها في نفس اليوم.'
    },
    {
      q: 'هل منتجاتكم مشمولة بالضمان؟',
      a: 'نعم! جميع المنتجات والقطع الإلكترونية لدينا أصلية وتأتي بضمان رسمي من المصنع لا يقل عن سنتين.'
    },
    {
      q: 'كيف يمكنني التحقق من توافق قطع الكمبيوتر؟',
      a: 'يمكنك استخدام المساعد الذكي المدمج لدينا (بنشمارك-تي) في أسفل الصفحة وسؤاله عن توافق القطع، أو حتى تحميل صورة للقطعة ليقوم بتحليلها فوراً.'
    },
    {
      q: 'كيف تعمل نقاط المكافآت؟',
      a: 'تكسب نقاط مكافأة بنسبة 5% من قيمة كل طلب مكتمل. يمكنك استبدال هذه النقاط بخصومات فورية في طلباتك القادمة من لوحة التحكم.'
    }
  ] : [
    {
      q: 'What payment methods do you support?',
      a: 'We support Cash on Delivery (COD) across all regions in Tunisia, direct bank transfers, and secure credit/debit card transactions.'
    },
    {
      q: 'How long does shipping/delivery take?',
      a: 'Standard delivery takes between 24 to 48 hours. Orders placed and verified before 2:00 PM are dispatched on the same business day.'
    },
    {
      q: 'Are the products covered by warranty?',
      a: 'Absolutely! All components, peripherals, and electronics sold are brand new, original, and backed by a minimum 2-year warranty.'
    },
    {
      q: 'How do I verify computer hardware compatibility?',
      a: 'You can chat with our AI Specialist (Benchmark-ia) at the bottom-right corner. You can ask assembly questions or upload physical images of sockets/slots for instant compatibility analysis.'
    },
    {
      q: 'How do Reward Points work?',
      a: 'You earn reward points equal to 5% of your total order value. Points are credited to your customer registry and can be redeemed for discounts on future orders via your profile dashboard.'
    }
  ];

  const terms = language === 'ar' ? {
    title: 'شروط الدعم والخدمة لبنشمارك-تي',
    intro: 'يرجى قراءة شروط الخدمة بعناية قبل استخدام متجرنا.',
    points: [
      'الأهلية والطلب: بتأكيد طلبك، فإنك تلتزم بالدفع والاستلام للمنتجات المحددة.',
      'سياسة الإرجاع: يحق للعميل طلب إرجاع المنتجات غير المستخدمة في تغليفها الأصلي في غضون 7 أيام من الاستلام.',
      'الضمان والدعم التقني: يغطي الضمان العيوب المصنعية فقط، ولا يغطي سوء الاستخدام أو الكسر الناتج عن تجميع خاطئ خارج ورشاتنا.',
      'تحديثات الأسعار: نحتفظ بالحق في تعديل الأسعار وعروض التخفيضات في أي وقت بما يتوافق مع العرض والمخزون.'
    ]
  } : {
    title: 'Benchmark-T Terms of Service & Support',
    intro: 'Please read our service terms carefully before placing orders or using the tech advisory systems.',
    points: [
      'Order Commitment: By placing an order, you agree to fulfill the payment amount on delivery or bank transfer.',
      'Return & Refund Policy: Unopened, brand-new components can be returned within 7 calendar days from receipt for exchange or refund.',
      'Warranty Coverage: Our standard 2-year warranty covers hardware failure and manufacturing issues. It does not cover user damage, overclocking mishaps, or improper socket force during assembly.',
      'System Customizations: Pricing, stock volume, and discounts are governed by active live database nodes and are subject to immediate adjustments.'
    ]
  };

  const privacy = language === 'ar' ? {
    title: 'سياسة حماية البيانات والخصوصية',
    intro: 'سلامة بياناتك هي أولويتنا القصوى في بنشمارك-تي.',
    points: [
      'التشفير والأمان: يتم حماية وتشفير جميع المعاملات وتفاصيل الدفع والطلبات باستخدام بروتوكولات تشفير SSL متقدمة.',
      'التخزين المحلي والملفات: نستخدم التخزين المحلي الآمن لحفظ معلومات سلتك وجلسات التشغيل دون مشاركتها.',
      'سجلات النظام: يتم تجميع سجلات خادم Express وسجلات قاعدة بيانات Neon فقط لأغراض تحسين الأداء والأمن السيبراني للمتجر.',
      'عدم مشاركة البيانات: لا نقوم ببيع أو مشاركة بياناتك الشخصية، هاتفك، أو بريدك الإلكتروني مع أي أطراف ثالثة على الإطلاق.'
    ]
  } : {
    title: 'Cryptographic Privacy & Data Safety Policy',
    intro: 'We maintain strict cryptographic security protocols to safeguard customer profiles and system transaction data.',
    points: [
      'Encryption Standards: Session states, personal shipping addresses, and transaction requests are encrypted via high-grade SSL connection channels.',
      'Zero Third-Party Sharing: Your contact registry, order history, and activity logs are kept strictly internal and are never shared or sold to marketing entities.',
      'Cookies & Session Files: Local storage is utilized to maintain active checkout carts, language selections, and light/dark theme flags to optimize client loading speeds.',
      'Neon Database Security: All persistent entries (SQL products, orders, and logs) are protected inside isolated Neon database partitions.'
    ]
  };

  const isRtl = language === 'ar';

  return (
    <div 
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
      id="support-hub-overlay"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="bg-white dark:bg-[#0e1712] border border-gray-200 dark:border-gray-800 w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800/80 flex justify-between items-center bg-gray-50 dark:bg-gray-900/10">
          <div className="text-left">
            <h3 className="font-sans font-bold text-gray-900 dark:text-[#F8FAFC] text-base sm:text-lg flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-blue-500" />
              <span>{isRtl ? 'مركز الدعم والمعلومات الفنية' : 'Tech Support & Information Hub'}</span>
            </h3>
            <p className="text-[10px] text-gray-400 font-mono mt-0.5">
              {isRtl ? 'دليل الأسئلة الشائعة • الشروط القانونية • سجلات النظام' : 'FAQ Manuals • Legal Policies • Server Diagnostics'}
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
            id="close-support-modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selector bar */}
        <div className="flex border-b border-gray-150 dark:border-gray-850 bg-gray-50/50 dark:bg-gray-900/40 p-2 overflow-x-auto gap-1">
          {[
            { id: 'faqs', label: isRtl ? 'الأسئلة الشائعة' : 'FAQs', icon: HelpCircle },
            { id: 'terms', label: isRtl ? 'شروط الخدمة' : 'Support Terms', icon: FileText },
            { id: 'privacy', label: isRtl ? 'سياسة الخصوصية' : 'Privacy Policy', icon: ShieldAlert }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-[#F8FAFC] hover:bg-gray-100 dark:hover:bg-gray-800/40'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panels */}
        <div className="flex-1 overflow-y-auto p-6 text-sm text-left">
          
          {/* 1. FAQs Content */}
          {activeTab === 'faqs' && (
            <div className="space-y-3" id="support-panel-faqs">
              {faqs.map((faq, idx) => {
                const isExpanded = expandedFaq === idx;
                return (
                  <div 
                    key={idx}
                    className="border border-gray-100 dark:border-gray-800/60 rounded-2xl overflow-hidden bg-gray-50/30 dark:bg-gray-900/20"
                  >
                    <button
                      onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                      className="w-full px-5 py-4 flex justify-between items-center text-left font-sans font-bold text-gray-900 dark:text-[#F8FAFC] text-xs sm:text-sm hover:bg-gray-100/50 dark:hover:bg-gray-800/20 transition-colors cursor-pointer"
                    >
                      <span className="pr-4">{faq.q}</span>
                      <span className="text-blue-500 text-lg shrink-0 font-mono">{isExpanded ? '−' : '+'}</span>
                    </button>
                    {isExpanded && (
                      <div className="px-5 pb-4 pt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-sans border-t border-gray-100/50 dark:border-gray-800/40 animate-in fade-in duration-200">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 2. Support Terms Content */}
          {activeTab === 'terms' && (
            <div className="space-y-4 font-sans text-gray-700 dark:text-gray-300" id="support-panel-terms">
              <div className="text-center space-y-1">
                <h4 className="font-bold text-gray-900 dark:text-[#F8FAFC] text-sm sm:text-base">{terms.title}</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">{terms.intro}</p>
              </div>
              <ul className="space-y-3 text-xs">
                {terms.points.map((pt, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 3. Privacy Policy Content */}
          {activeTab === 'privacy' && (
            <div className="space-y-4 font-sans text-gray-700 dark:text-gray-300" id="support-panel-privacy">
              <div className="text-center space-y-1">
                <h4 className="font-bold text-gray-900 dark:text-[#F8FAFC] text-sm sm:text-base">{privacy.title}</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">{privacy.intro}</p>
              </div>
              <ul className="space-y-3 text-xs">
                {privacy.points.map((pt, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <CheckCircle className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}



        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800/80 flex justify-end bg-gray-50 dark:bg-gray-900/10">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
          >
            {isRtl ? 'إغلاق مركز الدعم' : 'Dismiss Hub'}
          </button>
        </div>

      </div>
    </div>
  );
}

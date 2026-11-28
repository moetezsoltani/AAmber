import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, Lock, Eye, EyeOff, Key, Phone, UserPlus, CheckCircle2, X } from 'lucide-react';
import { Customer } from '../types';

// Vite exposes VITE_-prefixed vars to the client bundle.
const GOOGLE_CLIENT_ID = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';

interface LoginProps {
  customers: Customer[];
  onLogin: (customerId: string) => void;
  onAdminLogin: () => void;
  onAdminSuccess?: () => void;
  language?: 'en' | 'ar';
  // Set after a guest checkout to invite the shopper to sign in / sign up.
  notice?: { orderId: string; email: string; points: number; accountExists: boolean } | null;
  onDismissNotice?: () => void;
}

export default function Login({
  customers,
  onLogin,
  onAdminLogin,
  onAdminSuccess,
  language = 'en',
  notice = null,
  onDismissNotice
}: LoginProps) {
  const isAr = language === 'ar';
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  
  // Sign In inputs
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  
  // Sign Up inputs
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const [loading, setLoading] = useState(false);

  const t = {
    signIn: isAr ? 'تسجيل الدخول' : 'Sign In',
    signUp: isAr ? 'إنشاء حساب جديد' : 'Sign Up',
    emailLabel: isAr ? 'البريد الإلكتروني' : 'Email Address',
    emailPlaceholder: isAr ? 'أدخل بريدك الإلكتروني...' : 'Enter your email...',
    passwordLabel: isAr ? 'كلمة المرور' : 'Password',
    passwordPlaceholder: isAr ? 'أدخل كلمة المرور...' : 'Enter your password...',
    nameLabel: isAr ? 'الإسم الكامل' : 'Full Name',
    namePlaceholder: isAr ? 'أدخل إسمك بالكامل...' : 'Enter your full name...',
    phoneLabel: isAr ? 'رقم الهاتف' : 'Phone Number',
    phonePlaceholder: isAr ? 'أدخل رقم الهاتف...' : 'Enter your phone...',
    requiredFields: isAr ? 'يرجى ملء جميع الحقول المطلوبة.' : 'Please fill in all required fields.',
    invalidCredentials: isAr ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : 'Invalid email or password.',
    emailTaken: isAr ? 'البريد الإلكتروني مسجل بالفعل.' : 'Email is already registered.',
    registerSuccess: isAr ? 'تم تسجيل الحساب بنجاح! جاري الدخول...' : 'Account registered successfully! Logging in...',
    orDivider: isAr ? 'أو' : 'or',
    googleSuccess: isAr ? 'تم تسجيل الدخول عبر جوجل! جاري الدخول...' : 'Signed in with Google! Logging in...',
    googleFailed: isAr ? 'فشل تسجيل الدخول عبر جوجل.' : 'Google sign-in failed.',
    googleNotConfigured: isAr
      ? 'لتفعيل الدخول عبر جوجل، أضف VITE_GOOGLE_CLIENT_ID إلى ملف env.'
      : 'To enable Google sign-in, set VITE_GOOGLE_CLIENT_ID in your .env file.'
  };

  // Receives the Google ID-token credential and exchanges it for a customer session.
  const handleGoogleCredential = async (response: any) => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response?.credential })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.googleFailed);
      if (data.token) localStorage.setItem('authToken', data.token);
      setSuccess(t.googleSuccess);
      setTimeout(() => onLogin(data.user?.id || data.id), 800);
    } catch (err: any) {
      setError(err.message || t.googleFailed);
    } finally {
      setLoading(false);
    }
  };

  // Load Google Identity Services and render the official "Continue with Google" button.
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;
    let cancelled = false;

    const renderBtn = () => {
      const g = (window as any).google;
      if (cancelled || !g?.accounts?.id || !googleBtnRef.current) return;
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential
      });
      const isDark = document.documentElement.classList.contains('dark');
      googleBtnRef.current.innerHTML = '';
      g.accounts.id.renderButton(googleBtnRef.current, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        logo_alignment: 'center',
        width: 320
      });
      setGoogleReady(true);
    };

    if ((window as any).google?.accounts?.id) {
      renderBtn();
    } else {
      let script = document.getElementById('google-gsi-script') as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.id = 'google-gsi-script';
        document.head.appendChild(script);
      }
      script.addEventListener('load', renderBtn);
    }

    return () => { cancelled = true; };
    // Re-render on tab/language switch so button theme & callback stay current.
  }, [activeTab, language]);

  // Arriving from a guest checkout: prefill the email and steer to the right tab.
  useEffect(() => {
    if (notice) {
      setActiveTab(notice.accountExists ? 'signin' : 'signup');
      setSignInEmail(notice.email);
      setSignUpEmail(notice.email);
    }
  }, [notice]);

  // Credentials are verified server-side; on success the server returns a signed JWT.
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!signInEmail.trim() || !signInPassword) {
      setError(t.requiredFields);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: signInEmail.trim(), password: signInPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.invalidCredentials);
      if (data.token) localStorage.setItem('authToken', data.token);
      if (data.role === 'admin') {
        (onAdminSuccess || onAdminLogin)();
      } else {
        onLogin(data.user.id);
      }
    } catch (err: any) {
      setError(err.message || t.invalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!signUpName.trim() || !signUpEmail.trim() || !signUpPassword) {
      setError(t.requiredFields);
      setLoading(false);
      return;
    }

    // Call API to create customer
    fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: signUpName.trim(),
        email: signUpEmail.trim(),
        password: signUpPassword,
        phone: signUpPhone.trim()
      })
    })
      .then(async (res) => {
        let data: any = {};
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await res.json();
        } else {
          const text = await res.text();
          throw new Error(text || `Server Error: ${res.status}`);
        }
        if (!res.ok) {
          throw new Error(data.error || t.emailTaken);
        }
        if (data.token) localStorage.setItem('authToken', data.token);
        setSuccess(t.registerSuccess);
        setTimeout(() => {
          onLogin(data.user?.id || data.id);
        }, 1200);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className={`max-w-md mx-auto my-12 p-8 rounded-3xl border border-gray-150 dark:border-gray-800 bg-white dark:bg-[#0e1712] shadow-xl ${isAr ? 'text-right' : 'text-left'}`} id="login-terminal">
      
      {/* Icon logo */}
      <div className="text-center mb-6">
        <div className="inline-flex p-3.5 bg-blue-600/10 text-blue-600 rounded-full mb-2">
          {activeTab === 'signin' ? <Key className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
        </div>
      </div>

      {/* Post-checkout invitation banner (guest orders) */}
      {notice && (
        <div className="mb-6 p-4 rounded-2xl border border-lime-500/30 bg-lime-500/10 relative">
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              className="absolute top-2.5 right-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <p className="text-sm font-bold text-lime-600 dark:text-lime-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {isAr ? `تم تسجيل طلبك ${notice.orderId} بنجاح!` : `Order ${notice.orderId} placed successfully!`}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-300 mt-1.5 leading-relaxed pr-4">
            {notice.accountExists
              ? (isAr ? 'سجّل الدخول لمتابعة طلبك' : 'Sign in to track your order')
              : (isAr ? 'أنشئ حساباً لمتابعة طلبك' : 'Create an account to track your order')}
            {' '}
            {isAr ? 'واحصل على' : 'and earn'}{' '}
            <span className="font-bold text-lime-600 dark:text-lime-400">{notice.points}</span>{' '}
            {isAr ? 'نقطة ولاء 🎁' : 'loyalty points 🎁'}
          </p>
        </div>
      )}

      {/* Tabs Switcher */}
      <div className="flex border-b border-gray-100 dark:border-gray-800 mb-6" id="login-tabs">
        <button
          type="button"
          onClick={() => { setActiveTab('signin'); setError(''); setSuccess(''); }}
          className={`flex-1 pb-3 text-sm font-sans font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'signin'
              ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
              : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          {t.signIn}
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('signup'); setError(''); setSuccess(''); }}
          className={`flex-1 pb-3 text-sm font-sans font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'signup'
              ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
              : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
          }`}
        >
          {t.signUp}
        </button>
      </div>

      {error && (
        <div className="mb-5 p-3.5 text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/15 rounded-xl">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 p-3.5 text-xs font-semibold text-green-500 bg-green-500/10 border border-green-500/15 rounded-xl">
          {success}
        </div>
      )}

      {/* Form: Sign In */}
      {activeTab === 'signin' && (
        <form onSubmit={handleSignIn} className="space-y-4">
          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.emailLabel}
            </label>
            <div className="relative">
              <input
                type="text"
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10' : 'text-left pl-10'}`}
              />
              <Mail className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
            </div>
          </div>

          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.passwordLabel}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
                placeholder={t.passwordPlaceholder}
                autoComplete="current-password"
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10 pl-10' : 'text-left pl-10 pr-10'}`}
              />
              <Lock className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
              
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute top-3 text-gray-400 hover:text-gray-600 cursor-pointer ${isAr ? 'left-3' : 'right-3'}`}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/10 transition-all cursor-pointer"
          >
            {t.signIn}
          </button>
        </form>
      )}

      {/* Form: Sign Up */}
      {activeTab === 'signup' && (
        <form onSubmit={handleSignUp} className="space-y-4">
          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.nameLabel} *
            </label>
            <div className="relative">
              <input
                type="text"
                value={signUpName}
                onChange={(e) => setSignUpName(e.target.value)}
                placeholder={t.namePlaceholder}
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10' : 'text-left pl-10'}`}
                required
              />
              <User className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
            </div>
          </div>

          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.emailLabel} *
            </label>
            <div className="relative">
              <input
                type="email"
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10' : 'text-left pl-10'}`}
                required
              />
              <Mail className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
            </div>
          </div>

          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.phoneLabel}
            </label>
            <div className="relative">
              <input
                type="tel"
                value={signUpPhone}
                onChange={(e) => setSignUpPhone(e.target.value)}
                placeholder={t.phonePlaceholder}
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10' : 'text-left pl-10'}`}
              />
              <Phone className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
            </div>
          </div>

          <div>
            <label className="text-xs font-sans font-bold text-gray-500 dark:text-gray-400 block mb-1">
              {t.passwordLabel} *
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={signUpPassword}
                onChange={(e) => setSignUpPassword(e.target.value)}
                placeholder={t.passwordPlaceholder}
                autoComplete="new-password"
                className={`w-full py-2.5 px-3.5 text-xs rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 ${isAr ? 'text-right pr-10 pl-10' : 'text-left pl-10 pr-10'}`}
                required
              />
              <Lock className={`absolute top-3 h-4 w-4 text-gray-400 ${isAr ? 'right-3' : 'left-3'}`} />
              
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`absolute top-3 text-gray-400 hover:text-gray-600 cursor-pointer ${isAr ? 'left-3' : 'right-3'}`}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/10 transition-all cursor-pointer disabled:bg-gray-450"
          >
            {loading ? (isAr ? 'جاري التسجيل...' : 'Registering...') : t.signUp}
          </button>
        </form>
      )}

      {/* Divider + Google Sign-In / Sign-Up (available on both tabs) */}
      <div className="mt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{t.orDivider}</span>
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
        </div>
        {GOOGLE_CLIENT_ID ? (
          <div className="relative flex justify-center min-h-[44px]">
            <div ref={googleBtnRef} />
            {!googleReady && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="h-[44px] w-[320px] max-w-full rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 animate-pulse" />
              </div>
            )}
          </div>
        ) : (
          <p className="text-center text-[11px] text-gray-400 leading-relaxed px-2">{t.googleNotConfigured}</p>
        )}
      </div>
    </div>
  );
}

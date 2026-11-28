import React, { useState } from 'react';
import { ShieldCheck, Eye, EyeOff, Lock, X } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  language: 'en' | 'ar';
}

export default function AdminLoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  language
}: AdminLoginModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  
  if (!isOpen) return null;

  const isRtl = language === 'ar';

  const t = {
    title: isRtl ? 'بوابة دخول الإدارة' : 'Admin Gate Authentication',
    subtitle: isRtl ? 'يرجى إدخال رمز الأمان للوصول إلى لوحة التحكم.' : 'Please enter security passcode to access console.',
    placeholder: isRtl ? 'أدخل كلمة المرور (افتراضي: admin)' : 'Enter password (default: admin)',
    submit: isRtl ? 'تسجيل الدخول' : 'Access Dashboard',
    cancel: isRtl ? 'إلغاء' : 'Cancel',
    wrongPass: isRtl ? 'كلمة المرور غير صحيحة. يرجى المحاولة مجدداً.' : 'Invalid security credentials. Try again.'
  };

  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Passcode is verified server-side; a signed admin JWT is returned.
      const res = await fetch('/api/auth/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.wrongPass);
      localStorage.setItem('authToken', data.token);
      setPassword('');
      onLoginSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || t.wrongPass);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-sm bg-white dark:bg-[#060b08] border border-gray-150 dark:border-gray-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden transition-all duration-300"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Glow decoration */}
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-blue-600/10 rounded-full blur-xl"></div>
        <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-cyan-400/10 rounded-full blur-xl"></div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {/* Logo and title */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 flex items-center justify-center text-blue-600 dark:text-cyan-400 mb-3 shadow-inner">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="font-sans font-bold text-lg text-gray-900 dark:text-[#F8FAFC]">
            {t.title}
          </h2>
          <p className="text-xs text-gray-400 mt-1 px-4 leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {/* Login form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="relative">
            <div className={`absolute inset-y-0 ${isRtl ? 'right-3' : 'left-3'} flex items-center pointer-events-none text-gray-400`}>
              <Lock className="h-4 w-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.placeholder}
              className={`w-full ${isRtl ? 'pr-9 pl-10' : 'pl-9 pr-10'} py-2.5 text-xs border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-[#F8FAFC] placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all`}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className={`absolute inset-y-0 ${isRtl ? 'left-3' : 'right-3'} flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer`}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {error && (
            <p className="text-[10px] text-red-500 font-semibold text-center mt-1 animate-pulse">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-bold border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? (isRtl ? 'جارٍ التحقق...' : 'Verifying…') : t.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

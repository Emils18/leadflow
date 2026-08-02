import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { useAuth } from '../context/AuthContext';
import {
  Mail,
  Lock,
  Loader2,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  X,
  Key,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import LegalDocumentModal from '../components/LegalDocumentModal';

export default function Login() {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [legalDocKey, setLegalDocKey] = useState(null);

  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [drawBars, setDrawBars] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDrawBars(true), 200);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password, rememberMe);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const barData = [
    { day: 'Mon', value: 35 },
    { day: 'Tue', value: 60 },
    { day: 'Wed', value: 48 },
    { day: 'Thu', value: 90 },
    { day: 'Fri', value: 58 },
    { day: 'Sat', value: 25 },
    { day: 'Sun', value: 15 },
  ];

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-white font-sans">
      {/* Left Preview Panel */}
      <div className="hidden lg:flex lg:col-span-7 xl:col-span-8 bg-gradient-to-br from-blue-700 via-blue-600 to-blue-700 relative items-center justify-center p-12 overflow-hidden">
        <div className="absolute top-10 left-12 w-48 h-48 bg-white/10 backdrop-blur-md rounded-full border border-white/20" />
        <div className="absolute bottom-16 right-16 w-72 h-72 bg-white/10 backdrop-blur-xl rounded-full border border-white/20" />
        <div className="absolute top-[35%] right-[10%] w-32 h-32 bg-white/5 backdrop-blur-md rounded-full border border-white/10" />

        <div className="absolute bottom-[-12%] right-[-10%] w-[360px] h-[360px] bg-purple-500/30 rounded-full blur-3xl" />

        <div className="relative w-full max-w-[460px] z-10">
          <div className="bg-white/10 backdrop-blur-xl border border-white/30 rounded-3xl p-8 text-white shadow-2xl">
            <div className="flex items-center gap-3 mb-8">
              <div className="h-11 w-11 rounded-2xl bg-white/20 flex items-center justify-center">
                <TrendingUp size={24} />
              </div>

              <div>
                <h2 className="text-xl font-black tracking-tight">LeadFlow CRM</h2>
                <p className="text-xs text-blue-100">Outreach performance workspace</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5 mb-8">
              <div className="bg-white/10 border border-white/20 rounded-2xl p-5">
                <p className="text-xs font-bold tracking-widest text-blue-100">TOTAL LEADS</p>
                <h3 className="text-4xl font-black mt-2">2,847</h3>
                <p className="text-emerald-300 text-sm mt-1">+12% this month</p>
              </div>

              <div className="bg-white/10 border border-white/20 rounded-2xl p-5">
                <p className="text-xs font-bold tracking-widest text-blue-100">CONVERTED</p>
                <h3 className="text-4xl font-black mt-2">324</h3>
                <p className="text-emerald-300 text-sm mt-1">+8% this month</p>
              </div>
            </div>

            <div className="bg-white/10 border border-white/20 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-6">
                <BarChart3 size={18} />
                <p className="text-xs font-bold tracking-widest text-blue-100">WEEKLY OUTREACH</p>
              </div>

              <div className="h-44 flex items-end gap-5">
                {barData.map((item, index) => (
                  <div key={item.day} className="flex-1 h-full flex flex-col justify-end items-center gap-3">
                    <div
                      className={`w-full rounded-t-2xl transition-all duration-700 ${index === 3 ? 'bg-white' : 'bg-white/45'}`}
                      style={{
                        height: drawBars ? `${item.value}%` : '0%',
                        transitionDelay: `${index * 70}ms`,
                      }}
                    />

                    <span className="text-[10px] text-blue-100 font-semibold uppercase">{item.day}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 mt-8">
              {[
                'Sarah Chen — Converted',
                'James Okafor — Demo Scheduled',
                'Priya Sharma — Replied',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl py-3 px-5 text-sm">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>

                  <span className="text-blue-100">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-white/90 text-sm font-medium mt-8">
            Turn prospects into revenue.
            <br />
            <span className="text-blue-100 text-xs">The CRM built for modern outreach teams.</span>
          </p>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="col-span-12 lg:col-span-5 xl:col-span-4 flex items-center justify-center bg-white p-8">
        <div className="w-full max-w-md animate-fade-in">
          <div className="flex items-center gap-3 mb-10">
            <div className="h-11 w-11 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <TrendingUp size={24} />
            </div>

            <span className="font-black text-3xl tracking-tight text-slate-900">LeadFlow</span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-slate-900">Welcome back</h1>

          <p className="text-slate-500 mt-2">Sign in to continue managing your pipeline.</p>

          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors ${
                    emailFocused ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />

                <input
                  type="email"
                  required
                  value={email}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
                Password
              </label>

              <div className="relative">
                <Lock
                  size={18}
                  className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors ${
                    passwordFocused ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 outline-none text-sm transition-all"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-blue-600 rounded"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => setForgotModalOpen(true)}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:scale-95 transition-all text-white font-bold rounded-2xl text-sm uppercase tracking-widest shadow-lg shadow-blue-600/25 disabled:opacity-70 flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  Sign in to LeadFlow
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-500 leading-5">
            By signing in, you confirm you are an authorized CubeTech user and will use LeadFlow only
            for approved lead management and outreach.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setLegalDocKey('privacy')}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalDocKey('acceptableUse')}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Acceptable Use
            </button>
          </div>
        </div>
      </div>

      {forgotModalOpen && (
        <ForgotPasswordModal onClose={() => setForgotModalOpen(false)} />
      )}

      {legalDocKey && (
        <LegalDocumentModal
          documentKey={legalDocKey}
          onClose={() => setLegalDocKey(null)}
        />
      )}
    </div>
  );
}

function ForgotPasswordModal({ onClose }) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState(null);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) return;

    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(data.message || 'Reset code sent to your email.');
        if (data.userId) {
          setUserId(data.userId);
          setStep(2);
        }
      } else {
        setError(data.error || 'Failed to request reset code.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to connect to authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!resetCode.trim() || !newPassword.trim()) {
      setError('Both reset code and new password are required.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          resetToken: resetCode.trim(),
          new_password: newPassword.trim(),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('Password reset successful! You can now log in.');
        setTimeout(() => onClose(), 2500);
      } else {
        setError(data.error || 'Failed to reset password.');
      }
    } catch (err) {
      console.error(err);
      setError('Server connection error resetting password.');
    } finally {
      setLoading(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-pop z-10 p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Key size={20} className="text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Forgot Password</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {message && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Enter your account email. We will send a secure password reset code to your inbox via SMTP.
            </p>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Email Address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : 'Send Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Check your email inbox for the reset code and enter your new password below.
            </p>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Reset Code
              </label>

              <textarea
                rows={2}
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="Paste code from email..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-blue-600 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                New Password
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-1/3 py-3 border border-slate-200 text-slate-600 font-semibold rounded-xl text-xs"
              >
                Back
              </button>

              <button
                type="submit"
                disabled={loading}
                className="w-2/3 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}
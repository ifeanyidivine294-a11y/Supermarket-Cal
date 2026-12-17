import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShoppingCart,
  MapPin,
  Lock,
  Mail,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  User,
  ExternalLink,
} from 'lucide-react';

type AuthView = 'choice' | 'email-login' | 'email-register' | 'forgot-password';

export const AuthScreen: React.FC = () => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    isAuthSubmitting,
    authError,
    authErrorCode,
    clearAuthError,
  } = useApp();

  const [view, setView] = useState<AuthView>('choice');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchView = (nextView: AuthView) => {
    clearAuthError();
    setLocalError(null);
    setSuccessMessage(null);
    setView(nextView);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);
    if (!email.trim() || !password) {
      setLocalError('Please enter your email address and password.');
      return;
    }
    setIsSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch {
      // Error surfaced via authError in context
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);
    if (!fullName.trim()) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match. Please confirm your password.');
      return;
    }
    setIsSubmitting(true);
    try {
      await registerWithEmail(fullName, email, password);
    } catch {
      // Error surfaced via authError
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMessage(null);
    if (!email.trim()) {
      setLocalError('Please enter your registered email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      await resetPassword(email);
      setSuccessMessage('Password reset instructions have been sent to your email inbox.');
    } catch {
      // Error surfaced via authError
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedError = localError || authError;

  return (
    <div className="min-h-screen bg-[#F1F5FC] text-[#15243A] flex flex-col justify-between overflow-x-hidden">
      {/* Top Hero Header with Supermarket Storefront Backdrop */}
      <div className="relative bg-[#071B3A] text-white overflow-hidden pb-14 sm:pb-16">
        {/* Background Storefront Photography */}
        <img
          src="/assets/aistudio/file_00000000c24c8243bdd627c33af2edb7_e6c63493.png"
          alt="Trusted SupermarketCal Storefront in Asaba"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#071B3A]/95 via-[#071B3A]/65 to-[#071B3A]/85" />

        {/* Top Bar inside Hero */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center shadow-lg">
              <ShoppingCart className="w-6 h-6 text-white" />
            </div>
            <div className="border-l border-white/25 pl-3">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none text-white">
                Trusted <span className="text-[#12A84A]">SupermarketCal</span>
              </h1>
              <p className="text-xs italic text-slate-200 mt-1 font-medium">
                Shop Smart. Pay Less.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#071B3A]/80 backdrop-blur-md border border-white/20 text-xs font-semibold text-white shrink-0">
            <MapPin className="w-3.5 h-3.5 text-[#12A84A]" />
            <span>Asaba, Nigeria</span>
          </div>
        </div>

        {/* Hero Tagline Spacer */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-6 text-center">
          <p className="text-xs sm:text-sm font-semibold text-emerald-300 tracking-wide">
            Supermarket POS · Dual-Tier Pricing Calculator · Real-Time Inventory Sync
          </p>
        </div>

        {/* Green Curved Accent Strip */}
        <div className="absolute bottom-0 left-0 right-0 h-4 bg-[#12A84A] rounded-t-[50%]" />
      </div>

      {/* Main White Elevated Auth Card */}
      <div className="relative z-20 px-4 -mt-10 sm:-mt-12 mb-6 flex-1 flex flex-col items-center">
        <div className="w-full max-w-md bg-white rounded-[28px] shadow-2xl shadow-slate-900/10 border border-slate-200/80 px-6 sm:px-8 pt-10 pb-7 relative">
          {/* Top Center Green Lock Badge */}
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-[#12A84A] text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 ring-4 ring-white">
            <Lock className="w-6 h-6" />
          </div>

          {/* Card Heading */}
          <div className="text-center mb-6">
            <h2 className="text-xl sm:text-2xl font-black text-[#071B3A] leading-tight">
              Welcome to
              <span className="block mt-0.5">
                Trusted Supermarket<span className="text-[#12A84A]">Cal</span>
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1.5">
              Your trusted supermarket, now smarter and easier.
            </p>
          </div>

          {/* Error & Success Alerts */}
          {displayedError && (
            <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span className="leading-relaxed font-medium">{displayedError}</span>
              </div>

              {(authErrorCode === 'auth/internal-error' ||
                authErrorCode === 'auth/web-storage-unsupported' ||
                authErrorCode === 'auth/popup-blocked') && (
                <div className="pl-6 flex flex-wrap items-center gap-2">
                  {typeof window !== 'undefined' && (
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-red-200 text-[#071B3A] font-bold text-[11px] hover:bg-slate-50 shadow-xs"
                    >
                      <ExternalLink className="w-3 h-3 text-[#12A84A]" />
                      Open App in New Tab
                    </a>
                  )}
                  {view === 'choice' && (
                    <button
                      type="button"
                      onClick={() => switchView('email-login')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#071B3A] text-white font-bold text-[11px] hover:bg-[#0E2B57]"
                    >
                      Use Email Login
                    </button>
                  )}
                </div>
              )}

              {authErrorCode === 'auth/operation-not-allowed' && (
                <div className="pl-6">
                  <a
                    href="https://console.firebase.google.com/project/zany-apricot-5n96h/authentication/providers"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-red-200 text-[#1769E0] font-bold text-[11px] hover:bg-slate-50 shadow-xs"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Enable Email/Password in Firebase Console
                  </a>
                </div>
              )}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#12A84A]" />
              <span className="leading-relaxed font-medium">{successMessage}</span>
            </div>
          )}

          {/* VIEW 1: PRIMARY CHOICE (Matches Mockup) */}
          {view === 'choice' && (
            <div className="space-y-4">
              {/* Option A: Continue with Google */}
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={isAuthSubmitting}
                className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-200 text-[#15243A] font-bold text-sm flex items-center justify-between shadow-sm transition-all disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="border-l border-slate-200 pl-3">
                    {isAuthSubmitting ? 'Connecting to Google...' : 'Continue with Google'}
                  </span>
                </div>
                {isAuthSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {/* OR Divider */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-x-0 h-px bg-slate-200" />
                <span className="relative bg-white px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  OR
                </span>
              </div>

              {/* Option B: Login with Email */}
              <button
                type="button"
                onClick={() => switchView('email-login')}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#071B3A] hover:bg-[#0E2B57] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-between shadow-lg shadow-[#071B3A]/20 transition-all"
              >
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-white shrink-0" />
                  <span className="border-l border-white/20 pl-3">Login with Email</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => switchView('email-register')}
                  className="text-xs font-bold text-[#1769E0] hover:underline"
                >
                  New staff member? Create an Email Account
                </button>
              </div>
            </div>
          )}

          {/* VIEW 2: EMAIL & PASSWORD SIGN IN */}
          {view === 'email-login' && (
            <form onSubmit={handleEmailLogin} className="space-y-3.5">
              <button
                type="button"
                onClick={() => switchView('choice')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#071B3A] mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign-In Options</span>
              </button>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@trustedsupermarketcal.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => switchView('forgot-password')}
                    className="text-[11px] font-bold text-[#1769E0] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-2xl bg-[#071B3A] hover:bg-[#0E2B57] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchView('email-register')}
                  className="font-bold text-[#12A84A] hover:underline"
                >
                  Create Account
                </button>
              </div>
            </form>
          )}

          {/* VIEW 3: CREATE ACCOUNT WITH EMAIL */}
          {view === 'email-register' && (
            <form onSubmit={handleEmailRegister} className="space-y-3">
              <button
                type="button"
                onClick={() => switchView('choice')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#071B3A]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign-In Options</span>
              </button>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Chinedu Okeke"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Confirm</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="rounded border-slate-300 text-[#12A84A] focus:ring-[#12A84A]"
                />
                <span>Show passwords</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-2xl bg-[#12A84A] hover:bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <span>Create Staff Account</span>
                )}
              </button>

              <div className="text-center text-xs text-slate-500 pt-1">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchView('email-login')}
                  className="font-bold text-[#1769E0] hover:underline"
                >
                  Login Here
                </button>
              </div>
            </form>
          )}

          {/* VIEW 4: FORGOT PASSWORD */}
          {view === 'forgot-password' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <button
                type="button"
                onClick={() => switchView('email-login')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#071B3A]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Email Sign-In</span>
              </button>

              <div>
                <h3 className="text-sm font-extrabold text-[#071B3A]">Reset Your Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter the email address associated with your staff account and we will send a password reset link.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#12A84A] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-2xl bg-[#1769E0] hover:bg-blue-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <span>Send Password Reset Email</span>
                )}
              </button>
            </form>
          )}

          {/* Secure & Reliable Powered by Firebase Strip */}
          <div className="mt-6 p-3.5 rounded-2xl bg-[#F1F5FC] border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#12A84A] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-[#071B3A] leading-tight">
                  Secure & Reliable
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  Powered by Firebase
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-amber-600 font-extrabold text-xs">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M4.1 14.5L7.5 2.1c.1-.4.6-.5.9-.2l3.4 6.3-7.7 6.3zm15.8 0l-3-11.8c-.1-.4-.6-.5-.9-.2L3.5 19.5l8.5 4.8c.6.3 1.3.3 1.9 0l8-4.8-2-5zm-7.9 3.2l-3.3-6.2 9.2 6.2h-5.9z" />
              </svg>
              <span className="text-[#071B3A]">Firebase</span>
            </div>
          </div>
        </div>

        {/* Bottom 3 Feature Icons (Fast Sales Calculator, Real-Time Reports, Secure Access) */}
        <div className="w-full max-w-md grid grid-cols-3 divide-x divide-slate-200 mt-6 text-center">
          <div className="px-2 flex flex-col items-center">
            <ShoppingCart className="w-6 h-6 text-[#071B3A] mb-1.5" />
            <span className="text-xs font-bold text-[#071B3A] leading-tight">
              Fast Sales Calculator
            </span>
          </div>
          <div className="px-2 flex flex-col items-center">
            <TrendingUp className="w-6 h-6 text-[#12A84A] mb-1.5" />
            <span className="text-xs font-bold text-[#071B3A] leading-tight">
              Real-Time Reports
            </span>
          </div>
          <div className="px-2 flex flex-col items-center">
            <ShieldCheck className="w-6 h-6 text-[#071B3A] mb-1.5" />
            <span className="text-xs font-bold text-[#071B3A] leading-tight">
              Secure Access
            </span>
          </div>
        </div>
      </div>

      {/* Curved Dark Navy Footer */}
      <footer className="relative bg-[#071B3A] text-white pt-6 pb-5 px-4 text-center overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-2 bg-[#12A84A]" />
        <p className="text-base font-extrabold italic tracking-wide text-white">
          Shop Smart. Pay Less.
        </p>
        <p className="text-xs text-slate-300 mt-1">
          Trusted SupermarketCal · Asaba, Nigeria
        </p>
      </footer>
    </div>
  );
};

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Coffee,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Monitor,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from './useAuth';

const ROLE_PRESETS = {
  cashier: {
    label: 'Cashier',
    icon: UserCheck,
    email: 'cashier@coffeeshop.com',
    password: 'password123',
    hint: 'POS register & live customer display',
  },
  admin: {
    label: 'Admin',
    icon: ShieldCheck,
    email: 'admin@coffeeshop.com',
    password: 'password123',
    hint: 'Full access: POS, products, stock & reports',
  },
};

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedPreset, setSelectedPreset] = useState('cashier');
  const [email, setEmail] = useState(ROLE_PRESETS.cashier.email);
  const [password, setPassword] = useState(ROLE_PRESETS.cashier.password);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fromPath = location.state?.from?.pathname;

  function handlePresetSelect(roleKey) {
    setSelectedPreset(roleKey);
    setEmail(ROLE_PRESETS[roleKey].email);
    setPassword(ROLE_PRESETS[roleKey].password);
    setErrorMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your staff email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const signedInUser = await login(trimmedEmail, password);
      const fallbackTarget =
        signedInUser?.role === 'admin' && fromPath?.startsWith('/admin')
          ? fromPath
          : fromPath && !fromPath.startsWith('/admin')
            ? fromPath
            : '/pos';
      navigate(fallbackTarget, { replace: true });
    } catch (err) {
      if (err?.status === 401) {
        setErrorMessage(err.message || 'Invalid email or password.');
      } else if (err?.status === 403) {
        setErrorMessage(err.message || 'Your staff account is disabled.');
      } else if (err?.status === 429) {
        setErrorMessage('Too many login attempts. Please wait a moment and try again.');
      } else if (err?.status === 422 && err?.data?.errors) {
        const firstField = Object.values(err.data.errors)[0];
        setErrorMessage(
          Array.isArray(firstField) ? firstField[0] : 'Please check your input.'
        );
      } else {
        setErrorMessage(
          err?.message || 'Unable to reach the POS server. Ensure the backend is running.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] saas-card overflow-hidden grid grid-cols-1 md:grid-cols-[1fr_1.15fr]">
        {/* Left: Coffee Shop Brand Panel */}
        <div className="bg-primary text-on-primary p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-accent text-on-primary flex items-center justify-center shadow-sm">
                <Coffee className="w-5.5 h-5.5" />
              </div>
              <div>
                <p className="title-md text-on-primary leading-tight">
                  Roast &amp; Till
                </p>
                <p className="label-sm text-on-primary-container/80">
                  Coffee Shop POS
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-heading text-3xl font-bold tracking-tight leading-tight">
                Craft every cup,
                <br />
                <span className="text-accent">streamline every order.</span>
              </h1>
              <p className="body-md text-on-primary-container/85 leading-relaxed">
                Fast counter checkout, drink customization, real-time stock
                tracking, and dual-currency KHQR &amp; cash payments.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-on-primary-container/80 label-sm">
              <span>Counter Display</span>
              <Link
                to="/customer-display"
                className="inline-flex items-center gap-1.5 text-accent hover:underline font-medium"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Open Screen</span>
              </Link>
            </div>
            <p className="mono-sm text-[11px] text-on-primary-container/60">
              1 USD = 4,100 KHR • Cash &amp; Bakong KHQR
            </p>
          </div>
        </div>

        {/* Right: Sign In Form */}
        <div className="p-7 sm:p-10 flex flex-col justify-center space-y-6 bg-surface-container-lowest">
          <div className="space-y-1">
            <h2 className="headline-lg text-on-surface">Staff Sign In</h2>
            <p className="body-sm text-on-surface-variant">
              Sign in with your staff credentials to open the register.
            </p>
          </div>

          {/* Quick Role Switcher */}
          <div className="space-y-2">
            <div
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-surface-container-low border border-outline-variant/60"
              role="tablist"
              aria-label="Quick role presets"
            >
              {Object.entries(ROLE_PRESETS).map(([key, preset]) => {
                const isActive = selectedPreset === key;
                const Icon = preset.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handlePresetSelect(key)}
                    className={`py-2 px-3 rounded-lg label-md font-medium inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-surface-container-lowest text-on-surface shadow-sm border border-outline-variant/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-accent' : 'text-on-surface-variant'
                      }`}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="label-sm text-on-surface-variant">
              {ROLE_PRESETS[selectedPreset].hint}
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="body-sm font-medium">{errorMessage}</span>
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="staff-email"
                className="block label-md font-medium text-on-surface"
              >
                Staff Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="staff-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@coffeeshop.com"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="staff-password"
                className="block label-md font-medium text-on-surface"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="staff-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 pl-10 pr-11 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-primary text-on-primary label-lg flex items-center justify-center gap-2 hover:bg-primary-container disabled:opacity-60 transition-all duration-150 active:scale-[0.99] cursor-pointer mt-2"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-accent animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Register</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

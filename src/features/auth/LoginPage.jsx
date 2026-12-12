import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';

const ROLE_PRESETS = {
  cashier: {
    label: 'Cashier',
    email: 'cashier@coffeeshop.com',
    password: 'password123',
    hint: 'POS register & customer display',
  },
  admin: {
    label: 'Admin Access',
    email: 'admin@coffeeshop.com',
    password: 'password123',
    hint: 'Full access: POS, products & reports',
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
      <div className="w-full max-w-[440px] rounded-3xl bg-surface-container-lowest p-7 sm:p-9 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-13 h-13 rounded-2xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
              <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
              <line x1="6" y1="2" x2="6" y2="4" />
              <line x1="10" y1="2" x2="10" y2="4" />
              <line x1="14" y1="2" x2="14" y2="4" />
            </svg>
          </div>

          <div className="space-y-1">
            <h1 className="headline-lg text-on-surface">Roast &amp; Till</h1>
            <p className="body-sm text-on-surface-variant">
              Coffee Shop POS • Staff Terminal Sign In
            </p>
          </div>
        </div>

        {/* Role Preset Switcher (matches Figma Login pill toggle) */}
        <div className="space-y-2">
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface-container-low"
            role="tablist"
            aria-label="Demo role presets"
          >
            {Object.entries(ROLE_PRESETS).map(([key, preset]) => {
              const isActive = selectedPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handlePresetSelect(key)}
                  className={`py-2 px-4 rounded-full label-md transition-all duration-100 ease-out cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <p className="text-center label-sm text-on-surface-variant">
            {ROLE_PRESETS[selectedPreset].hint}
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-4 py-3 text-error flex items-start gap-2.5"
          >
            <svg
              className="w-4 h-4 mt-0.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span className="body-sm font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="staff-email"
              className="block label-md text-on-surface"
            >
              Staff Email
            </label>
            <input
              id="staff-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@coffeeshop.com"
              className="w-full h-11 px-4 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-100"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="staff-password"
              className="block label-md text-on-surface"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="staff-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-4 pr-11 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all duration-100"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-full bg-primary text-on-primary label-lg flex items-center justify-center gap-2 hover:bg-primary-container disabled:opacity-60 transition-all duration-100 ease-out active:scale-[0.99] cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-accent animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In to Register</span>
            )}
          </button>
        </form>

        {/* Terminal Status Well (mirrors Figma Login bottom status box) */}
        <div className="rounded-2xl bg-surface-container-low p-4 space-y-2.5">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="label-sm">Auth Endpoints</span>
            <span className="mono-sm text-[11px] text-secondary bg-accent-soft px-2 py-0.5 rounded-full">
              Sanctum Bearer
            </span>
          </div>
          <div className="flex items-center justify-between mono-sm text-[11px] text-on-surface-variant">
            <span>POST /auth/login</span>
            <span>GET /auth/me</span>
          </div>
          <div className="pt-1 border-t border-dashed border-outline-variant flex items-center justify-between">
            <span className="label-sm text-on-surface-variant">
              Public Counter Screen
            </span>
            <Link
              to="/customer-display"
              className="label-sm text-secondary hover:text-accent transition-colors"
            >
              Open /customer-display →
            </Link>
          </div>
        </div>
      </div>

      <p className="mt-5 label-sm text-on-surface-variant">
        Roast &amp; Till POS • 1 USD = 4,100 KHR
      </p>
    </div>
  );
}

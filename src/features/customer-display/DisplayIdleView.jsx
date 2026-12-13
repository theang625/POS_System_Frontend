import { Coffee, Sparkles } from 'lucide-react';
import { EXCHANGE_RATE_KHR } from '../../utils/currency';

export function DisplayIdleView() {
  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-stretch">
      {/* Left: Warm Deep Espresso Brand Hero */}
      <section className="rounded-2xl bg-primary text-on-primary p-8 sm:p-12 shadow-[0_12px_32px_-8px_rgba(44,30,24,0.22)] flex flex-col justify-between gap-8 relative overflow-hidden">
        <div className="space-y-5 relative z-10">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-on-primary-container label-md">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Freshly Roasted • Handcrafted to Order
          </span>

          <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            Welcome to
            <br />
            <span className="text-accent">Roast &amp; Till</span>
          </h1>

          <p className="body-md text-on-primary-container/90 max-w-md text-base leading-relaxed">
            Tell our barista your favorite drink, cup size, sugar, and ice
            level. Your live order total and KHQR code will appear right here.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 relative z-10">
          {[
            { label: 'Cup Sizes', value: 'S • M • L' },
            { label: 'Sweetness', value: '0% – 100%' },
            {
              label: 'Exchange Rate',
              value: `$1 = ${EXCHANGE_RATE_KHR.toLocaleString('en-US')} ៛`,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-white/10 border border-white/10 px-4 py-3.5 backdrop-blur-xs"
            >
              <p className="label-sm text-on-primary-container/75">
                {item.label}
              </p>
              <p className="title-sm mono-sm text-on-primary mt-1">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Right: Ready for Next Customer Card */}
      <aside className="saas-card p-8 flex flex-col justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm font-medium">
            <Coffee className="w-3.5 h-3.5" />
            Ready for Order
          </span>
          <h2 className="headline-lg text-on-surface">
            Counter Display Ready
          </h2>
          <p className="body-md text-on-surface-variant">
            Items added by the cashier will mirror automatically in both USD and
            KHR.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              title: '1. Customize Your Drink',
              desc: 'Choose Small, Medium, or Large with your preferred sugar & ice level.',
            },
            {
              title: '2. Review Dual Currency Total',
              desc: 'Clear itemized breakdown in USD ($) and Khmer Riel (៛).',
            },
            {
              title: '3. Pay with Cash or KHQR',
              desc: 'Scan Bakong KHQR right on this screen and receive your queue number.',
            },
          ].map((step) => (
            <div
              key={step.title}
              className="rounded-xl bg-surface-container-low border border-outline-variant/60 p-4 space-y-1"
            >
              <p className="title-sm text-on-surface">{step.title}</p>
              <p className="body-sm text-on-surface-variant">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-dashed border-outline-variant flex items-center justify-between text-on-surface-variant label-sm">
          <span>Cash &amp; Bakong KHQR Accepted</span>
          <span className="mono-sm text-secondary font-semibold">
            1 USD = {EXCHANGE_RATE_KHR.toLocaleString('en-US')} ៛
          </span>
        </div>
      </aside>
    </div>
  );
}

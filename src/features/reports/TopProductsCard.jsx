import { Award } from 'lucide-react';
import { formatKhr, formatUsd, usdToKhr } from '../../utils/currency';

export function TopProductsCard({ topProducts, isLoading, dateLabel }) {
  const maxQty =
    topProducts.length > 0
      ? Math.max(...topProducts.map((item) => item.total_qty || 0), 1)
      : 1;

  return (
    <section className="saas-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
            <Award className="w-3 h-3" />
            Best Sellers
          </span>
          <h2 className="headline-md text-on-surface">Top-Selling Products</h2>
        </div>
        <span className="mono-sm text-[11px] text-on-surface-variant bg-surface-container-low border border-outline-variant/60 px-2.5 py-1 rounded-lg">
          {dateLabel}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-14 rounded-xl bg-surface-container-low animate-pulse"
            />
          ))}
        </div>
      ) : topProducts.length === 0 ? (
        <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 p-6 text-center space-y-1">
          <p className="title-sm text-on-surface">No completed sales yet</p>
          <p className="body-sm text-on-surface-variant">
            Completed orders for this period will rank here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {topProducts.map((item, idx) => {
            const rank = idx + 1;
            const sharePct = Math.max(
              8,
              Math.round(((item.total_qty || 0) / maxQty) * 100)
            );
            const revenueKhr = usdToKhr(item.total_revenue_usd);

            return (
              <div
                key={item.product_id}
                className="rounded-xl bg-surface-container-low/70 border border-outline-variant/50 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg mono-sm flex items-center justify-center shrink-0 font-bold ${
                        rank === 1
                          ? 'bg-accent text-on-primary'
                          : 'bg-surface-container-lowest border border-outline-variant text-on-surface'
                      }`}
                    >
                      {rank}
                    </span>
                    <div className="min-w-0">
                      <p className="title-sm text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="mono-sm text-[11px] text-on-surface-variant">
                        {item.sku} • {item.total_qty} sold
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="mono-sm font-semibold text-on-surface">
                      {formatUsd(item.total_revenue_usd)}
                    </p>
                    <p className="mono-sm text-[11px] text-on-surface-variant">
                      {formatKhr(revenueKhr)}
                    </p>
                  </div>
                </div>

                <div className="h-1.5 rounded-full bg-surface-container-lowest overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      rank === 1 ? 'bg-accent' : 'bg-primary'
                    }`}
                    style={{ width: `${sharePct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

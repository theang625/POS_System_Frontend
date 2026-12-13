import { useEffect, useState } from 'react';
import {
  Banknote,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  FileText,
  QrCode,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StaffShell } from '../../components/ui/StaffShell';
import { useToast } from '../../components/ui/ToastContext';
import { ordersApi, reportsApi } from '../../lib/api';
import { formatKhr, formatUsd } from '../../utils/currency';
import { ReceiptModal } from '../orders/ReceiptModal';
import { TopProductsCard } from './TopProductsCard';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatOrderTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminReportsPage() {
  const { showToast } = useToast();
  const todayStr = getTodayDateString();

  // Period: 'today' | 'all' | 'custom'
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [isAllTime, setIsAllTime] = useState(false);

  // Order filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // '' | 'completed' | 'voided'
  const [paymentFilter, setPaymentFilter] = useState(''); // '' | 'cash' | 'khqr'
  const [page, setPage] = useState(1);

  // Data state
  const [summary, setSummary] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [ordersPage, setOrdersPage] = useState({
    data: [],
    current_page: 1,
    last_page: 1,
    total: 0,
  });
  const [isReportsLoading, setIsReportsLoading] = useState(true);
  const [isOrdersLoading, setIsOrdersLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Modal & void state
  const [activeReceiptOrder, setActiveReceiptOrder] = useState(null);
  const [voidingOrderId, setVoidingOrderId] = useState(null);
  const [confirmVoidOrder, setConfirmVoidOrder] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const reportDateParam = isAllTime ? 'all' : selectedDate;
  const dateLabel = isAllTime
    ? 'All Time'
    : selectedDate === todayStr
      ? 'Today'
      : selectedDate;

  // Fetch Summary & Top 5 Drinks
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      reportsApi.summary(reportDateParam),
      reportsApi.topProducts(reportDateParam),
    ])
      .then(([summaryRes, topRes]) => {
        if (!cancelled) {
          setSummary(summaryRes?.data ?? null);
          setTopProducts(Array.isArray(topRes?.data) ? topRes.data : []);
          setErrorMessage('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err?.message || 'Failed to load daily revenue and top products.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsReportsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reportDateParam, reloadTick]);

  // Fetch Order History
  useEffect(() => {
    let cancelled = false;
    const params = {
      page,
      perPage: 10,
      status: statusFilter || undefined,
      paymentMethod: paymentFilter || undefined,
      search: searchQuery.trim() || undefined,
    };
    if (!isAllTime) {
      params.from = selectedDate;
      params.to = selectedDate;
    }

    ordersApi
      .list(params)
      .then((res) => {
        if (!cancelled) {
          setOrdersPage({
            data: Array.isArray(res?.data) ? res.data : [],
            current_page: res?.current_page ?? 1,
            last_page: res?.last_page ?? 1,
            total: res?.total ?? 0,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(err?.message || 'Failed to load order history.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsOrdersLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    isAllTime,
    selectedDate,
    page,
    statusFilter,
    paymentFilter,
    searchQuery,
    reloadTick,
  ]);

  function handleSelectToday() {
    setIsReportsLoading(true);
    setIsOrdersLoading(true);
    setIsAllTime(false);
    setSelectedDate(todayStr);
    setPage(1);
  }

  function handleSelectAllTime() {
    setIsReportsLoading(true);
    setIsOrdersLoading(true);
    setIsAllTime(true);
    setPage(1);
  }

  function handleDateInputChange(nextDate) {
    if (!nextDate) return;
    setIsReportsLoading(true);
    setIsOrdersLoading(true);
    setIsAllTime(false);
    setSelectedDate(nextDate);
    setPage(1);
  }

  async function handleConfirmVoid() {
    if (!confirmVoidOrder) return;
    setVoidingOrderId(confirmVoidOrder.id);
    setErrorMessage('');
    try {
      await ordersApi.voidOrder(confirmVoidOrder.id);
      showToast({
        title: `Order ${confirmVoidOrder.order_number} voided`,
        description: 'Stock quantities restored and revenue updated.',
        tone: 'info',
      });
      setConfirmVoidOrder(null);
      setIsReportsLoading(true);
      setIsOrdersLoading(true);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setConfirmVoidOrder(null);
      setErrorMessage(err?.message || 'Failed to void order.');
    } finally {
      setVoidingOrderId(null);
    }
  }

  function handleOrderVoidedFromModal() {
    setIsReportsLoading(true);
    setIsOrdersLoading(true);
    setReloadTick((t) => t + 1);
  }

  const orders = ordersPage.data;
  const cashRev = Number(summary?.cash_revenue_usd ?? 0);
  const khqrRev = Number(summary?.khqr_revenue_usd ?? 0);
  const totalMethodRev = cashRev + khqrRev;
  const cashPct =
    totalMethodRev > 0 ? Math.round((cashRev / totalMethodRev) * 100) : 0;
  const khqrPct = totalMethodRev > 0 ? 100 - cashPct : 0;

  return (
    <StaffShell
      title="Reports & Analytics"
      subtitle="Revenue insights, payment breakdown, best-selling products, and order history"
      headerActions={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSelectToday}
            className={`h-8.5 px-3 rounded-lg label-sm font-medium transition-colors cursor-pointer ${
              !isAllTime && selectedDate === todayStr
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={handleSelectAllTime}
            className={`h-8.5 px-3 rounded-lg label-sm font-medium transition-colors cursor-pointer ${
              isAllTime
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Time
          </button>
          <div className="relative hidden sm:block">
            <Calendar className="w-3.5 h-3.5 text-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateInputChange(e.target.value)}
              aria-label="Filter report by date"
              className="h-8.5 pl-8 pr-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface mono-sm focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-error-container border border-error/20 px-4 py-3 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Revenue KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Revenue */}
          <div className="rounded-2xl bg-primary text-on-primary p-5 shadow-[0_8px_24px_-6px_rgba(44,30,24,0.22)] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="label-sm text-on-primary-container/80">
                Total Revenue ({dateLabel})
              </p>
              {isReportsLoading ? (
                <div className="h-7 w-28 rounded-full bg-white/15 animate-pulse" />
              ) : (
                <>
                  <p className="headline-lg mono-sm">
                    {formatUsd(summary?.total_revenue_usd ?? 0)}
                  </p>
                  <p className="mono-sm text-accent">
                    {formatKhr(summary?.total_revenue_khr ?? 0)}
                  </p>
                </>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/10 text-accent flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          {/* Total Orders */}
          <div className="saas-card p-5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="label-sm text-on-surface-variant">Total Orders</p>
              {isReportsLoading ? (
                <div className="h-7 w-20 rounded-full bg-surface-container-high animate-pulse" />
              ) : (
                <>
                  <p className="headline-lg mono-sm text-on-surface">
                    {summary?.order_count ?? 0}
                  </p>
                  <p className="body-sm text-on-surface-variant">
                    Completed transactions
                  </p>
                </>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-success-container text-success flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>

          {/* Average Order Value */}
          <div className="saas-card p-5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="label-sm text-on-surface-variant">
                Average Order Value
              </p>
              {isReportsLoading ? (
                <div className="h-7 w-24 rounded-full bg-surface-container-high animate-pulse" />
              ) : (
                <>
                  <p className="headline-lg mono-sm text-on-surface">
                    {formatUsd(summary?.average_order_usd ?? 0)}
                  </p>
                  <p className="body-sm text-on-surface-variant">
                    Per completed order
                  </p>
                </>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          {/* Voided Orders */}
          <div className="saas-card p-5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="label-sm text-on-surface-variant">Voided Orders</p>
              {isReportsLoading ? (
                <div className="h-7 w-16 rounded-full bg-surface-container-high animate-pulse" />
              ) : (
                <>
                  <p
                    className={`headline-lg mono-sm ${
                      (summary?.voided_count ?? 0) > 0
                        ? 'text-error'
                        : 'text-on-surface'
                    }`}
                  >
                    {summary?.voided_count ?? 0}
                  </p>
                  <p className="body-sm text-on-surface-variant">
                    Excluded from revenue
                  </p>
                </>
              )}
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                (summary?.voided_count ?? 0) > 0
                  ? 'bg-error-container text-error'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              <RotateCcw className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Main Split: Order History + Analytics Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
          {/* Left: Order History */}
          <section className="saas-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="headline-md text-on-surface">Order History</h2>
                <p className="body-sm text-on-surface-variant">
                  {ordersPage.total}{' '}
                  {ordersPage.total === 1 ? 'order' : 'orders'} in {dateLabel}
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setIsOrdersLoading(true);
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Order # or Queue..."
                    className="h-9 w-44 pl-8 pr-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setIsOrdersLoading(true);
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by order status"
                  className="h-9 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
                >
                  <option value="">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="voided">Voided</option>
                </select>

                <select
                  value={paymentFilter}
                  onChange={(e) => {
                    setIsOrdersLoading(true);
                    setPaymentFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by payment method"
                  className="h-9 px-3 rounded-xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
                >
                  <option value="">All Payments</option>
                  <option value="cash">Cash</option>
                  <option value="khqr">KHQR</option>
                </select>
              </div>
            </div>

            {/* Order Table / List */}
            {isOrdersLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-xl bg-surface-container-low animate-pulse"
                  />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-xl bg-surface-container-low border border-outline-variant/60 p-10 text-center space-y-2">
                <p className="title-md text-on-surface">No orders found</p>
                <p className="body-sm text-on-surface-variant">
                  Try adjusting your date, status, or search filter.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-outline-variant/70">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low/70 border-b border-outline-variant">
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                        Order
                      </th>
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                        Time &amp; Staff
                      </th>
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                        Payment
                      </th>
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
                        Status
                      </th>
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold text-right">
                        Total
                      </th>
                      <th className="py-2.5 px-3.5 label-sm uppercase tracking-wider text-on-surface-variant font-semibold text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/60">
                    {orders.map((order) => {
                      const isVoided = order.status === 'voided';
                      const isVoiding = voidingOrderId === order.id;

                      return (
                        <tr
                          key={order.id}
                          className={`transition-colors hover:bg-surface-container-low/40 ${
                            isVoided ? 'bg-error-container/25' : ''
                          }`}
                        >
                          <td className="py-3 px-3.5">
                            <p className="title-sm mono-sm text-on-surface">
                              {order.order_number}
                            </p>
                            <p className="mono-sm text-[11px] text-on-surface-variant">
                              Queue #{String(order.queue_number).padStart(3, '0')}
                            </p>
                          </td>

                          <td className="py-3 px-3.5">
                            <p className="body-sm text-on-surface">
                              {formatOrderTime(order.created_at)}
                            </p>
                            <p className="label-sm text-on-surface-variant">
                              {order.user?.name ?? 'Staff'}
                            </p>
                          </td>

                          <td className="py-3 px-3.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container-low border border-outline-variant/60 label-sm uppercase font-medium text-on-surface">
                              {order.payment_method === 'khqr' ? (
                                <QrCode className="w-3 h-3 text-secondary" />
                              ) : (
                                <Banknote className="w-3 h-3 text-success" />
                              )}
                              {order.payment_method}
                            </span>
                          </td>

                          <td className="py-3 px-3.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md label-sm uppercase font-semibold ${
                                isVoided
                                  ? 'bg-error-container text-error'
                                  : 'bg-success-container text-success'
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>

                          <td className="py-3 px-3.5 text-right">
                            <p
                              className={`mono-sm font-semibold ${
                                isVoided
                                  ? 'line-through text-on-surface-variant'
                                  : 'text-on-surface'
                              }`}
                            >
                              {formatUsd(order.total_amount)}
                            </p>
                            <p className="mono-sm text-[11px] text-on-surface-variant">
                              {formatKhr(order.total_khr)}
                            </p>
                          </td>

                          <td className="py-3 px-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveReceiptOrder(order)}
                                className="h-8 px-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface label-sm font-medium hover:bg-surface-container-low inline-flex items-center gap-1 cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Receipt</span>
                              </button>

                              {!isVoided && (
                                <button
                                  type="button"
                                  disabled={isVoiding}
                                  onClick={() => setConfirmVoidOrder(order)}
                                  className="h-8 px-2.5 rounded-lg bg-error-container/80 text-error label-sm font-medium hover:bg-error-container disabled:opacity-50 cursor-pointer"
                                >
                                  Void
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {ordersPage.last_page > 1 && (
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={ordersPage.current_page <= 1}
                  onClick={() => {
                    setIsOrdersLoading(true);
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  className="h-9 px-3.5 rounded-xl border border-outline-variant text-on-surface label-sm font-medium disabled:opacity-40 inline-flex items-center gap-1 hover:bg-surface-container-low cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <span className="mono-sm text-on-surface-variant">
                  Page {ordersPage.current_page} of {ordersPage.last_page}
                </span>
                <button
                  type="button"
                  disabled={ordersPage.current_page >= ordersPage.last_page}
                  onClick={() => {
                    setIsOrdersLoading(true);
                    setPage((p) => p + 1);
                  }}
                  className="h-9 px-3.5 rounded-xl border border-outline-variant text-on-surface label-sm font-medium disabled:opacity-40 inline-flex items-center gap-1 hover:bg-surface-container-low cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>

          {/* Right: Payment Methods Chart + Top Products */}
          <div className="space-y-5">
            {/* Payment Methods Breakdown */}
            <section className="saas-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent-soft text-secondary label-sm mb-1">
                    <CreditCard className="w-3 h-3" />
                    Tender Mix
                  </span>
                  <h2 className="headline-md text-on-surface">Payment Methods</h2>
                </div>
                <span className="mono-sm text-[11px] text-on-surface-variant bg-surface-container-low border border-outline-variant/60 px-2.5 py-1 rounded-lg">
                  {dateLabel}
                </span>
              </div>

              {isReportsLoading ? (
                <div className="h-24 rounded-xl bg-surface-container-low animate-pulse" />
              ) : (
                <div className="space-y-3.5">
                  {/* Stacked Progress Bar */}
                  <div className="h-3 rounded-full bg-surface-container-low overflow-hidden flex">
                    {totalMethodRev > 0 ? (
                      <>
                        <div
                          className="bg-primary h-full transition-all duration-300"
                          style={{ width: `${cashPct}%` }}
                          title={`Cash: ${cashPct}%`}
                        />
                        <div
                          className="bg-accent h-full transition-all duration-300"
                          style={{ width: `${khqrPct}%` }}
                          title={`KHQR: ${khqrPct}%`}
                        />
                      </>
                    ) : (
                      <div className="w-full h-full bg-surface-container" />
                    )}
                  </div>

                  {/* Breakdown Rows */}
                  <div className="space-y-2">
                    <div className="rounded-xl bg-surface-container-low/70 border border-outline-variant/50 p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
                        <div>
                          <p className="title-sm text-on-surface">Cash</p>
                          <p className="label-sm text-on-surface-variant">
                            {summary?.cash_order_count ?? 0} orders ({cashPct}%)
                          </p>
                        </div>
                      </div>
                      <span className="mono-sm font-semibold text-on-surface">
                        {formatUsd(cashRev)}
                      </span>
                    </div>

                    <div className="rounded-xl bg-surface-container-low/70 border border-outline-variant/50 p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
                        <div>
                          <p className="title-sm text-on-surface">KHQR</p>
                          <p className="label-sm text-on-surface-variant">
                            {summary?.khqr_order_count ?? 0} orders ({khqrPct}%)
                          </p>
                        </div>
                      </div>
                      <span className="mono-sm font-semibold text-secondary">
                        {formatUsd(khqrRev)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Top 5 Drinks */}
            <TopProductsCard
              topProducts={topProducts}
              isLoading={isReportsLoading}
              dateLabel={dateLabel}
            />
          </div>
        </div>
      </div>

      {/* Receipt / Print / Void Modal */}
      {activeReceiptOrder && (
        <ReceiptModal
          orderId={activeReceiptOrder.id}
          initialOrder={activeReceiptOrder}
          onClose={() => setActiveReceiptOrder(null)}
          onOrderVoided={handleOrderVoidedFromModal}
        />
      )}

      {/* Confirm Void Order */}
      <ConfirmDialog
        open={Boolean(confirmVoidOrder)}
        title="Void Order"
        description={`Void ${confirmVoidOrder?.order_number}? This will exclude it from revenue totals and restore item stock quantities.`}
        confirmLabel="Confirm Void"
        isBusy={Boolean(voidingOrderId)}
        onCancel={() => setConfirmVoidOrder(null)}
        onConfirm={handleConfirmVoid}
      />
    </StaffShell>
  );
}

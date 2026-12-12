import { useEffect, useState } from 'react';
import { StaffShell } from '../../components/ui/StaffShell';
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
  const [confirmVoidId, setConfirmVoidId] = useState(null);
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
            err?.message || 'Failed to load daily revenue and top drinks.'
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

  async function handleVoidOrder(orderId) {
    setVoidingOrderId(orderId);
    setErrorMessage('');
    try {
      await ordersApi.voidOrder(orderId);
      setConfirmVoidId(null);
      setIsReportsLoading(true);
      setIsOrdersLoading(true);
      setReloadTick((t) => t + 1);
    } catch (err) {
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

  return (
    <StaffShell
      title="Orders & Daily Reports"
      subtitle="Admin-Only • Daily Revenue (USD/KHR), Receipts, Void Orders & Top 5 Drinks"
    >
      <div className="space-y-5">
        {/* Date Period Header */}
        <div className="rounded-3xl bg-surface-container-lowest p-5 sm:p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-accent-soft text-secondary label-sm mb-1">
              Sales &amp; Audit
            </span>
            <h1 className="headline-md text-on-surface">
              Daily Summary ({dateLabel})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectToday}
              className={`px-4 py-2 rounded-full label-md transition-colors cursor-pointer ${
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
              className={`px-4 py-2 rounded-full label-md transition-colors cursor-pointer ${
                isAllTime
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All Time
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateInputChange(e.target.value)}
              aria-label="Filter report by date"
              className="h-10 px-3.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface mono-sm focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container px-5 py-3.5 text-error body-sm font-medium"
          >
            {errorMessage}
          </div>
        )}

        {/* Revenue KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Revenue */}
          <div className="rounded-3xl bg-primary text-on-primary p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.08)] space-y-1.5">
            <p className="label-sm text-on-primary-container">
              Total Revenue (Completed)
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

          {/* Completed Orders & Avg */}
          <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-1.5">
            <p className="label-sm text-on-surface-variant">Completed Orders</p>
            {isReportsLoading ? (
              <div className="h-7 w-24 rounded-full bg-surface-container-high animate-pulse" />
            ) : (
              <>
                <p className="headline-lg mono-sm text-on-surface">
                  {summary?.order_count ?? 0}
                </p>
                <p className="body-sm text-on-surface-variant">
                  Avg ticket:{' '}
                  <span className="mono-sm text-on-surface">
                    {formatUsd(summary?.average_order_usd ?? 0)}
                  </span>
                </p>
              </>
            )}
          </div>

          {/* Cash vs KHQR */}
          <div className="rounded-3xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-2">
            <p className="label-sm text-on-surface-variant">Payment Breakdown</p>
            {isReportsLoading ? (
              <div className="h-12 rounded-2xl bg-surface-container-low animate-pulse" />
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-between body-sm">
                  <span className="text-on-surface-variant">
                    Cash ({summary?.cash_order_count ?? 0})
                  </span>
                  <span className="mono-sm text-on-surface font-semibold">
                    {formatUsd(summary?.cash_revenue_usd ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between body-sm">
                  <span className="text-on-surface-variant">
                    KHQR ({summary?.khqr_order_count ?? 0})
                  </span>
                  <span className="mono-sm text-secondary font-semibold">
                    {formatUsd(summary?.khqr_revenue_usd ?? 0)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Voided Orders */}
          <div
            className={`rounded-3xl p-5 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-1.5 ${
              (summary?.voided_count ?? 0) > 0
                ? 'bg-error-container text-error'
                : 'bg-surface-container-lowest text-on-surface'
            }`}
          >
            <p className="label-sm opacity-90">Voided Orders</p>
            {isReportsLoading ? (
              <div className="h-7 w-16 rounded-full bg-surface-container-high animate-pulse" />
            ) : (
              <>
                <p className="headline-lg mono-sm">
                  {summary?.voided_count ?? 0}
                </p>
                <p className="body-sm opacity-85">
                  Excluded from revenue totals
                </p>
              </>
            )}
          </div>
        </div>

        {/* Main Split: Order History + Top 5 Drinks */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
          {/* Left: Order History */}
          <section className="rounded-3xl bg-surface-container-lowest p-5 sm:p-6 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="headline-md text-on-surface">Order History</h2>
                <p className="body-sm text-on-surface-variant">
                  {ordersPage.total}{' '}
                  {ordersPage.total === 1 ? 'order' : 'orders'} found
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setIsOrdersLoading(true);
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Order # or Queue..."
                  className="h-10 w-44 px-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setIsOrdersLoading(true);
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by order status"
                  className="h-10 px-3 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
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
                  className="h-10 px-3 rounded-2xl bg-surface-container-lowest border border-outline-variant text-on-surface body-sm focus:outline-none focus:border-accent"
                >
                  <option value="">All Payments</option>
                  <option value="cash">Cash</option>
                  <option value="khqr">KHQR</option>
                </select>
              </div>
            </div>

            {/* Order List */}
            {isOrdersLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-20 rounded-2xl bg-surface-container-low animate-pulse"
                  />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-low p-10 text-center space-y-2">
                <p className="title-md text-on-surface">No orders found</p>
                <p className="body-sm text-on-surface-variant">
                  Try adjusting your date, status, or search filter.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const isVoided = order.status === 'voided';
                  const isVoiding = voidingOrderId === order.id;
                  const isConfirming = confirmVoidId === order.id;

                  return (
                    <div
                      key={order.id}
                      className={`rounded-2xl p-4 space-y-3 transition-colors ${
                        isVoided
                          ? 'bg-error-container/40'
                          : 'bg-surface-container-low'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="title-sm mono-sm text-on-surface">
                              {order.order_number}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-surface-container-lowest mono-sm text-[11px] text-on-surface-variant">
                              Queue #{String(order.queue_number).padStart(3, '0')}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full label-sm uppercase ${
                                isVoided
                                  ? 'bg-error-container text-error'
                                  : 'bg-accent-soft text-secondary'
                              }`}
                            >
                              {order.status}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary label-sm uppercase">
                              {order.payment_method}
                            </span>
                          </div>

                          <p className="body-sm text-on-surface-variant">
                            {formatOrderTime(order.created_at)} • Cashier:{' '}
                            <span className="text-on-surface font-medium">
                              {order.user?.name ?? 'Staff'}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <div className="text-left sm:text-right">
                            <p
                              className={`title-md mono-sm ${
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
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveReceiptOrder(order)}
                              className="px-3.5 py-2 rounded-full bg-primary text-on-primary label-sm hover:bg-primary-container cursor-pointer"
                            >
                              Receipt
                            </button>

                            {!isVoided && (
                              <button
                                type="button"
                                disabled={isVoiding}
                                onClick={() =>
                                  setConfirmVoidId(
                                    isConfirming ? null : order.id
                                  )
                                }
                                className="px-3.5 py-2 rounded-full bg-error-container text-error label-sm hover:opacity-90 disabled:opacity-50 cursor-pointer"
                              >
                                Void
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {isConfirming && !isVoided && (
                        <div className="rounded-xl bg-error-container px-4 py-2.5 text-error flex flex-wrap items-center justify-between gap-2">
                          <span className="body-sm font-medium">
                            Void {order.order_number} and restore stock?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmVoidId(null)}
                              disabled={isVoiding}
                              className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface label-sm cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVoidOrder(order.id)}
                              disabled={isVoiding}
                              className="px-3.5 py-1 rounded-full bg-error text-on-error label-sm cursor-pointer disabled:opacity-60"
                            >
                              {isVoiding ? 'Voiding...' : 'Confirm Void'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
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
                  className="px-4 py-2 rounded-full border border-outline-variant text-on-surface label-sm disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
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
                  className="px-4 py-2 rounded-full border border-outline-variant text-on-surface label-sm disabled:opacity-40 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </section>

          {/* Right: Top 5 Drinks */}
          <TopProductsCard
            topProducts={topProducts}
            isLoading={isReportsLoading}
            dateLabel={dateLabel}
          />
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
    </StaffShell>
  );
}

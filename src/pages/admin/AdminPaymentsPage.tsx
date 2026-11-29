import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PaymentResponse, PaymentStatus } from '@/features/payment/types/paymentTypes';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminDrawerPanel } from '@/features/admin/components/AdminDrawerPanel';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminRefundDialog } from '@/features/admin/components/AdminRefundDialog';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminPaymentMetrics,
  useAdminPaymentsList,
  useAdminPendingRefunds,
} from '@/features/admin/hooks/useAdminPayments';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import {
  formatAdminCount,
  formatAdminMoney,
  formatDateTime,
} from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTE_BUILDERS } from '@/routes';

type PaymentsTab = 'all' | 'refundQueue';

const PAYMENT_STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'CREATED', value: 'CREATED' },
  { label: 'PENDING', value: 'PENDING' },
  { label: 'SUCCESS', value: 'SUCCESS' },
  { label: 'DECLINED', value: 'DECLINED' },
  { label: 'EXPIRED', value: 'EXPIRED' },
  { label: 'UNKNOWN', value: 'UNKNOWN' },
  { label: 'REFUND_PENDING', value: 'REFUND_PENDING' },
  { label: 'REFUNDED', value: 'REFUNDED' },
  { label: 'REFUND_FAILED', value: 'REFUND_FAILED' },
];

const PAYMENT_METHOD_OPTIONS = [
  { label: 'All Methods', value: '' },
  { label: 'MOCK_CARD', value: 'MOCK_CARD' },
  { label: 'RAZORPAY', value: 'RAZORPAY' },
  { label: 'MOCK', value: 'MOCK' },
];

const SORT_OPTIONS = [
  { label: 'Newest First', value: 'createdAt,desc' },
  { label: 'Oldest First', value: 'createdAt,asc' },
  { label: 'Amount (High–Low)', value: 'amount,desc' },
  { label: 'Amount (Low–High)', value: 'amount,asc' },
  { label: 'Status (A–Z)', value: 'status,asc' },
];

export const AdminPaymentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const initialStatus = searchParams.get('status');

  const [activeTab, setActiveTab] = useState<PaymentsTab>(
    initialTab === 'refundQueue' ? 'refundQueue' : 'all'
  );
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState<PaymentStatus | ''>(
    initialStatus &&
      PAYMENT_STATUS_OPTIONS.some((opt) => opt.value !== '' && opt.value === initialStatus)
      ? (initialStatus as PaymentStatus)
      : ''
  );
  const [paymentMethod, setPaymentMethod] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [refundQueuePage, setRefundQueuePage] = useState(0);
  const [inspectPayment, setInspectPayment] = useState<PaymentResponse | null>(null);
  const [refundTarget, setRefundTarget] = useState<PaymentResponse | null>(null);

  const metricsQuery = useAdminPaymentMetrics();
  const paymentsQuery = useAdminPaymentsList({
    q: search,
    status,
    paymentMethod,
    from: fromDate,
    to: toDate,
    sort,
    page,
    size,
  });
  const pendingRefundsQuery = useAdminPendingRefunds(
    refundQueuePage,
    20,
    activeTab === 'refundQueue'
  );

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const m = metricsQuery.data;
    if (!m) return [];
    const refundAttention = m.refundPendingPayments + m.refundFailedPayments;
    return [
      {
        id: 'total-payments',
        label: 'Total Transactions',
        value: formatAdminCount(m.totalPayments),
        helper: `${formatAdminCount(m.pendingPayments)} pending · ${formatAdminCount(m.declinedPayments)} declined`,
        tone: 'indigo',
      },
      {
        id: 'success-payments',
        label: 'Captured Payments',
        value: formatAdminCount(m.successPayments),
        helper: 'Eligible for post-capture refund workflows',
        tone: 'success',
      },
      {
        id: 'refunded-payments',
        label: 'Completed Refunds',
        value: formatAdminCount(m.refundedPayments),
        helper: `${formatAdminCount(m.refundPendingPayments)} currently REFUND_PENDING`,
        tone: 'default',
      },
      {
        id: 'refund-attention',
        label: 'Refund Attention',
        value: formatAdminCount(refundAttention),
        helper: `${formatAdminCount(m.refundFailedPayments)} REFUND_FAILED`,
        tone: refundAttention > 0 ? 'danger' : 'success',
      },
    ];
  }, [metricsQuery.data]);

  const filterFields: AdminFilterField[] = [
    {
      id: 'admin-payments-status-filter',
      label: 'Status',
      type: 'select',
      value: status,
      onChange: (val) => {
        setStatus(val as PaymentStatus | '');
        setPage(0);
      },
      options: PAYMENT_STATUS_OPTIONS,
    },
    {
      id: 'admin-payments-method-filter',
      label: 'Method',
      type: 'select',
      value: paymentMethod,
      onChange: (val) => {
        setPaymentMethod(val);
        setPage(0);
      },
      options: PAYMENT_METHOD_OPTIONS,
    },
    {
      id: 'admin-payments-from-date',
      label: 'From Date',
      type: 'date',
      value: fromDate,
      onChange: (val) => {
        setFromDate(val);
        setPage(0);
      },
    },
    {
      id: 'admin-payments-to-date',
      label: 'To Date',
      type: 'date',
      value: toDate,
      onChange: (val) => {
        setToDate(val);
        setPage(0);
      },
    },
  ];

  const hasActiveFilters =
    search.trim().length > 0 ||
    status !== '' ||
    paymentMethod !== '' ||
    fromDate !== '' ||
    toDate !== '';

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setPaymentMethod('');
    setFromDate('');
    setToDate('');
    setSort('createdAt,desc');
    setPage(0);
  };

  const columns: AdminColumn<PaymentResponse>[] = [
    {
      id: 'paymentId',
      header: 'Payment / Order',
      sortField: 'paymentId',
      renderCell: (row) => (
        <div className="space-y-0.5">
          <p className="font-mono font-semibold text-foreground text-xs">{row.paymentId}</p>
          <Link
            to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
            className="font-mono text-xs text-primary hover:underline"
          >
            {row.orderNumber}
          </Link>
        </div>
      ),
    },
    {
      id: 'method',
      header: 'Method / Customer',
      sortField: 'paymentMethod',
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.paymentMethod}</p>
          <Link
            to={ADMIN_ROUTE_BUILDERS.userDetail(row.userId)}
            className="text-muted-foreground hover:text-primary hover:underline font-mono"
          >
            User #{row.userId}
          </Link>
        </div>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      sortField: 'amount',
      align: 'right',
      renderCell: (row) => (
        <span className="font-semibold text-foreground tabular-nums">
          {formatAdminMoney(row.amount, row.currency)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortField: 'status',
      renderCell: (row) => (
        <div className="space-y-1">
          <AdminStatusBadge domain="paymentStatus" value={row.status} />
          {row.failureReason && (
            <p className="text-[11px] text-rose-800 max-w-[180px] truncate" title={row.failureReason}>
              {row.failureReason}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'createdAt',
      header: 'Timestamp',
      sortField: 'createdAt',
      renderCell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      renderCell: (row) => {
        const canRefund = row.status === 'SUCCESS' || row.status === 'REFUND_FAILED';
        return (
          <div className="inline-flex items-center justify-end gap-2">
            {canRefund && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white text-rose-800 border-rose-300 hover:bg-rose-50"
                onClick={() => setRefundTarget(row)}
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                Refund
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 bg-white"
              onClick={() => setInspectPayment(row)}
            >
              <Eye className="mr-1 h-3.5 w-3.5" />
              Inspect
            </Button>
          </div>
        );
      },
    },
  ];

  const activeData = activeTab === 'all' ? paymentsQuery : pendingRefundsQuery;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payment Ledger & Refunds"
        description="Monitor captured, declined, and pending payments, inspect gateway identifiers, and execute idempotent refunds."
        badgeText="Payment Service"
        badgeVariant="secondary"
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={metricsQuery.isLoading}
        isError={metricsQuery.isError}
        errorLabel="Payment metrics are temporarily unavailable."
        onRetry={() => metricsQuery.refetch()}
      />

      {metricsQuery.data?.totalsByCurrency && metricsQuery.data.totalsByCurrency.length > 0 && (
        <div className="flex flex-wrap gap-3" aria-label="Currency-separated payment totals">
          {metricsQuery.data.totalsByCurrency.map((item) => (
            <div
              key={item.currency}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs shadow-sm flex items-center gap-4"
            >
              <span className="rounded bg-indigo-100 px-2 py-0.5 font-mono font-bold text-indigo-900">
                {item.currency}
              </span>
              <span>
                Captured: <strong>{formatAdminMoney(item.capturedVolume, item.currency)}</strong>
              </span>
              <span className="text-muted-foreground">
                Refunded: <strong>{formatAdminMoney(item.refundedVolume, item.currency)}</strong>
              </span>
              <span className="text-muted-foreground">({item.paymentCount} txns)</span>
            </div>
          ))}
        </div>
      )}

      <div role="tablist" aria-label="Payment operations views" className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          onClick={() => setActiveTab('all')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'all'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-white border border-border text-foreground hover:bg-slate-100'
          }`}
        >
          All Transactions
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'refundQueue'}
          onClick={() => setActiveTab('refundQueue')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            activeTab === 'refundQueue'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-white border border-border text-foreground hover:bg-slate-100'
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Pending / Failed Refunds (
          {(metricsQuery.data?.refundPendingPayments ?? 0) +
            (metricsQuery.data?.refundFailedPayments ?? 0)}
          )
        </button>
      </div>

      {activeTab === 'all' && (
        <AdminFilterBar
          searchLabel="Search Payments"
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          searchPlaceholder="Payment ID, order #, provider txn, or gateway ID..."
          filters={filterFields}
          sortValue={sort}
          onSortChange={(nextSort) => {
            setSort(nextSort);
            setPage(0);
          }}
          sortOptions={SORT_OPTIONS}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
        />
      )}

      <AdminDataTable
        caption="Admin payments ledger"
        columns={columns}
        rows={activeData.data?.content ?? []}
        getRowKey={(row) => row.paymentId}
        isLoading={activeData.isLoading}
        isFetching={activeData.isFetching}
        isError={activeData.isError}
        errorMessage={parseAdminError(activeData.error, 'Failed to load payment records.').message}
        onRetry={() => activeData.refetch()}
        emptyTitle={
          activeTab === 'refundQueue'
            ? 'No pending or failed refunds'
            : 'No payment transactions match your filters'
        }
        emptyDescription={
          activeTab === 'refundQueue'
            ? 'No refunds currently await gateway confirmation or manual retry.'
            : 'Adjust status, method, or date criteria.'
        }
        emptyAction={
          activeTab === 'all' && hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : undefined
        }
        pagination={
          activeData.data
            ? {
                page: activeData.data.page,
                size: activeData.data.size,
                totalElements: activeData.data.totalElements,
                totalPages: activeData.data.totalPages,
                first: activeData.data.first,
                last: activeData.data.last,
              }
            : undefined
        }
        onPageChange={activeTab === 'all' ? setPage : setRefundQueuePage}
        onPageSizeChange={
          activeTab === 'all'
            ? (nextSize) => {
                setSize(nextSize);
                setPage(0);
              }
            : undefined
        }
        sort={activeTab === 'all' ? sort : undefined}
        onSortChange={
          activeTab === 'all'
            ? (nextSort) => {
                setSort(nextSort);
                setPage(0);
              }
            : undefined
        }
      />

      <AdminDrawerPanel
        open={Boolean(inspectPayment)}
        onOpenChange={(open) => {
          if (!open) setInspectPayment(null);
        }}
        title={inspectPayment ? `Payment ${inspectPayment.paymentId}` : 'Payment Detail'}
        subtitle="Sanitized gateway & transaction metadata"
      >
        {inspectPayment && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-border bg-slate-50 p-3.5">
              <div>
                <span className="text-muted-foreground block">Amount</span>
                <span className="text-lg font-bold text-foreground">
                  {formatAdminMoney(inspectPayment.amount, inspectPayment.currency)}
                </span>
              </div>
              <AdminStatusBadge domain="paymentStatus" value={inspectPayment.status} />
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border p-4">
              <div>
                <dt className="text-muted-foreground">Order Number</dt>
                <dd className="mt-0.5 font-mono">
                  <Link
                    to={ADMIN_ROUTE_BUILDERS.orderDetail(inspectPayment.orderNumber)}
                    onClick={() => setInspectPayment(null)}
                    className="text-primary hover:underline font-semibold"
                  >
                    {inspectPayment.orderNumber}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Customer User ID</dt>
                <dd className="mt-0.5 font-mono">
                  <Link
                    to={ADMIN_ROUTE_BUILDERS.userDetail(inspectPayment.userId)}
                    onClick={() => setInspectPayment(null)}
                    className="text-primary hover:underline font-semibold"
                  >
                    User #{inspectPayment.userId}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Payment Method</dt>
                <dd className="mt-0.5 font-semibold text-foreground">
                  {inspectPayment.paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Created At</dt>
                <dd className="mt-0.5 text-foreground">
                  {formatDateTime(inspectPayment.createdAt)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Provider Transaction ID</dt>
                <dd className="mt-0.5 font-mono text-foreground break-all">
                  {inspectPayment.providerTransactionId || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Gateway Order ID</dt>
                <dd className="mt-0.5 font-mono text-foreground break-all">
                  {inspectPayment.gatewayOrderId || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Gateway Payment ID</dt>
                <dd className="mt-0.5 font-mono text-foreground break-all">
                  {inspectPayment.gatewayPaymentId || '—'}
                </dd>
              </div>
              {inspectPayment.paymentDeadline && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Payment Deadline</dt>
                  <dd className="mt-0.5 text-foreground">
                    {formatDateTime(inspectPayment.paymentDeadline)}
                  </dd>
                </div>
              )}
              {inspectPayment.failureReason && (
                <div className="col-span-2 rounded border border-rose-200 bg-rose-50 p-2.5 text-rose-900">
                  <strong>Failure Reason:</strong> {inspectPayment.failureReason}
                </div>
              )}
            </dl>

            {(inspectPayment.status === 'SUCCESS' ||
              inspectPayment.status === 'REFUND_FAILED') && (
              <Button
                type="button"
                variant="destructive"
                className="w-full"
                onClick={() => {
                  const target = inspectPayment;
                  setInspectPayment(null);
                  setRefundTarget(target);
                }}
              >
                <RotateCcw className="mr-1.5 h-4 w-4" />
                Issue Idempotent Refund
              </Button>
            )}
          </div>
        )}
      </AdminDrawerPanel>

      <AdminRefundDialog
        payment={refundTarget}
        open={Boolean(refundTarget)}
        onOpenChange={(open) => {
          if (!open) setRefundTarget(null);
        }}
      />
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { OrderResponse, OrderStatus } from '@/features/orders/types/orderTypes';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminFailedRefunds,
  useAdminOrderMetrics,
  useAdminOrdersList,
  useAdminRetryFailedRefundOutbox,
  useAdminStuckSagas,
} from '@/features/admin/hooks/useAdminOrders';
import type {
  AdminRefundOutboxDto,
  AdminSagaSummaryDto,
} from '@/features/admin/types/adminOrderTypes';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import {
  formatAdminCount,
  formatAdminMoney,
  formatDateTime,
} from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTE_BUILDERS } from '@/routes';

type OrdersTab = 'all' | 'sagas' | 'refunds';

const ORDER_STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'PENDING_PAYMENT', value: 'PENDING_PAYMENT' },
  { label: 'CONFIRMED', value: 'CONFIRMED' },
  { label: 'PROCESSING', value: 'PROCESSING' },
  { label: 'SHIPPED', value: 'SHIPPED' },
  { label: 'DELIVERED', value: 'DELIVERED' },
  { label: 'CANCELLATION_PENDING', value: 'CANCELLATION_PENDING' },
  { label: 'CANCELLED', value: 'CANCELLED' },
];

const SORT_OPTIONS = [
  { label: 'Newest First', value: 'createdAt,desc' },
  { label: 'Oldest First', value: 'createdAt,asc' },
  { label: 'Amount (High–Low)', value: 'totalAmount,desc' },
  { label: 'Amount (Low–High)', value: 'totalAmount,asc' },
  { label: 'Status (A–Z)', value: 'status,asc' },
];

export const AdminOrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const initialStatus = searchParams.get('status');

  const [activeTab, setActiveTab] = useState<OrdersTab>(
    initialTab === 'sagas' || initialTab === 'refunds' ? initialTab : 'all'
  );
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState<OrderStatus | ''>(
    initialStatus &&
      ORDER_STATUS_OPTIONS.some((opt) => opt.value !== '' && opt.value === initialStatus)
      ? (initialStatus as OrderStatus)
      : ''
  );
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [sagaPage, setSagaPage] = useState(0);
  const [refundPage, setRefundPage] = useState(0);
  const [retryOutboxTarget, setRetryOutboxTarget] = useState<AdminRefundOutboxDto | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const metricsQuery = useAdminOrderMetrics();
  const ordersQuery = useAdminOrdersList({
    q: search,
    status,
    from: fromDate,
    to: toDate,
    sort,
    page,
    size,
  });
  const stuckSagasQuery = useAdminStuckSagas(sagaPage, 20, activeTab === 'sagas');
  const failedRefundsQuery = useAdminFailedRefunds(refundPage, 20, activeTab === 'refunds');
  const retryRefundMutation = useAdminRetryFailedRefundOutbox(retryOutboxTarget?.orderNumber);

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const m = metricsQuery.data;
    if (!m) return [];
    const attentionTotal = m.stuckSagaCount + m.failedRefundCount;
    return [
      {
        id: 'total-orders',
        label: 'Total Orders',
        value: formatAdminCount(m.totalOrders),
        helper: `${formatAdminCount(m.pendingPaymentOrders)} awaiting payment`,
        tone: 'indigo',
      },
      {
        id: 'confirmed-shipped',
        label: 'Confirmed / Fulfilled',
        value: formatAdminCount(m.confirmedOrders + m.shippedOrders + m.deliveredOrders),
        helper: `${formatAdminCount(m.shippedOrders)} shipped · ${formatAdminCount(m.deliveredOrders)} delivered`,
        tone: 'success',
      },
      {
        id: 'cancelled-orders',
        label: 'Cancelled Orders',
        value: formatAdminCount(m.cancelledOrders),
        helper: `${formatAdminCount(m.failedOrders)} failed`,
        tone: m.cancelledOrders > 0 ? 'default' : 'default',
      },
      {
        id: 'attention-queue',
        label: 'Operational Attention',
        value: formatAdminCount(attentionTotal),
        helper: `${formatAdminCount(m.stuckSagaCount)} stuck sagas · ${formatAdminCount(m.failedRefundCount)} failed refunds`,
        tone: attentionTotal > 0 ? 'danger' : 'success',
      },
    ];
  }, [metricsQuery.data]);

  const filterFields: AdminFilterField[] = [
    {
      id: 'admin-orders-status-filter',
      label: 'Order Status',
      type: 'select',
      value: status,
      onChange: (val) => {
        setStatus(val as OrderStatus | '');
        setPage(0);
      },
      options: ORDER_STATUS_OPTIONS,
    },
    {
      id: 'admin-orders-from-date',
      label: 'From Date',
      type: 'date',
      value: fromDate,
      onChange: (val) => {
        setFromDate(val);
        setPage(0);
      },
    },
    {
      id: 'admin-orders-to-date',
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
    search.trim().length > 0 || status !== '' || fromDate !== '' || toDate !== '';

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setFromDate('');
    setToDate('');
    setSort('createdAt,desc');
    setPage(0);
  };

  const orderColumns: AdminColumn<OrderResponse>[] = [
    {
      id: 'orderNumber',
      header: 'Order #',
      sortField: 'orderNumber',
      renderCell: (row) => (
        <div className="space-y-0.5">
          <Link
            to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
            className="font-mono font-semibold text-primary hover:underline"
          >
            {row.orderNumber}
          </Link>
          <p className="text-xs text-muted-foreground">ID #{row.id}</p>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      sortField: 'userId',
      renderCell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">{row.customerEmail}</p>
          <Link
            to={ADMIN_ROUTE_BUILDERS.userDetail(row.userId)}
            className="text-xs text-muted-foreground hover:text-primary hover:underline font-mono"
          >
            User #{row.userId}
          </Link>
        </div>
      ),
    },
    {
      id: 'items',
      header: 'Items',
      renderCell: (row) => (
        <span className="text-xs text-foreground">
          {row.items?.length ?? 0} SKU{(row.items?.length ?? 0) === 1 ? '' : 's'}
        </span>
      ),
    },
    {
      id: 'totalAmount',
      header: 'Total',
      sortField: 'totalAmount',
      align: 'right',
      renderCell: (row) => (
        <span className="font-semibold text-foreground tabular-nums">
          {formatAdminMoney(row.totalAmount, row.currency)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Order Status',
      sortField: 'status',
      renderCell: (row) => <AdminStatusBadge domain="orderStatus" value={row.status} />,
    },
    {
      id: 'createdAt',
      header: 'Placed At',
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
      renderCell: (row) => (
        <Link
          to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
          className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-foreground hover:bg-slate-100"
        >
          Inspect Dossier
          <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  const sagaColumns: AdminColumn<AdminSagaSummaryDto>[] = [
    {
      id: 'sagaId',
      header: 'Saga ID',
      renderCell: (row) => <span className="font-mono text-xs">{row.sagaId}</span>,
    },
    {
      id: 'orderNumber',
      header: 'Order',
      renderCell: (row) => (
        <Link
          to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
          className="font-mono font-semibold text-primary hover:underline"
        >
          {row.orderNumber}
        </Link>
      ),
    },
    {
      id: 'state',
      header: 'Saga State',
      renderCell: (row) => <AdminStatusBadge domain="sagaStatus" value={row.state} />,
    },
    {
      id: 'retryCount',
      header: 'Retries',
      renderCell: (row) => <span className="font-mono text-xs">{row.retryCount ?? 0}</span>,
    },
    {
      id: 'lastError',
      header: 'Last Error',
      renderCell: (row) => (
        <span className="text-xs text-rose-800 max-w-xs block truncate" title={row.lastError ?? ''}>
          {row.lastError || '—'}
        </span>
      ),
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      renderCell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.updatedAt)}
        </span>
      ),
    },
  ];

  const failedRefundColumns: AdminColumn<AdminRefundOutboxDto>[] = [
    {
      id: 'id',
      header: 'Outbox #',
      renderCell: (row) => <span className="font-mono text-xs">#{row.id}</span>,
    },
    {
      id: 'orderNumber',
      header: 'Order',
      renderCell: (row) => (
        <Link
          to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
          className="font-mono font-semibold text-primary hover:underline"
        >
          {row.orderNumber}
        </Link>
      ),
    },
    {
      id: 'paymentId',
      header: 'Payment ID',
      renderCell: (row) => <span className="font-mono text-xs">{row.paymentId}</span>,
    },
    {
      id: 'amount',
      header: 'Refund Amount',
      align: 'right',
      renderCell: (row) => (
        <span className="font-semibold tabular-nums">
          {formatAdminMoney(row.amount, row.currency)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      renderCell: (row) => <AdminStatusBadge domain="outboxStatus" value={row.status} />,
    },
    {
      id: 'lastError',
      header: 'Error / Retries',
      renderCell: (row) => (
        <div className="space-y-0.5 max-w-xs">
          <p className="text-xs text-rose-800 truncate" title={row.lastError ?? ''}>
            {row.lastError || '—'}
          </p>
          <p className="text-[11px] text-muted-foreground">Retries: {row.retryCount}</p>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      renderCell: (row) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 bg-white"
          disabled={row.status === 'PROCESSING'}
          onClick={() => {
            setRetryError(null);
            setRetryOutboxTarget(row);
          }}
        >
          <RefreshCw className="mr-1 h-3.5 w-3.5" />
          Retry Refund
        </Button>
      ),
    },
  ];

  const handleConfirmRetryOutbox = async (reason: string) => {
    if (!retryOutboxTarget) return;
    setRetryError(null);
    try {
      await retryRefundMutation.mutateAsync({
        outboxId: retryOutboxTarget.id,
        request: { reason },
      });
      setRetryOutboxTarget(null);
    } catch (err) {
      setRetryError(parseAdminError(err, 'Failed to retry refund outbox task.').message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Order Operations & Saga Recovery"
        description="Search orders across customers, inspect saga & shipment state, cancel pre-dispatch orders, and retry failed refund outbox tasks."
        badgeText="Order Service"
        badgeVariant="secondary"
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={metricsQuery.isLoading}
        isError={metricsQuery.isError}
        errorLabel="Order metrics are temporarily unavailable."
        onRetry={() => metricsQuery.refetch()}
      />

      {metricsQuery.data?.revenueByCurrency && metricsQuery.data.revenueByCurrency.length > 0 && (
        <div className="flex flex-wrap gap-3" aria-label="Currency-separated order revenue">
          {metricsQuery.data.revenueByCurrency.map((rev) => (
            <div
              key={rev.currency}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs shadow-sm flex items-center gap-4"
            >
              <span className="rounded bg-indigo-100 px-2 py-0.5 font-mono font-bold text-indigo-900">
                {rev.currency}
              </span>
              <span>
                Gross: <strong>{formatAdminMoney(rev.grossVolume, rev.currency)}</strong>
              </span>
              <span className="text-muted-foreground">
                Refunded: <strong>{formatAdminMoney(rev.refundedVolume, rev.currency)}</strong>
              </span>
              <span className="text-muted-foreground">({rev.orderCount} orders)</span>
            </div>
          ))}
        </div>
      )}

      <div role="tablist" aria-label="Order operations views" className="flex flex-wrap gap-2 border-b border-border pb-3">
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
          All Orders
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sagas'}
          onClick={() => setActiveTab('sagas')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            activeTab === 'sagas'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-white border border-border text-foreground hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Stuck Sagas ({metricsQuery.data?.stuckSagaCount ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'refunds'}
          onClick={() => setActiveTab('refunds')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            activeTab === 'refunds'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-white border border-border text-foreground hover:bg-slate-100'
          }`}
        >
          Failed Refund Outbox ({metricsQuery.data?.failedRefundCount ?? 0})
        </button>
      </div>

      {activeTab === 'all' && (
        <>
          <AdminFilterBar
            searchLabel="Search Orders"
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            searchPlaceholder="Order #, customer email, or payment ID..."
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

          <AdminDataTable
            caption="Admin orders list"
            columns={orderColumns}
            rows={ordersQuery.data?.content ?? []}
            getRowKey={(row) => row.orderNumber}
            isLoading={ordersQuery.isLoading}
            isFetching={ordersQuery.isFetching}
            isError={ordersQuery.isError}
            errorMessage={parseAdminError(ordersQuery.error, 'Failed to load orders.').message}
            onRetry={() => ordersQuery.refetch()}
            emptyTitle="No matching orders"
            emptyDescription="No orders matched your current search or date range."
            emptyAction={
              hasActiveFilters ? (
                <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
            pagination={
              ordersQuery.data
                ? {
                    page: ordersQuery.data.page,
                    size: ordersQuery.data.size,
                    totalElements: ordersQuery.data.totalElements,
                    totalPages: ordersQuery.data.totalPages,
                    first: ordersQuery.data.first,
                    last: ordersQuery.data.last,
                  }
                : undefined
            }
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setSize(nextSize);
              setPage(0);
            }}
            sort={sort}
            onSortChange={(nextSort) => {
              setSort(nextSort);
              setPage(0);
            }}
          />
        </>
      )}

      {activeTab === 'sagas' && (
        <AdminDataTable
          caption="Stuck order sagas"
          columns={sagaColumns}
          rows={stuckSagasQuery.data?.content ?? []}
          getRowKey={(row) => row.sagaId}
          isLoading={stuckSagasQuery.isLoading}
          isFetching={stuckSagasQuery.isFetching}
          isError={stuckSagasQuery.isError}
          errorMessage={parseAdminError(stuckSagasQuery.error, 'Failed to load stuck sagas.').message}
          onRetry={() => stuckSagasQuery.refetch()}
          emptyTitle="No stuck sagas detected"
          emptyDescription="All order orchestration sagas are progressing normally."
          pagination={
            stuckSagasQuery.data
              ? {
                  page: stuckSagasQuery.data.page,
                  size: stuckSagasQuery.data.size,
                  totalElements: stuckSagasQuery.data.totalElements,
                  totalPages: stuckSagasQuery.data.totalPages,
                  first: stuckSagasQuery.data.first,
                  last: stuckSagasQuery.data.last,
                }
              : undefined
          }
          onPageChange={setSagaPage}
        />
      )}

      {activeTab === 'refunds' && (
        <AdminDataTable
          caption="Failed refund outbox queue"
          columns={failedRefundColumns}
          rows={failedRefundsQuery.data?.content ?? []}
          getRowKey={(row) => row.id}
          isLoading={failedRefundsQuery.isLoading}
          isFetching={failedRefundsQuery.isFetching}
          isError={failedRefundsQuery.isError}
          errorMessage={
            parseAdminError(failedRefundsQuery.error, 'Failed to load refund outbox queue.').message
          }
          onRetry={() => failedRefundsQuery.refetch()}
          emptyTitle="No failed refund outbox entries"
          emptyDescription="All durable refund tasks have completed cleanly."
          pagination={
            failedRefundsQuery.data
              ? {
                  page: failedRefundsQuery.data.page,
                  size: failedRefundsQuery.data.size,
                  totalElements: failedRefundsQuery.data.totalElements,
                  totalPages: failedRefundsQuery.data.totalPages,
                  first: failedRefundsQuery.data.first,
                  last: failedRefundsQuery.data.last,
                }
              : undefined
          }
          onPageChange={setRefundPage}
        />
      )}

      <AdminConfirmDialog
        open={Boolean(retryOutboxTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRetryOutboxTarget(null);
            setRetryError(null);
          }
        }}
        title={`Retry Outbox Refund #${retryOutboxTarget?.id ?? ''}?`}
        description={`Dispatches idempotent manual retry for order ${retryOutboxTarget?.orderNumber ?? ''} (${formatAdminMoney(retryOutboxTarget?.amount ?? 0, retryOutboxTarget?.currency)}) using stored idempotency key ${retryOutboxTarget?.refundIdempotencyKey ?? ''}.`}
        confirmLabel="Execute Manual Retry"
        isPending={retryRefundMutation.isPending}
        errorMessage={retryError}
        reasonConfig={{
          label: 'Operator Reason',
          placeholder: 'Explain why manual refund retry is being triggered...',
          required: true,
          maxLength: 500,
        }}
        onConfirm={handleConfirmRetryOutbox}
      />
    </div>
  );
};

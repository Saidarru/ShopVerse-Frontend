import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CreditCard,
  Package,
  RefreshCw,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { canCustomerCancelOrder } from '@/features/orders/utils/orderStatusUtils';
import { AdminAuditEventList } from '@/features/admin/components/AdminAuditEventList';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminCreateShipmentDialog } from '@/features/admin/components/AdminCreateShipmentDialog';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminRefundDialog } from '@/features/admin/components/AdminRefundDialog';
import { AdminShipmentTrackingDrawer } from '@/features/admin/components/AdminShipmentTrackingDrawer';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminCancelOrder,
  useAdminOrderAuditLogs,
  useAdminOrderDetail,
  useAdminRetryFailedRefundOutbox,
} from '@/features/admin/hooks/useAdminOrders';
import { useAdminPaymentByOrder } from '@/features/admin/hooks/useAdminPayments';
import type { AdminRefundOutboxDto } from '@/features/admin/types/adminOrderTypes';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatAdminMoney, formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTE_BUILDERS, ADMIN_ROUTES } from '@/routes';

export const AdminOrderDetailPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const detailQuery = useAdminOrderDetail(orderNumber);
  const paymentQuery = useAdminPaymentByOrder(orderNumber);
  const auditLogsQuery = useAdminOrderAuditLogs(
    { q: orderNumber, size: 10 },
    Boolean(orderNumber)
  );

  const cancelMutation = useAdminCancelOrder(orderNumber);
  const retryOutboxMutation = useAdminRetryFailedRefundOutbox(orderNumber);

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [isCreateShipmentOpen, setIsCreateShipmentOpen] = useState(false);
  const [trackingDrawerNumber, setTrackingDrawerNumber] = useState<string | null>(null);
  const [isRefundOpen, setIsRefundOpen] = useState(false);

  const [retryOutboxItem, setRetryOutboxItem] = useState<AdminRefundOutboxDto | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-80" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    const parsed = parseAdminError(detailQuery.error, 'Could not load order dossier.');
    return (
      <div className="space-y-4">
        <Link
          to={ADMIN_ROUTES.ORDERS}
          className="inline-flex items-center text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Orders
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-900 space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5" />
            <span>
              {parsed.isNotFound
                ? `Order ${orderNumber ?? ''} not found`
                : 'Unable to load order dossier'}
            </span>
          </div>
          <p className="text-sm">{parsed.message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => detailQuery.refetch()}
            className="bg-white"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const { order, saga, shipment, refundOutbox } = detailQuery.data;
  const payment = paymentQuery.data ?? null;

  const isCancelAllowed = canCustomerCancelOrder(order.status, shipment?.status);
  const isShipmentCreationAllowed =
    !shipment && (order.status === 'CONFIRMED' || order.status === 'PROCESSING');
  const isRefundAllowed =
    Boolean(payment) && (payment?.status === 'SUCCESS' || payment?.status === 'REFUND_FAILED');

  const handleConfirmCancel = async (reason: string) => {
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync({
        orderId: order.id,
        reason: reason || undefined,
      });
      setIsCancelDialogOpen(false);
    } catch (err) {
      setCancelError(parseAdminError(err, 'Could not cancel order.').message);
    }
  };

  const handleConfirmRetryOutbox = async (reason: string) => {
    if (!retryOutboxItem) return;
    setRetryError(null);
    try {
      await retryOutboxMutation.mutateAsync({
        outboxId: retryOutboxItem.id,
        request: { reason },
      });
      setRetryOutboxItem(null);
    } catch (err) {
      setRetryError(parseAdminError(err, 'Failed to retry refund outbox task.').message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={ADMIN_ROUTES.ORDERS}
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Orders
        </Link>
      </div>

      <AdminPageHeader
        title={`Order, Saga & Fulfillment Dossier: ${order.orderNumber}`}
        description={`Customer ${order.customerEmail} (User #${order.userId}) · Placed ${formatDateTime(order.createdAt)}`}
        badgeText={order.status}
        badgeVariant={order.status === 'CANCELLED' ? 'warning' : 'secondary'}
        actions={
          <>
            {isShipmentCreationAllowed && (
              <Button type="button" variant="outline" className="bg-white" onClick={() => setIsCreateShipmentOpen(true)}>
                <Truck className="mr-1.5 h-4 w-4 text-primary" />
                Create Shipment
              </Button>
            )}
            {isRefundAllowed && payment && (
              <Button type="button" variant="outline" className="bg-white" onClick={() => setIsRefundOpen(true)}>
                <RotateCcw className="mr-1.5 h-4 w-4 text-rose-700" />
                Issue Refund
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              disabled={!isCancelAllowed}
              title={
                isCancelAllowed
                  ? 'Cancel order pre-dispatch'
                  : 'Only PENDING_PAYMENT or pre-dispatch CONFIRMED orders can be cancelled.'
              }
              onClick={() => {
                setCancelError(null);
                setIsCancelDialogOpen(true);
              }}
            >
              <Ban className="mr-1.5 h-4 w-4" />
              {order.status === 'CANCELLED' ? 'Already Cancelled' : 'Cancel Order'}
            </Button>
          </>
        }
      />

      {!isCancelAllowed && order.status !== 'CANCELLED' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
          Cancellation blocked by fulfillment guard: order is in <strong>{order.status}</strong>
          {shipment ? ` (shipment status: ${shipment.status})` : ''}.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Order Items & Financial Snapshot */}
        <Card className="lg:col-span-7 border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4 text-primary" />
              Order Line Items ({order.items?.length ?? 0})
            </CardTitle>
            <CardDescription>
              Authoritative order total:{' '}
              <strong className="text-foreground">
                {formatAdminMoney(order.totalAmount, order.currency)}
              </strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-muted-foreground uppercase border-b border-border">
                  <tr>
                    <th scope="col" className="px-3 py-2.5">Product</th>
                    <th scope="col" className="px-3 py-2.5">SKU</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Qty</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Unit</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(order.items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5">
                        <Link
                          to={ADMIN_ROUTE_BUILDERS.productDetail(item.productId)}
                          className="font-medium text-primary hover:underline"
                        >
                          {item.productName}
                        </Link>
                        {item.reservationId && (
                          <span className="block font-mono text-[10px] text-muted-foreground">
                            res={item.reservationId}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{item.sku}</td>
                      <td className="px-3 py-2.5 text-right">{item.quantity}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatAdminMoney(item.unitPrice, order.currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {formatAdminMoney(item.lineTotal, order.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-slate-50/70 p-3.5 text-xs space-y-1">
                <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Immutable Shipping Snapshot
                </p>
                {order.shippingAddressSnapshot ? (
                  <>
                    <p className="font-semibold text-foreground">
                      {order.shippingAddressSnapshot.recipientName}{' '}
                      {order.shippingAddressSnapshot.label
                        ? `(${order.shippingAddressSnapshot.label})`
                        : ''}
                    </p>
                    <p className="text-foreground">
                      {order.shippingAddressSnapshot.formattedAddress}
                    </p>
                    <p className="text-muted-foreground">{order.shippingAddressSnapshot.phone}</p>
                  </>
                ) : (
                  <p className="text-foreground">{order.shippingAddress}</p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-slate-50/70 p-3.5 text-xs space-y-1">
                <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Immutable Billing Snapshot
                </p>
                {order.billingAddressSnapshot ? (
                  <>
                    <p className="font-semibold text-foreground">
                      {order.billingAddressSnapshot.recipientName}
                    </p>
                    <p className="text-foreground">
                      {order.billingAddressSnapshot.formattedAddress}
                    </p>
                    <p className="text-muted-foreground">{order.billingAddressSnapshot.phone}</p>
                  </>
                ) : (
                  <p className="text-foreground">{order.billingAddress}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cross-Service Dossier: Saga, Payment, Shipment, Refund Outbox */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Saga Coordination State</CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              {saga ? (
                <dl className="grid grid-cols-2 gap-2.5">
                  <div>
                    <dt className="text-muted-foreground">Saga State</dt>
                    <dd className="mt-1">
                      <AdminStatusBadge domain="sagaStatus" value={saga.state} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Retry Count</dt>
                    <dd className="mt-1 font-mono font-semibold">{saga.retryCount ?? 0}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Saga ID</dt>
                    <dd className="font-mono text-foreground">{saga.sagaId}</dd>
                  </div>
                  {saga.lastError && (
                    <div className="col-span-2 rounded border border-rose-200 bg-rose-50 p-2 text-rose-900">
                      <strong>Last Error:</strong> {saga.lastError}
                    </div>
                  )}
                </dl>
              ) : (
                <p className="text-muted-foreground">No saga state recorded for this order.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4 text-primary" />
                Payment Record
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3">
              {paymentQuery.isLoading ? (
                <Skeleton className="h-16 w-full" />
              ) : paymentQuery.isError ? (
                <p className="text-amber-800">
                  Unable to query Payment Service ({parseAdminError(paymentQuery.error).message}).
                </p>
              ) : !payment ? (
                <p className="text-muted-foreground">
                  No payment transaction recorded for this order yet.
                </p>
              ) : (
                <dl className="grid grid-cols-2 gap-2.5">
                  <div>
                    <dt className="text-muted-foreground">Payment Status</dt>
                    <dd className="mt-1">
                      <AdminStatusBadge domain="paymentStatus" value={payment.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Amount</dt>
                    <dd className="mt-1 font-semibold">
                      {formatAdminMoney(payment.amount, payment.currency)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Payment ID</dt>
                    <dd className="font-mono text-foreground">{payment.paymentId}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Method</dt>
                    <dd className="text-foreground">{payment.paymentMethod}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Provider Txn</dt>
                    <dd className="font-mono text-foreground truncate">
                      {payment.providerTransactionId || '—'}
                    </dd>
                  </div>
                  {payment.failureReason && (
                    <div className="col-span-2 rounded border border-rose-200 bg-rose-50 p-2 text-rose-900">
                      <strong>Failure Reason:</strong> {payment.failureReason}
                    </div>
                  )}
                </dl>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="h-4 w-4 text-primary" />
                Fulfillment Shipment
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3">
              {shipment ? (
                <>
                  <dl className="grid grid-cols-2 gap-2.5">
                    <div>
                      <dt className="text-muted-foreground">Status</dt>
                      <dd className="mt-1">
                        <AdminStatusBadge domain="shipmentStatus" value={shipment.status} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Carrier</dt>
                      <dd className="mt-1 font-semibold text-foreground">{shipment.carrier}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Tracking #</dt>
                      <dd className="font-mono text-foreground">{shipment.trackingNumber}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Shipment #</dt>
                      <dd className="font-mono text-foreground">{shipment.shipmentNumber}</dd>
                    </div>
                  </dl>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="bg-white"
                    onClick={() => setTrackingDrawerNumber(shipment.trackingNumber)}
                  >
                    Inspect Tracking Timeline
                  </Button>
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-muted-foreground">
                    No shipment record exists for this order yet.
                  </p>
                  {isShipmentCreationAllowed && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white"
                      onClick={() => setIsCreateShipmentOpen(true)}
                    >
                      Create Shipment Now
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Durable Refund Outbox Entries + Order Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Refund Outbox Entries ({refundOutbox.length})</CardTitle>
            <CardDescription>
              Durable compensation refunds queued upon confirmed order cancellation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {refundOutbox.length === 0 ? (
              <p className="text-muted-foreground">No refund outbox records for this order.</p>
            ) : (
              refundOutbox.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-lg border border-border bg-slate-50/70 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold">
                      Outbox #{entry.id} · {formatAdminMoney(entry.amount, entry.currency)}
                    </span>
                    <AdminStatusBadge domain="outboxStatus" value={entry.status} />
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground break-all">
                    key={entry.refundIdempotencyKey}
                  </p>
                  {entry.lastError && <p className="text-rose-800">{entry.lastError}</p>}
                  {(entry.status === 'FAILED' || entry.status === 'EXHAUSTED') && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="bg-white h-7"
                      onClick={() => {
                        setRetryError(null);
                        setRetryOutboxItem(entry);
                      }}
                    >
                      <RefreshCw className="mr-1 h-3 w-3" />
                      Manual Retry Outbox Refund
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">Order & Fulfillment Audit Trail</CardTitle>
              <CardDescription>Recorded operator and saga actions for {order.orderNumber}.</CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => auditLogsQuery.refetch()}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            <AdminAuditEventList
              events={auditLogsQuery.data?.content ?? []}
              isLoading={auditLogsQuery.isLoading}
              isError={auditLogsQuery.isError}
              errorMessage={parseAdminError(auditLogsQuery.error).message}
              onRetry={() => auditLogsQuery.refetch()}
            />
          </CardContent>
        </Card>
      </div>

      <AdminConfirmDialog
        open={isCancelDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsCancelDialogOpen(false);
            setCancelError(null);
          }
        }}
        title={`Cancel Order ${order.orderNumber}?`}
        description="Cancels this order and releases reserved catalog inventory."
        impactWarning={
          order.status === 'CONFIRMED'
            ? 'Because this order is CONFIRMED, a durable refund outbox entry will be queued atomically along with inventory release and pre-dispatch shipment cancellation.'
            : 'Reserved inventory will be released back to the catalog.'
        }
        confirmLabel="Confirm Order Cancellation"
        confirmVariant="destructive"
        isPending={cancelMutation.isPending}
        errorMessage={cancelError}
        reasonConfig={{
          label: 'Cancellation Reason',
          placeholder: 'Customer request, verification failure, or fulfillment issue...',
          required: false,
          maxLength: 500,
        }}
        onConfirm={handleConfirmCancel}
      />

      <AdminConfirmDialog
        open={Boolean(retryOutboxItem)}
        onOpenChange={(open) => {
          if (!open) {
            setRetryOutboxItem(null);
            setRetryError(null);
          }
        }}
        title={`Retry Outbox Refund #${retryOutboxItem?.id ?? ''}?`}
        description={`Dispatches idempotent refund retry using stored key ${retryOutboxItem?.refundIdempotencyKey ?? ''}.`}
        confirmLabel="Retry Outbox Refund"
        isPending={retryOutboxMutation.isPending}
        errorMessage={retryError}
        reasonConfig={{
          label: 'Operator Reason',
          placeholder: 'Confirm gateway recovery and manual retry approval...',
          required: true,
          maxLength: 500,
        }}
        onConfirm={handleConfirmRetryOutbox}
      />

      <AdminCreateShipmentDialog
        open={isCreateShipmentOpen}
        onOpenChange={setIsCreateShipmentOpen}
        initialOrderNumber={order.orderNumber}
        initialRecipientName={order.shippingAddressSnapshot?.recipientName ?? ''}
        initialShippingAddress={
          order.shippingAddressSnapshot?.formattedAddress ?? order.shippingAddress
        }
      />

      <AdminRefundDialog
        payment={payment}
        open={isRefundOpen}
        onOpenChange={setIsRefundOpen}
        onRefundResult={() => paymentQuery.refetch()}
      />

      <AdminShipmentTrackingDrawer
        trackingNumber={trackingDrawerNumber}
        open={Boolean(trackingDrawerNumber)}
        onOpenChange={(open) => {
          if (!open) setTrackingDrawerNumber(null);
        }}
      />
    </div>
  );
};

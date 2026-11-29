import React, { useContext, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AuthContext } from '@/context/AuthContext';
import {
  CancelOrderDialog,
  OrderAddressSnapshotDisplay,
  canCustomerCancelOrder,
  formatOrderMoney,
  getOrderStatusMeta,
  parseOrderError,
  useCancelOrder,
  useOrderDetails,
} from '@/features/orders';
import {
  PaymentSection,
  getPaymentStatusMeta,
  usePayment,
} from '@/features/payment';
import {
  ShipmentTrackingCard,
  getShipmentStatusMeta,
  useOrderShipment,
} from '@/features/shipments';
import { getCategorySvgPlaceholder } from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';
import { formatDateTime } from '@/utils/formatDateTime';

export const OrderDetailsPage: React.FC = () => {
  const { orderId: rawOrderId } = useParams<{ orderId: string }>();
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const parsedOrderId =
    rawOrderId && /^\d+$/.test(rawOrderId) ? Number(rawOrderId) : null;

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch: refetchOrder,
  } = useOrderDetails(parsedOrderId);

  const paymentQuery = usePayment({
    orderNumber: order?.orderNumber,
    enabled: Boolean(order?.orderNumber),
  });

  const shipmentQuery = useOrderShipment({
    orderNumber: order?.orderNumber,
    enabled: Boolean(order?.orderNumber),
  });

  const cancelMutation = useCancelOrder();

  if (!parsedOrderId || parsedOrderId <= 0) {
    return (
      <div
        className="container mx-auto max-w-md px-4 py-16 text-center space-y-4"
        data-testid="order-invalid-id"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Invalid Order ID</h1>
        <p className="text-xs text-muted-foreground">
          The requested order URL does not specify a valid numeric order identifier.
        </p>
        <Link to={ROUTES.ORDERS.LIST} className="inline-block">
          <Button variant="outline">Back to Order History</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className="container mx-auto max-w-5xl px-4 py-8 space-y-6"
        data-testid="order-details-loading"
      >
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !order) {
    const parsedError = parseOrderError(error);
    return (
      <div
        role="alert"
        className="container mx-auto max-w-lg px-4 py-16 text-center space-y-4"
        data-testid="order-details-error"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">
          {parsedError.isNotFound
            ? 'Order Not Found'
            : parsedError.isForbidden
            ? 'Access Denied'
            : 'Unable to Load Order Details'}
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {parsedError.message}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to={ROUTES.ORDERS.LIST}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back to Orders
            </Button>
          </Link>
          {!parsedError.isNotFound && !parsedError.isForbidden && (
            <Button onClick={() => refetchOrder()} data-testid="retry-order-details">
              <RefreshCw className="h-4 w-4 mr-1.5" />
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  const orderStatusMeta = getOrderStatusMeta(order.status);
  const payment = paymentQuery.data;
  const isPaymentNotFound =
    paymentQuery.isError &&
    isAxiosError(paymentQuery.error) &&
    paymentQuery.error.response?.status === 404;

  const isDeadlineExpired = Boolean(
    order.paymentDeadline &&
      new Date(order.paymentDeadline).getTime() <= Date.now()
  );

  // Only allow launching PaymentSection inline when backend does NOT yet have a Payment record
  // for this PENDING_PAYMENT order (backend enforces 1 payment record / key per orderNumber).
  const canInitiatePaymentHere =
    order.status === 'PENDING_PAYMENT' && isPaymentNotFound && !isDeadlineExpired;

  const canCancel = canCustomerCancelOrder(
    order.status,
    shipmentQuery.shipment?.status
  );

  const paymentBadgeMeta = payment
    ? getPaymentStatusMeta(payment.status)
    : null;
  const shipmentBadgeMeta = shipmentQuery.shipment
    ? getShipmentStatusMeta(shipmentQuery.shipment.status)
    : null;

  const handleConfirmCancel = async (reason?: string) => {
    try {
      await cancelMutation.mutateAsync({
        orderId: order.id,
        request: reason ? { reason } : undefined,
      });
      toast.success(`Order ${order.orderNumber} cancelled`);
      setCancelDialogOpen(false);
    } catch (err) {
      toast.error(parseOrderError(err).message);
    }
  };

  return (
    <div
      className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8"
      data-testid="order-details-page"
    >
      {/* Top Breadcrumb + Header Actions */}
      <div className="space-y-4">
        <Link
          to={ROUTES.ORDERS.LIST}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand-indigo transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Order History</span>
        </Link>

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="text-xl sm:text-2xl font-extrabold font-mono text-foreground"
                data-testid="detail-order-number"
              >
                {order.orderNumber}
              </h1>
              <Badge
                variant="outline"
                className={orderStatusMeta.badgeClassName}
                data-testid="detail-order-status"
              >
                Order: {orderStatusMeta.label}
              </Badge>
              {paymentBadgeMeta && (
                <Badge
                  variant="outline"
                  className={paymentBadgeMeta.className}
                  data-testid="detail-payment-status"
                >
                  Payment: {paymentBadgeMeta.label}
                </Badge>
              )}
              {shipmentBadgeMeta && (
                <Badge
                  variant="outline"
                  className={shipmentBadgeMeta.badgeClassName}
                  data-testid="detail-shipment-status"
                >
                  Shipment: {shipmentBadgeMeta.label}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>Placed: {formatDateTime(order.createdAt)}</span>
              <span>Updated: {formatDateTime(order.updatedAt)}</span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {order.customerEmail}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                refetchOrder();
                paymentQuery.refetch();
                shipmentQuery.refetch();
              }}
              data-testid="refresh-order-details-button"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Refresh
            </Button>

            {canCancel && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  cancelMutation.reset();
                  setCancelDialogOpen(true);
                }}
                data-testid="cancel-order-button"
              >
                <XCircle className="h-3.5 w-3.5 mr-1.5" />
                Cancel Order
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Inline Payment Continuation (ONLY when backend permits & no prior payment exists) */}
      {canInitiatePaymentHere && (
        <div className="space-y-3" data-testid="order-retry-payment-panel">
          {order.paymentDeadline && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Payment window closes at{' '}
                <strong>{formatDateTime(order.paymentDeadline)}</strong>. Complete payment below to confirm fulfillment.
              </span>
            </div>
          )}
          <PaymentSection
            order={order}
            user={
              user
                ? {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                  }
                : undefined
            }
            isExpired={isDeadlineExpired}
            onPaymentSuccess={() => {
              refetchOrder();
              paymentQuery.refetch();
              shipmentQuery.refetch();
            }}
            onPaymentDeclined={() => {
              refetchOrder();
              paymentQuery.refetch();
            }}
          />
        </div>
      )}

      {/* Main Summary & Immutable Address Snapshots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment & Totals Card */}
        <section
          className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4"
          aria-label="Order Payment and Totals"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <CreditCard className="h-4 w-4 text-brand-indigo" />
            <h2 className="text-sm font-bold text-foreground">
              Payment & Authoritative Totals
            </h2>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-muted-foreground">Authoritative Total</dt>
              <dd
                className="font-bold text-base text-foreground mt-0.5"
                data-testid="detail-order-total"
              >
                {formatOrderMoney(order.totalAmount, order.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Currency</dt>
              <dd className="font-mono font-semibold text-foreground mt-0.5">
                {order.currency}
              </dd>
            </div>

            {payment ? (
              <>
                <div>
                  <dt className="text-muted-foreground">Payment Status</dt>
                  <dd className="font-semibold text-foreground mt-0.5">
                    {paymentBadgeMeta?.label ?? payment.status}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Method</dt>
                  <dd className="font-medium text-foreground mt-0.5">
                    {payment.paymentMethod}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Transaction / Payment Reference</dt>
                  <dd
                    className="font-mono font-medium text-foreground mt-0.5 break-all"
                    data-testid="detail-payment-id"
                  >
                    {payment.gatewayPaymentId ||
                      payment.providerTransactionId ||
                      payment.paymentId}
                  </dd>
                </div>
                {payment.failureReason && (
                  <div className="col-span-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-destructive">
                    Reason: {payment.failureReason}
                  </div>
                )}
              </>
            ) : (
              <div className="col-span-2 text-muted-foreground pt-1">
                {paymentQuery.isLoading
                  ? 'Checking payment record...'
                  : order.status === 'PENDING_PAYMENT'
                  ? isDeadlineExpired
                    ? 'Payment window expired before settlement.'
                    : 'No completed payment recorded yet.'
                  : 'Payment record unavailable.'}
              </div>
            )}
          </dl>

          {order.status === 'PENDING_PAYMENT' &&
            payment &&
            !isPaymentNotFound && (
              <div className="pt-2 border-t border-border/60 text-xs text-muted-foreground">
                A payment session already exists for this order ({payment.status}).{' '}
                <Link
                  to={`${ROUTES.CHECKOUT.CONFIRMATION}?orderId=${order.id}`}
                  className="text-brand-indigo dark:text-brand-cyan underline font-medium"
                >
                  Open payment confirmation view
                </Link>
              </div>
            )}
        </section>

        {/* Immutable Order Address Snapshots */}
        <section
          className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4"
          aria-label="Order Address Snapshots"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <MapPin className="h-4 w-4 text-brand-cyan" />
            <h2 className="text-sm font-bold text-foreground">
              Delivery & Billing Address Snapshots
            </h2>
          </div>

          <div className="space-y-4">
            <OrderAddressSnapshotDisplay
              title="Shipping Address"
              snapshot={order.shippingAddressSnapshot}
              fallbackText={order.shippingAddress}
              testId="detail-shipping-address"
            />
            <div className="pt-3 border-t border-border/60">
              <OrderAddressSnapshotDisplay
                title="Billing Address"
                snapshot={order.billingAddressSnapshot}
                fallbackText={order.billingAddress || order.shippingAddress}
                testId="detail-billing-address"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Shipment & Tracking Section (Part C) */}
      <ShipmentTrackingCard
        shipment={shipmentQuery.shipment}
        events={shipmentQuery.events}
        orderStatus={order.status}
        isLoading={shipmentQuery.isLoading}
        isFetching={shipmentQuery.isFetching}
        isNotCreatedYet={shipmentQuery.isNotCreatedYet}
        isError={shipmentQuery.isError}
        errorMessage={
          shipmentQuery.error
            ? parseOrderError(shipmentQuery.error).message
            : undefined
        }
        isPolling={shipmentQuery.isPolling}
        onRefresh={() => {
          shipmentQuery.refetch();
        }}
      />

      {/* Order Line Items */}
      <section
        className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm"
        aria-label="Ordered Items"
      >
        <div className="p-5 border-b border-border/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-brand-indigo" />
            <h2 className="text-sm font-bold text-foreground">
              Order Items ({order.items.length})
            </h2>
          </div>
          <span className="text-xs font-semibold text-foreground">
            Total: {formatOrderMoney(order.totalAmount, order.currency)}
          </span>
        </div>

        <div className="divide-y divide-border/60" data-testid="detail-items-list">
          {order.items.map((item) => (
            <div
              key={item.id || item.productId}
              className="p-4 sm:p-5 flex items-center gap-4"
              data-testid={`detail-item-${item.productId}`}
            >
              <div className="h-14 w-14 shrink-0 rounded-xl bg-muted/60 flex items-center justify-center p-2 border border-border/40 overflow-hidden">
                <img
                  src={getCategorySvgPlaceholder('General', item.productName)}
                  alt={item.productName}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <Link
                  to={`/products/${item.productId}`}
                  className="text-sm font-semibold text-foreground hover:text-brand-indigo transition-colors truncate block"
                >
                  {item.productName}
                </Link>
                <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span>SKU: {item.sku}</span>
                  <span>Qty: {item.quantity}</span>
                  <span>
                    Unit: {formatOrderMoney(item.unitPrice, order.currency)}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-sm font-bold text-foreground">
                  {formatOrderMoney(item.lineTotal, order.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cancel Order Confirmation Modal */}
      <CancelOrderDialog
        order={order}
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        onConfirm={handleConfirmCancel}
        isSubmitting={cancelMutation.isPending}
        error={cancelMutation.error}
      />
    </div>
  );
};

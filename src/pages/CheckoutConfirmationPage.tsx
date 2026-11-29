import React, { useState, useEffect, useContext } from 'react';
import { useLocation, useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
  ShoppingBag,
  AlertCircle,
  FileText,
  Mail,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useOrder } from '@/features/checkout/hooks/useOrder';
import { AuthContext } from '@/context/AuthContext';
import { PaymentSection, usePayment } from '@/features/payment';
import { OrderAddressSnapshotDisplay } from '@/features/orders';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';

export const CheckoutConfirmationPage: React.FC = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const stateOrder = location.state?.order as OrderResponse | undefined;
  const orderIdParam = searchParams.get('orderId');
  const parsedOrderId = orderIdParam ? parseInt(orderIdParam, 10) : undefined;
  const orderId = stateOrder?.id || (parsedOrderId && !isNaN(parsedOrderId) ? parsedOrderId : undefined);

  // Track if payment was submitted to accelerate polling for Order Service transition
  const [isPaymentSubmitted, setIsPaymentSubmitted] = useState<boolean>(false);
  const [completedPayment, setCompletedPayment] = useState<PaymentResponse | null>(null);

  // Poll or fetch order from backend API:
  // - If stateOrder is absent (page refresh or direct URL), fetch order by ID
  // - If payment was recently submitted, poll until order transitions to CONFIRMED
  const shouldFetchOrder = !stateOrder || isPaymentSubmitted;
  const { data: fetchedOrder, isLoading, refetch: refetchOrder } = useOrder(
    shouldFetchOrder ? orderId : undefined,
    {
      refetchInterval: isPaymentSubmitted ? 2000 : false,
      enabled: shouldFetchOrder && Boolean(orderId),
    }
  );

  const order = fetchedOrder || stateOrder;

  // Query payment transaction details if order exists
  const { data: paymentData, refetch: refetchPayment } = usePayment({
    orderNumber: order?.orderNumber,
    enabled: Boolean(order?.orderNumber),
  });

  const activePayment = completedPayment || paymentData;

  // Countdown timer driven strictly by backend paymentDeadline
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (!order || order.status !== 'PENDING_PAYMENT' || !order.paymentDeadline) {
      setTimeLeftSeconds(null);
      return;
    }

    const deadlineMs = new Date(order.paymentDeadline).getTime();
    if (Number.isNaN(deadlineMs)) {
      setTimeLeftSeconds(null);
      return;
    }

    const calculateRemaining = () => Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));

    setTimeLeftSeconds(calculateRemaining());

    const interval = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [order]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handlePaymentSuccess = (payment: PaymentResponse) => {
    setCompletedPayment(payment);
    setIsPaymentSubmitted(true);
    refetchOrder();
    refetchPayment();
    // Stop polling after 8 seconds
    setTimeout(() => {
      setIsPaymentSubmitted(false);
      refetchOrder();
    }, 8000);
  };

  const handlePaymentDeclined = (payment: PaymentResponse) => {
    setCompletedPayment(payment);
    setIsPaymentSubmitted(true);
    refetchOrder();
    refetchPayment();
    setTimeout(() => {
      setIsPaymentSubmitted(false);
      refetchOrder();
    }, 5000);
  };

  // 1. Loading State
  if (isLoading && !order) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-3xl space-y-6" data-testid="confirmation-loading">
        <Skeleton className="h-12 w-48 mx-auto" />
        <Skeleton className="h-6 w-96 mx-auto" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  // 2. Order Not Found or Direct Access Without Order
  if (!order) {
    return (
      <div className="container mx-auto px-4 py-16 text-center max-w-md space-y-4" data-testid="confirmation-not-found">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Order Not Found</h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          We could not locate this order. If you recently placed an order, please review your active session or visit the catalog.
        </p>
        <div className="pt-2">
          <Link to={ROUTES.CATALOG.ROOT}>
            <Button className="bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isTimerExpired =
    timeLeftSeconds === 0 &&
    order.status === 'PENDING_PAYMENT' &&
    Boolean(order.paymentDeadline);
  const isOrderConfirmed = order.status === 'CONFIRMED';
  const isOrderCancelled = order.status === 'CANCELLED';
  const isPaymentConfirming = order.status === 'PENDING_PAYMENT' && activePayment?.status === 'SUCCESS';

  return (
    <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8 max-w-4xl space-y-8" data-testid="checkout-confirmation-page">
      {/* 1. Header & Confirmation Banner */}
      <div className="text-center space-y-3">
        <div
          className={`inline-flex h-16 w-16 items-center justify-center rounded-3xl mb-1 ring-8 ${
            isOrderConfirmed
              ? 'bg-emerald-500/10 text-emerald-500 ring-emerald-500/5'
              : isOrderCancelled
              ? 'bg-rose-500/10 text-rose-500 ring-rose-500/5'
              : isPaymentConfirming
              ? 'bg-amber-500/10 text-amber-500 ring-amber-500/5'
              : 'bg-indigo-500/10 text-brand-indigo ring-indigo-500/5'
          }`}
        >
          {isOrderConfirmed ? (
            <CheckCircle2 className="h-9 w-9" />
          ) : isOrderCancelled ? (
            <XCircle className="h-9 w-9" />
          ) : isPaymentConfirming ? (
            <Clock className="h-9 w-9 animate-spin" />
          ) : (
            <CheckCircle2 className="h-9 w-9" />
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Badge
              variant={isOrderConfirmed ? 'cyan' : isOrderCancelled ? 'outline' : 'cyan'}
              className={`text-xs font-semibold px-3 py-1 ${
                isOrderCancelled ? 'border-destructive text-destructive bg-destructive/10' : ''
              }`}
              data-testid="order-status-badge"
            >
              Order Status: {order.status}
            </Badge>

            {activePayment && (
              <Badge
                variant="outline"
                className={`text-xs font-semibold px-3 py-1 ${
                  activePayment.status === 'SUCCESS'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                    : activePayment.status === 'DECLINED'
                    ? 'border-destructive text-destructive bg-destructive/10'
                    : 'border-amber-500 text-amber-600 bg-amber-500/10'
                }`}
                data-testid="payment-status-badge"
              >
                Payment: {activePayment.status}
              </Badge>
            )}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {isOrderConfirmed
              ? 'Payment Confirmed & Order Placed!'
              : isOrderCancelled
              ? 'Order Cancelled / Payment Declined'
              : isPaymentConfirming
              ? 'Payment Received — Finalizing Order...'
              : 'Order Successfully Placed!'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isOrderConfirmed
              ? 'Your payment was successfully settled and your order is confirmed for fulfillment.'
              : isOrderCancelled
              ? 'Payment could not be completed. Any inventory hold has been released back to stock.'
              : isPaymentConfirming
              ? 'Your payment was authorized and Order Service is finalizing stock confirmation.'
              : 'Thank you for shopping with ShopVerse. Complete your payment below to confirm your order.'}
          </p>
        </div>
      </div>

      {/* 2. Success Banner (when confirmed) */}
      {isOrderConfirmed && (
        <div
          className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-950 dark:text-emerald-100 flex items-start gap-3 shadow-sm"
          data-testid="payment-success-banner"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h2 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              Payment Confirmed
            </h2>
              {activePayment?.gatewayPaymentId || activePayment?.providerTransactionId || activePayment?.paymentId ? (
                <>
                  Transaction ID:{' '}
                  <span className="font-mono font-semibold" data-testid="payment-transaction-id">
                    {activePayment.gatewayPaymentId ||
                      activePayment.providerTransactionId ||
                      activePayment.paymentId}
                  </span>
                </>
              ) : (
                <span data-testid="payment-transaction-id">Payment recorded</span>
              )}
              {activePayment?.paymentMethod ? ` via ${activePayment.paymentMethod}` : ''}.
            <p className="text-muted-foreground opacity-90">
              Your order is queued in logistics. Shipment tracking information will be updated once dispatched.
            </p>
          </div>
        </div>
      )}

      {/* 2b. Cancelled Banner with Place New Order action */}
      {isOrderCancelled && (
        <div
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-destructive flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
          data-testid="order-cancelled-banner"
        >
          <div className="flex items-start gap-3">
            <XCircle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
            <div className="space-y-1 text-xs">
              <h2 className="text-sm font-bold">Order Cancelled</h2>
              <p className="leading-relaxed opacity-90">
                This order was cancelled due to payment failure or expiry. Inventory holds were safely restored to stock.
              </p>
            </div>
          </div>
          <Link to={ROUTES.CATALOG.ROOT} className="shrink-0 w-full sm:w-auto">
            <Button size="sm" className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Place New Order
            </Button>
          </Link>
        </div>
      )}

      {/* 3. Payment Deadline Countdown Banner (when pending) */}
      {!isOrderConfirmed && !isOrderCancelled && (
        <div
          className={`rounded-2xl border p-5 transition-colors ${
            isTimerExpired
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
          }`}
          data-testid="payment-deadline-banner"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  isTimerExpired ? 'text-destructive' : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold">
                  {isTimerExpired
                    ? 'Payment Reservation Expired'
                    : 'Complete Payment Within Window'}
                </h2>
                <p className="text-xs leading-relaxed opacity-90">
                  {isTimerExpired
                    ? 'The 5-minute inventory hold has elapsed. Unpaid items may be returned to general stock.'
                    : 'Your items are reserved for 5 minutes. Settle payment below using the Mock Simulator or Razorpay Test Checkout.'}
                </p>
              </div>
            </div>

            <div className="shrink-0 self-end sm:self-auto">
              <span
                className={`inline-block font-mono text-xl sm:text-2xl font-extrabold px-3 py-1.5 rounded-xl border ${
                  isTimerExpired
                    ? 'border-destructive/40 bg-destructive/20 text-destructive'
                    : 'border-amber-500/40 bg-amber-500/20 text-amber-950 dark:text-amber-100'
                }`}
                data-testid="countdown-timer"
              >
                {timeLeftSeconds !== null ? formatTimer(timeLeftSeconds) : 'Pending'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 4. Payment Interactive Section (F6 Core Integration) */}
      {!isOrderConfirmed && !isOrderCancelled && (
        <PaymentSection
          order={order}
          user={user ? { id: user.id, name: user.name, email: user.email, phone: user.phone } : undefined}
          isExpired={isTimerExpired}
          onPaymentSuccess={handlePaymentSuccess}
          onPaymentDeclined={handlePaymentDeclined}
        />
      )}

      {/* 5. Order Information Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Order Details Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <FileText className="h-4 w-4 text-brand-indigo" />
            <h2 className="text-sm font-semibold text-foreground">Order Reference</h2>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-muted-foreground">Order Number</dt>
              <dd className="font-mono font-semibold text-foreground mt-0.5" data-testid="order-number-display">
                <span data-testid="confirmed-order-number">{order.orderNumber}</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Order Date</dt>
              <dd className="font-medium text-foreground mt-0.5">
                {new Date(order.createdAt).toLocaleDateString()}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Customer Email</dt>
              <dd className="font-medium text-foreground mt-0.5 truncate flex items-center gap-1">
                <Mail className="h-3 w-3 shrink-0 text-muted-foreground" />
                <span title={order.customerEmail}>{order.customerEmail}</span>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Total Amount</dt>
              <dd className="font-bold text-foreground mt-0.5 text-sm" data-testid="confirmed-order-total">
                {formatProductPrice(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Delivery & Billing Address Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <MapPin className="h-4 w-4 text-brand-cyan" />
            <h2 className="text-sm font-semibold text-foreground">Delivery & Billing</h2>
          </div>
          <div className="space-y-3 text-xs">
            <OrderAddressSnapshotDisplay
              title="Shipping Address"
              snapshot={order.shippingAddressSnapshot}
              fallbackText={order.shippingAddress}
              testId="confirmed-shipping-address"
            />
            <div className="pt-2 border-t border-border/60">
              <OrderAddressSnapshotDisplay
                title="Billing Address"
                snapshot={order.billingAddressSnapshot}
                fallbackText={order.billingAddress || order.shippingAddress}
                testId="confirmed-billing-address"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 6. Order Line Items Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="p-5 border-b border-border/60">
          <h2 className="text-sm font-semibold text-foreground">Reserved Items</h2>
          <p className="text-xs text-muted-foreground">
            {order.items.length} item{order.items.length !== 1 ? 's' : ''} confirmed in saga reservation
          </p>
        </div>

        <div className="divide-y divide-border/60" data-testid="confirmed-items-list">
          {order.items.map((item) => (
            <div
              key={item.id || item.productId}
              className="p-4 sm:p-5 flex items-center gap-4 transition-colors hover:bg-muted/30"
              data-testid={`confirmed-item-${item.productId}`}
            >
              <div className="h-14 w-14 shrink-0 rounded-xl bg-muted/60 flex items-center justify-center p-2 border border-border/40 overflow-hidden">
                <img
                  src={getCategorySvgPlaceholder('General', item.productName)}
                  alt={item.productName}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="text-sm font-medium text-foreground truncate">
                  {item.productName}
                </h3>
                <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span>SKU: {item.sku}</span>
                  <span>Qty: {item.quantity}</span>
                  <span>Unit: {formatProductPrice(item.unitPrice)}</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-sm font-bold text-foreground">
                  {formatProductPrice(item.lineTotal)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. Navigation Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
        <Link to={ROUTES.CATALOG.ROOT} className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            <ShoppingBag className="mr-2 h-4 w-4" />
            Continue Shopping
          </Button>
        </Link>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <Link to={`/orders/${order.id}`} className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto" data-testid="view-order-details-link">
              View Order & Track Shipment
            </Button>
          </Link>

          <Link to="/" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90">
              Return to Home
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

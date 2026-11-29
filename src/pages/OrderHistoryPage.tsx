import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  formatOrderMoney,
  getOrderStatusMeta,
  parseOrderError,
  useOrdersList,
} from '@/features/orders';
import { ROUTES } from '@/routes';
import { formatDateTime } from '@/utils/formatDateTime';

const DEFAULT_PAGE_SIZE = 10;

export const OrderHistoryPage: React.FC = () => {
  const [page, setPage] = useState(0);
  const { data, isLoading, isFetching, isError, error, refetch } =
    useOrdersList({
      page,
      size: DEFAULT_PAGE_SIZE,
    });

  const orders = data?.content ?? [];
  const totalPages = data?.totalPages ?? 0;
  const totalElements = data?.totalElements ?? 0;
  const parsedError = isError ? parseOrderError(error) : null;

  return (
    <div
      className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6"
      data-testid="order-history-page"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl flex items-center gap-2.5">
            <Package className="h-6 w-6 text-brand-indigo" />
            <span>Order History</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Track shipments, inspect locked order snapshots, or manage active orders (newest first).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to={ROUTES.ACCOUNT.ADDRESSES}>
            <Button variant="outline" size="sm">
              <MapPin className="h-3.5 w-3.5 mr-1.5" />
              Address Book
            </Button>
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            data-testid="refresh-orders-button"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-4" data-testid="orders-loading-skeleton">
          {[1, 2, 3].map((idx) => (
            <Skeleton key={idx} className="h-36 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {/* Error State (including session expiration or transient failure) */}
      {!isLoading && isError && parsedError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-destructive space-y-3"
          data-testid="orders-error-state"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">
                {parsedError.isUnauthorized
                  ? 'Session Expired'
                  : 'Unable to Load Your Orders'}
              </h2>
              <p className="text-xs leading-relaxed opacity-90">
                {parsedError.message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {parsedError.isUnauthorized ? (
              <Link to={ROUTES.AUTH.LOGIN}>
                <Button size="sm" variant="destructive">
                  Sign In Again
                </Button>
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="border-destructive/40 text-destructive hover:bg-destructive/10"
                data-testid="retry-orders-button"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Retry
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && orders.length === 0 && (
        <div
          className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-4"
          data-testid="orders-empty-state"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-indigo/10 text-brand-indigo">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-foreground">No Orders Found</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You haven&apos;t placed any orders yet. Explore our catalog and add items to your cart to get started.
            </p>
          </div>
          <Link to={ROUTES.CATALOG.ROOT} className="inline-block">
            <Button variant="gradient">
              Browse Catalog
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}

      {/* Orders List */}
      {!isLoading && !isError && orders.length > 0 && (
        <div className="space-y-4" data-testid="orders-list">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const itemCount = order.items.reduce(
              (acc, item) => acc + item.quantity,
              0
            );
            const firstItemName = order.items[0]?.productName;
            const additionalItemsCount = order.items.length - 1;
            const shippingPreview =
              order.shippingAddressSnapshot?.formattedAddress ||
              order.shippingAddress;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all hover:border-brand-indigo/40"
                data-testid={`order-card-${order.id}`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className="font-mono text-sm font-bold text-foreground"
                        data-testid={`order-number-${order.id}`}
                      >
                        {order.orderNumber}
                      </span>
                      <Badge
                        variant="outline"
                        className={statusMeta.badgeClassName}
                        data-testid={`order-status-badge-${order.id}`}
                      >
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Placed on {formatDateTime(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-4">
                    <div className="text-left md:text-right">
                      <span className="text-[11px] uppercase tracking-wide text-muted-foreground block">
                        Authoritative Total
                      </span>
                      <span
                        className="text-base font-extrabold text-foreground"
                        data-testid={`order-total-${order.id}`}
                      >
                        {formatOrderMoney(order.totalAmount, order.currency)}
                      </span>
                    </div>

                    <Link to={`/orders/${order.id}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        data-testid={`view-order-details-${order.id}`}
                      >
                        View Details
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="pt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-0.5">
                    <span className="text-muted-foreground font-medium">
                      Items ({itemCount})
                    </span>
                    <p className="text-foreground font-medium truncate">
                      {firstItemName
                        ? additionalItemsCount > 0
                          ? `${firstItemName} + ${additionalItemsCount} more product${
                              additionalItemsCount > 1 ? 's' : ''
                            }`
                          : firstItemName
                        : `${order.items.length} item(s)`}
                    </p>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-muted-foreground font-medium">
                      Delivery Snapshot
                    </span>
                    <p
                      className="text-foreground/90 truncate"
                      title={shippingPreview}
                    >
                      {shippingPreview}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Backend Pagination Controls */}
      {!isLoading && !isError && totalPages > 1 && (
        <nav
          aria-label="Order history pagination"
          className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-border/60 text-xs text-muted-foreground"
          data-testid="orders-pagination"
        >
          <span>
            Showing page <strong className="text-foreground">{(data?.page ?? 0) + 1}</strong> of{' '}
            <strong className="text-foreground">{totalPages}</strong> ({totalElements} total orders)
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(data?.first) || page === 0 || isFetching}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              data-testid="orders-prev-page"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(data?.last) || page + 1 >= totalPages || isFetching}
              onClick={() => setPage((p) => p + 1)}
              data-testid="orders-next-page"
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
};

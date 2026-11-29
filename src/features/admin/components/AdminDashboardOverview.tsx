import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  Users,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/formatDateTime';
import { ADMIN_ROUTES } from '@/routes';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminOverview } from '../hooks/useAdminOverview';
import type { ServiceHealthState } from '../types/adminTypes';
import { AdminDashboardDrilldowns } from './AdminDashboardDrilldowns';

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function healthBadgeVariant(status: ServiceHealthState) {
  if (status === 'UP') return 'success' as const;
  if (status === 'DEGRADED') return 'warning' as const;
  if (status === 'UNKNOWN') return 'secondary' as const;
  return 'destructive' as const;
}

export const AdminDashboardOverview: React.FC = () => {
  const {
    userMetrics,
    productMetrics,
    orderMetrics,
    shipmentMetrics,
    paymentMetrics,
    platformHealth,
    isRefreshing,
    refreshAll,
  } = useAdminOverview();

  return (
    <div className="space-y-6" data-testid="admin-dashboard-overview">
      {/* Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">
          Live operational metrics queried from `/api/v1/admin/*` through API Gateway.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void refreshAll()}
          disabled={isRefreshing}
          className="gap-2 rounded-xl"
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh Telemetry'}</span>
        </Button>
      </div>

      {/* Platform Health Strip */}
      <Card className="admin-kpi-card" data-testid="admin-health-strip">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle className="text-base font-bold">Platform Service Health</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {platformHealth.data && (
                <Badge variant={healthBadgeVariant(platformHealth.data.overallStatus)}>
                  {platformHealth.data.overallStatus} ({platformHealth.data.upCount}/
                  {platformHealth.data.totalServices} UP)
                </Badge>
              )}
              <Button asChild variant="ghost" size="sm" className="text-xs">
                <Link to={ADMIN_ROUTES.HEALTH} className="inline-flex items-center gap-1">
                  <span>Health Matrix</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {platformHealth.isLoading ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : platformHealth.isError || !platformHealth.data ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Service health telemetry is currently unavailable.</span>
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => void platformHealth.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {platformHealth.data.services.map((svc) => (
                  <div
                    key={svc.service}
                    className="rounded-xl border border-border bg-secondary/40 px-3 py-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground truncate">
                        {svc.service}
                      </span>
                      <Badge variant={healthBadgeVariant(svc.status)} className="text-[10px] py-0 px-1.5">
                        {svc.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="truncate">{svc.detail}</span>
                      <span className="font-mono shrink-0">{svc.latencyMs}ms</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Last checked: {formatDateTime(platformHealth.data.checkedAt)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Domain KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Users */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Users
              </span>
              <Users className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {userMetrics.isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : userMetrics.isError || !userMetrics.data ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">User metrics unavailable</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => void userMetrics.refetch()} className="h-6 px-2 text-[11px]">
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-foreground">
                  {userMetrics.data.totalUsers}
                </div>
                <p className="text-xs text-muted-foreground">
                  {userMetrics.data.activeUsers} active • {userMetrics.data.suspendedUsers} suspended
                </p>
                {userMetrics.data.suspendedUsers > 0 && (
                  <Link
                    to={`${ADMIN_ROUTES.USERS}?status=SUSPENDED`}
                    className="block text-[11px] font-medium text-amber-700 hover:underline"
                  >
                    Review {userMetrics.data.suspendedUsers} suspended accounts
                  </Link>
                )}
              </>
            )}
            <Link
              to={ADMIN_ROUTES.USERS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Manage users</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Products & Stock */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Catalog
              </span>
              <Package className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {productMetrics.isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : productMetrics.isError || !productMetrics.data ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Catalog metrics unavailable</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => void productMetrics.refetch()} className="h-6 px-2 text-[11px]">
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-foreground">
                  {productMetrics.data.totalProducts}
                </div>
                <p className="text-xs text-muted-foreground">
                  {productMetrics.data.lowStockProducts} low stock • {productMetrics.data.outOfStockProducts} out
                </p>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <Link
                    to={`${ADMIN_ROUTES.PRODUCTS}?stockState=LOW_STOCK`}
                    className="font-medium text-amber-700 hover:underline"
                  >
                    Low stock ({productMetrics.data.lowStockProducts})
                  </Link>
                  <Link
                    to={`${ADMIN_ROUTES.PRODUCTS}?stockState=OUT_OF_STOCK`}
                    className="font-medium text-rose-700 hover:underline"
                  >
                    Out ({productMetrics.data.outOfStockProducts})
                  </Link>
                  <Link
                    to={`${ADMIN_ROUTES.PRODUCTS}?status=INACTIVE`}
                    className="font-medium text-muted-foreground hover:underline"
                  >
                    Inactive ({productMetrics.data.inactiveProducts})
                  </Link>
                </div>
              </>
            )}
            <Link
              to={ADMIN_ROUTES.PRODUCTS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Manage catalog</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Orders & Sagas */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Orders
              </span>
              <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {orderMetrics.isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : orderMetrics.isError || !orderMetrics.data ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Order metrics unavailable</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => void orderMetrics.refetch()} className="h-6 px-2 text-[11px]">
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-foreground">
                  {orderMetrics.data.totalOrders}
                </div>
                <p className="text-xs text-muted-foreground">
                  {orderMetrics.data.stuckSagaCount} stuck sagas • {orderMetrics.data.failedRefundCount} failed refunds
                </p>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <Link
                    to={`${ADMIN_ROUTES.ORDERS}?tab=sagas`}
                    className="font-medium text-amber-700 hover:underline"
                  >
                    Sagas ({orderMetrics.data.stuckSagaCount})
                  </Link>
                  <Link
                    to={`${ADMIN_ROUTES.ORDERS}?tab=refunds`}
                    className="font-medium text-rose-700 hover:underline"
                  >
                    Outbox ({orderMetrics.data.failedRefundCount})
                  </Link>
                </div>
              </>
            )}
            <Link
              to={ADMIN_ROUTES.ORDERS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Inspect orders</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Shipments */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Shipments
              </span>
              <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {shipmentMetrics.isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : shipmentMetrics.isError || !shipmentMetrics.data ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Shipment metrics unavailable</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => void shipmentMetrics.refetch()} className="h-6 px-2 text-[11px]">
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-foreground">
                  {shipmentMetrics.data.totalShipments}
                </div>
                <p className="text-xs text-muted-foreground">
                  {shipmentMetrics.data.inTransitShipments} in transit • {shipmentMetrics.data.failedDeliveryShipments} failed
                </p>
                {shipmentMetrics.data.failedDeliveryShipments > 0 && (
                  <Link
                    to={`${ADMIN_ROUTES.SHIPMENTS}?status=DELIVERY_FAILED`}
                    className="block text-[11px] font-medium text-rose-700 hover:underline"
                  >
                    Failed deliveries ({shipmentMetrics.data.failedDeliveryShipments})
                  </Link>
                )}
              </>
            )}
            <Link
              to={ADMIN_ROUTES.SHIPMENTS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Manage shipments</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        {/* Payments */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Payments
              </span>
              <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {paymentMetrics.isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : paymentMetrics.isError || !paymentMetrics.data ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Payment metrics unavailable</p>
                <Button type="button" size="sm" variant="ghost" onClick={() => void paymentMetrics.refetch()} className="h-6 px-2 text-[11px]">
                  Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-foreground">
                  {paymentMetrics.data.totalPayments}
                </div>
                <p className="text-xs text-muted-foreground">
                  {paymentMetrics.data.refundPendingPayments} pending • {paymentMetrics.data.refundFailedPayments} failed refunds
                </p>
                {(paymentMetrics.data.refundPendingPayments > 0 ||
                  paymentMetrics.data.refundFailedPayments > 0) && (
                  <Link
                    to={`${ADMIN_ROUTES.PAYMENTS}?tab=refundQueue`}
                    className="block text-[11px] font-medium text-amber-700 hover:underline"
                  >
                    Open refund attention queue
                  </Link>
                )}
              </>
            )}
            <Link
              to={ADMIN_ROUTES.PAYMENTS}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Payment ledger</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Currency-Separated Volume Telemetry */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="admin-kpi-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Order Revenue by Currency</CardTitle>
          </CardHeader>
          <CardContent>
            {orderMetrics.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : orderMetrics.isError || !orderMetrics.data ? (
              <p className="text-sm text-muted-foreground">Order financial breakdown unavailable.</p>
            ) : orderMetrics.data.revenueByCurrency.length === 0 ? (
              <p className="text-sm text-muted-foreground">No order transactions recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {orderMetrics.data.revenueByCurrency.map((row) => (
                  <div
                    key={row.currency}
                    className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-foreground">{row.currency}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({row.orderCount} orders)
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-foreground">
                        {formatCurrency(row.grossVolume, row.currency)} gross
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatCurrency(row.refundedVolume, row.currency)} refunded
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="admin-kpi-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Payment Volumes by Currency</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentMetrics.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : paymentMetrics.isError || !paymentMetrics.data ? (
              <p className="text-sm text-muted-foreground">Payment financial breakdown unavailable.</p>
            ) : paymentMetrics.data.totalsByCurrency.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payment transactions recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {paymentMetrics.data.totalsByCurrency.map((row) => (
                  <div
                    key={row.currency}
                    className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-foreground">{row.currency}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({row.paymentCount} payments)
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-foreground">
                        {formatCurrency(row.capturedVolume, row.currency)} captured
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatCurrency(row.refundedVolume, row.currency)} refunded
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Actionable Queues & Recent Persisted Audit Activity */}
      <AdminDashboardDrilldowns />
    </div>
  );
};

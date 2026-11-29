import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, History, RefreshCw, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ADMIN_ROUTES, ADMIN_ROUTE_BUILDERS } from '@/routes';
import { useAdminOverviewDrilldowns } from '../hooks/useAdminOverview';
import { formatAdminCount, formatAdminMoney, formatDateTime } from '../utils/adminFormatters';

function domainVariant(domain: string) {
  switch (domain.toUpperCase()) {
    case 'USER':
      return 'cyan' as const;
    case 'PRODUCT':
      return 'success' as const;
    case 'ORDER':
      return 'warning' as const;
    case 'PAYMENT':
      return 'destructive' as const;
    default:
      return 'secondary' as const;
  }
}

export const AdminDashboardDrilldowns: React.FC = () => {
  const { stuckSagas, failedRefunds, pendingPaymentRefunds, recentAuditLogs } =
    useAdminOverviewDrilldowns();

  return (
    <div className="space-y-6" data-testid="admin-dashboard-drilldowns">
      {/* Actionable Operational Recovery Queues */}
      <div className="grid gap-4 lg:grid-cols-3" data-testid="admin-dashboard-queues">
        {/* Stuck Sagas Queue */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>Stuck Order Sagas</span>
              </CardTitle>
              <Link
                to={`${ADMIN_ROUTES.ORDERS}?tab=sagas`}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Open Queue</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {stuckSagas.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : stuckSagas.isError || !stuckSagas.data ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <span>Stuck saga queue unavailable.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void stuckSagas.refetch()}
                  className="h-7 bg-white px-2"
                >
                  Retry
                </Button>
              </div>
            ) : stuckSagas.data.content.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No orders require manual saga compensation.
              </p>
            ) : (
              <ul className="space-y-2">
                {stuckSagas.data.content.map((saga) => (
                  <li key={saga.sagaId}>
                    <Link
                      to={ADMIN_ROUTE_BUILDERS.orderDetail(saga.orderNumber)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/35 px-3 py-2 text-xs hover:bg-secondary/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground truncate">
                          {saga.orderNumber}
                        </div>
                        <div className="text-muted-foreground truncate">
                          {saga.state ?? 'UNKNOWN'} • retries={saga.retryCount ?? 0}
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Failed Order Refund Outbox */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                <span>Failed Refund Outbox</span>
              </CardTitle>
              <Link
                to={`${ADMIN_ROUTES.ORDERS}?tab=refunds`}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Inspect Outbox</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {failedRefunds.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : failedRefunds.isError || !failedRefunds.data ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <span>Failed refund outbox unavailable.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void failedRefunds.refetch()}
                  className="h-7 bg-white px-2"
                >
                  Retry
                </Button>
              </div>
            ) : failedRefunds.data.content.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No failed order refund outbox tasks pending retry.
              </p>
            ) : (
              <ul className="space-y-2">
                {failedRefunds.data.content.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={ADMIN_ROUTE_BUILDERS.orderDetail(item.orderNumber)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/35 px-3 py-2 text-xs hover:bg-secondary/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground truncate">
                          {item.orderNumber}
                        </div>
                        <div className="text-muted-foreground truncate">
                          {formatAdminMoney(item.amount, item.currency)} • retries={item.retryCount}
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Pending / Failed Payment Refunds */}
        <Card className="admin-kpi-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                <span>Payment Refund Attention</span>
              </CardTitle>
              <Link
                to={`${ADMIN_ROUTES.PAYMENTS}?tab=refundQueue`}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Open Triage</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {pendingPaymentRefunds.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : pendingPaymentRefunds.isError || !pendingPaymentRefunds.data ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                <span>Payment refund queue unavailable.</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void pendingPaymentRefunds.refetch()}
                  className="h-7 bg-white px-2"
                >
                  Retry
                </Button>
              </div>
            ) : pendingPaymentRefunds.data.content.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No payment refunds are pending reconciliation.
              </p>
            ) : (
              <ul className="space-y-2">
                {pendingPaymentRefunds.data.content.map((payment) => (
                  <li key={payment.paymentId}>
                    <Link
                      to={`${ADMIN_ROUTES.PAYMENTS}?tab=refundQueue`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary/35 px-3 py-2 text-xs hover:bg-secondary/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-foreground truncate">
                          {payment.paymentId}
                        </div>
                        <div className="text-muted-foreground truncate">
                          {payment.orderNumber} • {formatAdminMoney(payment.amount, payment.currency)} (
                          {payment.status})
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Persisted Audit Activity */}
      <Card className="admin-kpi-card" data-testid="admin-dashboard-audit">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle className="text-base font-bold">Recent Administrative Audit Activity</CardTitle>
            </div>
            <Link
              to={ADMIN_ROUTES.AUDIT}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Explore Full Audit Log</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentAuditLogs.isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recentAuditLogs.isError || !recentAuditLogs.data ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
            >
              <span>Recent cross-service audit stream is unavailable.</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void recentAuditLogs.refetch()}
                className="bg-white h-7"
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              {recentAuditLogs.data.partialFailures.length > 0 && (
                <div
                  role="alert"
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
                >
                  Partial audit telemetry:{' '}
                  {recentAuditLogs.data.partialFailures
                    .map((f) => `${f.domain} (${f.error})`)
                    .join(', ')}
                </div>
              )}

              {recentAuditLogs.data.content.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">
                  No persisted administrative audit entries recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentAuditLogs.data.content.map((evt, idx) => (
                    <div
                      key={`${evt.domain}-${evt.id ?? idx}-${evt.createdAt ?? idx}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/35 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Badge variant={domainVariant(evt.domain)} className="text-[10px]">
                          {evt.domain}
                        </Badge>
                        <span className="font-mono font-semibold text-foreground">
                          {evt.actionType ?? 'ACTION'}
                        </span>
                        {evt.resourceId && (
                          <span className="font-mono text-muted-foreground">
                            [{evt.resourceType ?? evt.domain}: {evt.resourceId}]
                          </span>
                        )}
                        <span className="text-muted-foreground truncate">
                          by {evt.actorEmail || 'SYSTEM'}
                        </span>
                      </div>
                      <span className="text-muted-foreground shrink-0">
                        {evt.createdAt ? formatDateTime(evt.createdAt) : '—'}
                      </span>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground pt-1">
                    Showing {recentAuditLogs.data.content.length} of{' '}
                    {formatAdminCount(recentAuditLogs.data.totalElements)} aggregated audit entries.
                  </p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

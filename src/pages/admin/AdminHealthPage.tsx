import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ExternalLink,
  History,
  RefreshCw,
  Server,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { useAdminPlatformHealth } from '@/features/admin/hooks/useAdminOverview';
import type { AdminServiceHealthDto, ServiceHealthState } from '@/features/admin/types/adminTypes';
import { formatAdminCount, formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTES } from '@/routes';
import { cn } from '@/utils/cn';

interface ServiceDescriptor {
  label: string;
  port: string;
  role: string;
}

const KNOWN_SERVICE_METADATA: Record<string, ServiceDescriptor> = {
  'api-gateway': { label: 'API Gateway', port: ':8080', role: 'Edge routing, RS256 verification & admin aggregation' },
  'discovery-server': { label: 'Eureka Discovery', port: ':8761', role: 'Service registry & health discovery' },
  'user-service': { label: 'User Service', port: ':8081', role: 'Auth, sessions, customer profiles & saved addresses' },
  'product-service': { label: 'Product Service', port: ':8082', role: 'Catalog, inventory stock & reservations' },
  'notification-service': { label: 'Notification Service', port: ':8083', role: 'Async Kafka notifications & email dispatch' },
  'order-service': { label: 'Order Service', port: ':8084', role: 'Orders, distributed sagas, outbox & shipments' },
  'cart-service': { label: 'Cart Service', port: ':8085', role: 'Shopping cart & checkout orchestration' },
  'payment-service': { label: 'Payment Service', port: ':8086', role: 'Payments, gateway webhooks & idempotent refunds' },
  'ai-service': { label: 'AI Service', port: ':8087', role: 'Spring AI Gemini RAG, customer assistant & SRE diagnostics' },
};

const PROMETHEUS_TARGETS_URL = 'http://localhost:9090/targets';
const GRAFANA_DASHBOARD_URL =
  'http://localhost:3000/d/shopverse-microservices-monitoring/shopverse-microservices-monitoring';

function statusBadgeVariant(status: ServiceHealthState) {
  if (status === 'UP') return 'success' as const;
  if (status === 'DEGRADED') return 'warning' as const;
  if (status === 'UNKNOWN') return 'secondary' as const;
  return 'destructive' as const;
}

function statusBorderTone(status: ServiceHealthState): string {
  if (status === 'UP') return 'border-emerald-200 bg-emerald-50/35';
  if (status === 'DEGRADED') return 'border-amber-300 bg-amber-50/45';
  if (status === 'UNKNOWN') return 'border-slate-300 bg-slate-50';
  return 'border-rose-300 bg-rose-50/45';
}

export const AdminHealthPage: React.FC = () => {
  const healthQuery = useAdminPlatformHealth();

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const data = healthQuery.data;
    if (!data) return [];
    const unavailableCount = data.services.filter((svc) => svc.status !== 'UP').length;
    return [
      {
        id: 'overall-status',
        label: 'Platform Status',
        value: data.overallStatus,
        helper: `Gateway edge probe @ ${formatDateTime(data.checkedAt)}`,
        tone: data.overallStatus === 'UP' ? 'success' : 'warning',
      },
      {
        id: 'services-up',
        label: 'Services UP',
        value: `${formatAdminCount(data.upCount)} / ${formatAdminCount(data.totalServices)}`,
        helper: 'Passing HTTP /actuator/health probes',
        tone: data.upCount === data.totalServices ? 'success' : 'indigo',
      },
      {
        id: 'services-attention',
        label: 'DOWN / Unavailable',
        value: formatAdminCount(unavailableCount),
        helper:
          unavailableCount === 0
            ? 'All monitored services reachable'
            : 'Services timing out, unreachable, or reporting non-UP',
        tone: unavailableCount > 0 ? 'danger' : 'default',
      },
      {
        id: 'audit-shortcut',
        label: 'Governance Ledger',
        value: 'Read-Only',
        helper: 'Cross-service admin mutation trail available',
        tone: 'default',
      },
    ];
  }, [healthQuery.data]);

  const nonHealthyServices = useMemo(() => {
    if (!healthQuery.data) return [];
    return healthQuery.data.services.filter((s) => s.status !== 'UP');
  }, [healthQuery.data]);

  return (
    <div className="space-y-6" data-testid="admin-health-page">
      <AdminPageHeader
        title="Platform Service Health"
        description="Live bounded-timeout actuator health matrix aggregated server-side by API Gateway across all 8 ShopVerse infrastructure and domain microservices."
        badgeText="8-Service Matrix"
        badgeVariant="outline"
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void healthQuery.refetch()}
            disabled={healthQuery.isFetching}
            className="gap-2 bg-white"
          >
            <RefreshCw
              className={cn('h-4 w-4', healthQuery.isFetching && 'animate-spin')}
              aria-hidden="true"
            />
            <span>{healthQuery.isFetching ? 'Checking Probes...' : 'Refresh Health'}</span>
          </Button>
        }
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={healthQuery.isLoading}
        isError={healthQuery.isError}
        errorLabel="Gateway health aggregator could not be reached."
        onRetry={() => void healthQuery.refetch()}
      />

      {!healthQuery.isLoading && !healthQuery.isError && nonHealthyServices.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Partial service unavailability detected</p>
            <p className="text-xs text-amber-900">
              Non-UP services:{' '}
              {nonHealthyServices.map((svc) => `${svc.service} (${svc.status}: ${svc.detail})`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* 8-Service Diagnostic Grid */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Server className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Microservice Health Probes</span>
            </CardTitle>
            {healthQuery.data && (
              <span className="text-xs text-muted-foreground">
                Last probe sweep: {formatDateTime(healthQuery.data.checkedAt)}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {healthQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading service probes">
              {Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton key={idx} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : healthQuery.isError || !healthQuery.data ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-5 text-sm text-destructive"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Unable to retrieve service health matrix from Gateway `/api/v1/admin/health`.
                </span>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => void healthQuery.refetch()}>
                Retry Probe
              </Button>
            </div>
          ) : healthQuery.data.services.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No services reported by Gateway.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {healthQuery.data.services.map((svc: AdminServiceHealthDto) => {
                const meta = KNOWN_SERVICE_METADATA[svc.service] ?? {
                  label: svc.service,
                  port: '—',
                  role: 'ShopVerse platform component',
                };
                return (
                  <div
                    key={svc.service}
                    data-testid={`health-card-${svc.service}`}
                    className={cn(
                      'rounded-xl border p-4 space-y-2.5 transition-colors',
                      statusBorderTone(svc.status)
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{meta.label}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {svc.service} ({meta.port})
                        </p>
                      </div>
                      <Badge variant={statusBadgeVariant(svc.status)}>{svc.status}</Badge>
                    </div>

                    <p className="text-xs text-muted-foreground leading-snug">{meta.role}</p>

                    <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground truncate" title={svc.detail}>
                        {svc.detail || 'No probe detail'}
                      </span>
                      <span className="font-mono text-muted-foreground shrink-0">
                        {typeof svc.latencyMs === 'number' ? `${svc.latencyMs}ms` : '—'}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Checked: {svc.checkedAt ? formatDateTime(svc.checkedAt) : '—'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* External Monitoring Infrastructure Links */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Observability Stack & Audit Shortcuts</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Detailed JVM metrics, HTTP 5xx histograms, and alert rules (`ShopVerseServiceDown`,
            `ShopVerseHigh5xxErrors`) run on the external Prometheus and Grafana servers when started
            locally. ShopVerse keeps telemetry isolated rather than embedding raw internal dashboards or
            exposing actuator secrets through the browser.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline" size="sm" className="bg-white">
              <a href={PROMETHEUS_TARGETS_URL} target="_blank" rel="noopener noreferrer">
                <span>Prometheus Scrape Targets (:9090)</span>
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
            <Button asChild variant="outline" size="sm" className="bg-white">
              <a href={GRAFANA_DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
                <span>Grafana Monitoring Dashboard (:3000)</span>
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
            <Button asChild variant="outline" size="sm" className="bg-white">
              <Link to={ADMIN_ROUTES.AUDIT}>
                <History className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect Admin Audit Log</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

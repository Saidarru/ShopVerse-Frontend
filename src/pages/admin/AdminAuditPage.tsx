import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, Lock, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminDrawerPanel } from '@/features/admin/components/AdminDrawerPanel';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { useAdminAggregatedAuditLogs } from '@/features/admin/hooks/useAdminOverview';
import type {
  AdminAggregatedAuditLogItem,
  AdminAuditDomain,
} from '@/features/admin/types/adminTypes';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTES, ADMIN_ROUTE_BUILDERS } from '@/routes';

const DOMAIN_OPTIONS = [
  { label: 'All Domains', value: '' },
  { label: 'USER', value: 'USER' },
  { label: 'PRODUCT', value: 'PRODUCT' },
  { label: 'ORDER', value: 'ORDER' },
  { label: 'SHIPMENT', value: 'SHIPMENT' },
  { label: 'PAYMENT', value: 'PAYMENT' },
];

function domainBadgeVariant(domain: string) {
  switch ((domain || '').toUpperCase()) {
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

function formatStateBlock(raw: string | null): string {
  if (!raw || raw.trim().length === 0) {
    return '— (none recorded)';
  }
  const trimmed = raw.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function resolveTargetHref(item: AdminAggregatedAuditLogItem): string | null {
  if (!item.resourceId) return null;
  const domain = (item.domain || '').toUpperCase();
  const resourceType = (item.resourceType || '').toUpperCase();

  if (domain === 'USER' && /^\d+$/.test(item.resourceId)) {
    return ADMIN_ROUTE_BUILDERS.userDetail(item.resourceId);
  }
  if (domain === 'PRODUCT' && /^\d+$/.test(item.resourceId)) {
    return ADMIN_ROUTE_BUILDERS.productDetail(item.resourceId);
  }
  if (domain === 'ORDER' && resourceType !== 'REFUND_OUTBOX' && item.resourceId.startsWith('ORD-')) {
    return ADMIN_ROUTE_BUILDERS.orderDetail(item.resourceId);
  }
  if (domain === 'ORDER' && resourceType === 'REFUND_OUTBOX') {
    return `${ADMIN_ROUTES.ORDERS}?tab=refunds`;
  }
  if (domain === 'SHIPMENT') {
    return `${ADMIN_ROUTES.SHIPMENTS}?q=${encodeURIComponent(item.resourceId)}`;
  }
  if (domain === 'PAYMENT') {
    return `${ADMIN_ROUTES.PAYMENTS}?q=${encodeURIComponent(item.resourceId)}`;
  }
  return null;
}

export const AdminAuditPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState<AdminAuditDomain | ''>('');
  const [actionType, setActionType] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedEvent, setSelectedEvent] = useState<AdminAggregatedAuditLogItem | null>(null);

  const auditQuery = useAdminAggregatedAuditLogs({
    q: search,
    domain,
    actionType,
    actorEmail,
    from: fromDate,
    to: toDate,
    page,
    size,
  });

  const filters: AdminFilterField[] = [
    {
      id: 'audit-domain-filter',
      label: 'Domain',
      type: 'select',
      value: domain,
      onChange: (value) => {
        setDomain(value as AdminAuditDomain | '');
        setPage(0);
      },
      options: DOMAIN_OPTIONS,
    },
    {
      id: 'audit-from-date',
      label: 'From Date',
      type: 'date',
      value: fromDate,
      onChange: (value) => {
        setFromDate(value);
        setPage(0);
      },
    },
    {
      id: 'audit-to-date',
      label: 'To Date',
      type: 'date',
      value: toDate,
      onChange: (value) => {
        setToDate(value);
        setPage(0);
      },
    },
  ];

  const hasActiveFilters = Boolean(search || domain || actionType || actorEmail || fromDate || toDate);

  const handleResetFilters = () => {
    setSearch('');
    setDomain('');
    setActionType('');
    setActorEmail('');
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  const columns: AdminColumn<AdminAggregatedAuditLogItem>[] = useMemo(
    () => [
      {
        id: 'timestamp',
        header: 'Timestamp',
        cellClassName: 'whitespace-nowrap text-xs text-muted-foreground',
        renderCell: (row) => (row.createdAt ? formatDateTime(row.createdAt) : '—'),
      },
      {
        id: 'domain',
        header: 'Domain',
        cellClassName: 'whitespace-nowrap',
        renderCell: (row) => (
          <Badge variant={domainBadgeVariant(row.domain)}>{row.domain}</Badge>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        renderCell: (row) => (
          <span className="font-mono text-xs font-semibold text-foreground">
            {row.actionType || 'UNKNOWN'}
          </span>
        ),
      },
      {
        id: 'actor',
        header: 'Actor',
        renderCell: (row) => (
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground truncate">
              {row.actorEmail || 'SYSTEM'}
            </p>
            {row.actorUserId !== null && (
              <p className="font-mono text-[11px] text-muted-foreground">UID #{row.actorUserId}</p>
            )}
          </div>
        ),
      },
      {
        id: 'target',
        header: 'Target Resource',
        renderCell: (row) => (
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mr-1.5">
              {row.resourceType || row.domain}
            </span>
            <span className="font-mono text-xs text-foreground">
              {row.resourceId || '—'}
            </span>
          </div>
        ),
      },
      {
        id: 'reason',
        header: 'Reason / Diff',
        renderCell: (row) => (
          <div className="max-w-xs space-y-0.5 text-xs">
            <p className="text-foreground truncate" title={row.reason ?? undefined}>
              {row.reason || '—'}
            </p>
            {(row.beforeState || row.afterState) && (
              <p className="font-mono text-[11px] text-muted-foreground truncate">
                {row.beforeState ? `${row.beforeState} -> ` : ''}
                {row.afterState ?? ''}
              </p>
            )}
          </div>
        ),
      },
      {
        id: 'inspect',
        header: 'Detail',
        align: 'right',
        renderCell: (row) => (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedEvent(row)}
            className="h-8 bg-white"
          >
            <Eye className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Inspect
          </Button>
        ),
      },
    ],
    []
  );

  const partialFailures = auditQuery.data?.partialFailures ?? [];
  const rows = auditQuery.data?.content ?? [];
  const targetHref = selectedEvent ? resolveTargetHref(selectedEvent) : null;

  return (
    <div className="space-y-6" data-testid="admin-audit-page">
      <AdminPageHeader
        title="Cross-Service Admin Audit Log"
        description="Read-only, chronological administrative audit entries aggregated concurrently across User, Product, Order, Shipment, and Payment services."
        badgeText="Append-Only"
        badgeVariant="outline"
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Immutable Ledger
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void auditQuery.refetch()}
              disabled={auditQuery.isFetching}
              className="gap-1.5 bg-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${auditQuery.isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
          </div>
        }
      />

      {partialFailures.length > 0 && (
        <div
          role="alert"
          data-testid="audit-partial-failures-alert"
          className="flex flex-wrap items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              One or more domain audit stores were unreachable during this query
            </p>
            <p className="text-xs text-amber-900">
              Available entries from responding services are still shown below:{' '}
              {partialFailures
                .map((pf) => `${pf.domain} (${pf.service}: ${pf.error})`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(0);
        }}
        searchLabel="Search Audit Stream"
        searchPlaceholder="Search action, actor, resource ID, or reason..."
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        rightSlot={
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48 space-y-1">
              <label
                htmlFor="audit-action-type"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Action Type
              </label>
              <Input
                id="audit-action-type"
                value={actionType}
                onChange={(e) => {
                  setActionType(e.target.value);
                  setPage(0);
                }}
                placeholder="e.g. PAYMENT_REFUNDED"
                className="h-10 border-slate-300 bg-white font-mono text-xs"
              />
            </div>
            <div className="w-48 space-y-1">
              <label
                htmlFor="audit-actor-email"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Actor Email
              </label>
              <Input
                id="audit-actor-email"
                value={actorEmail}
                onChange={(e) => {
                  setActorEmail(e.target.value);
                  setPage(0);
                }}
                placeholder="admin@shopverse.com"
                className="h-10 border-slate-300 bg-white text-xs"
              />
            </div>
          </div>
        }
      />

      <AdminDataTable
        caption="Aggregated cross-service administrative audit records"
        columns={columns}
        rows={rows}
        getRowKey={(row) =>
          `${row.domain}-${row.id ?? 'x'}-${row.createdAt ?? ''}-${row.resourceId ?? ''}`
        }
        isLoading={auditQuery.isLoading}
        isFetching={auditQuery.isFetching}
        isError={auditQuery.isError}
        errorMessage={
          auditQuery.error
            ? parseAdminError(auditQuery.error, 'Cross-service audit log query failed.').message
            : undefined
        }
        onRetry={() => void auditQuery.refetch()}
        emptyTitle={
          hasActiveFilters
            ? 'No audit entries match these filters'
            : 'No persisted audit entries recorded yet'
        }
        emptyDescription={
          hasActiveFilters
            ? 'Try widening your date range, domain, actionType, or actor filter.'
            : 'Administrative mutations will appear here automatically once recorded across domain services.'
        }
        emptyAction={
          hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              Clear filters
            </Button>
          ) : undefined
        }
        pagination={
          auditQuery.data
            ? {
                page: auditQuery.data.page,
                size: auditQuery.data.size,
                totalElements: auditQuery.data.totalElements,
                totalPages: auditQuery.data.totalPages,
                first: auditQuery.data.first,
                last: auditQuery.data.last,
              }
            : undefined
        }
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
      />

      <AdminDrawerPanel
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
        title={selectedEvent?.actionType || 'Audit Log Entry'}
        subtitle={
          selectedEvent?.createdAt
            ? `Recorded ${formatDateTime(selectedEvent.createdAt)}`
            : 'Immutable administrative audit snapshot'
        }
      >
        {selectedEvent && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={domainBadgeVariant(selectedEvent.domain)}>{selectedEvent.domain}</Badge>
              {selectedEvent.correlationId && (
                <span className="font-mono text-xs text-muted-foreground">
                  corrId: {selectedEvent.correlationId}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-slate-50/70 p-4 text-xs">
              <div>
                <dt className="font-semibold text-muted-foreground uppercase">Actor Email</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {selectedEvent.actorEmail || 'SYSTEM'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground uppercase">Actor User ID</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {selectedEvent.actorUserId ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground uppercase">Resource Type</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {selectedEvent.resourceType || '—'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-muted-foreground uppercase">Resource ID</dt>
                <dd className="mt-0.5 font-mono text-foreground">
                  {selectedEvent.resourceId || '—'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-semibold text-muted-foreground uppercase">Operator Reason</dt>
                <dd className="mt-0.5 text-foreground">
                  {selectedEvent.reason || 'No reason text provided'}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Before State
                </p>
                <pre className="overflow-x-auto rounded-lg border border-border bg-slate-50 p-3 font-mono text-xs text-slate-800 whitespace-pre-wrap break-all">
                  {formatStateBlock(selectedEvent.beforeState)}
                </pre>
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  After State
                </p>
                <pre className="overflow-x-auto rounded-lg border border-border bg-slate-50 p-3 font-mono text-xs text-slate-800 whitespace-pre-wrap break-all">
                  {formatStateBlock(selectedEvent.afterState)}
                </pre>
              </div>
            </div>

            {targetHref && (
              <div className="pt-2 border-t border-border">
                <Button asChild variant="outline" size="sm">
                  <Link to={targetHref} onClick={() => setSelectedEvent(null)}>
                    Open Target Record in Admin Console
                  </Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </AdminDrawerPanel>
    </div>
  );
};

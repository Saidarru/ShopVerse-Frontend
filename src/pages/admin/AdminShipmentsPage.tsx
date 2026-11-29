import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Plus, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ShipmentResponse, ShipmentStatus } from '@/features/shipments/types/shipmentTypes';
import { AdminCreateShipmentDialog } from '@/features/admin/components/AdminCreateShipmentDialog';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminShipmentTrackingDrawer } from '@/features/admin/components/AdminShipmentTrackingDrawer';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminShipmentMetrics,
  useAdminShipmentsList,
} from '@/features/admin/hooks/useAdminShipments';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatAdminCount, formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTE_BUILDERS } from '@/routes';

const SHIPMENT_STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'PENDING', value: 'PENDING' },
  { label: 'READY_FOR_PICKUP', value: 'READY_FOR_PICKUP' },
  { label: 'PICKED_UP', value: 'PICKED_UP' },
  { label: 'IN_TRANSIT', value: 'IN_TRANSIT' },
  { label: 'OUT_FOR_DELIVERY', value: 'OUT_FOR_DELIVERY' },
  { label: 'DELIVERED', value: 'DELIVERED' },
  { label: 'DELIVERY_FAILED', value: 'DELIVERY_FAILED' },
  { label: 'RETURN_INITIATED', value: 'RETURN_INITIATED' },
  { label: 'RETURNED', value: 'RETURNED' },
  { label: 'CANCELLED', value: 'CANCELLED' },
];

const SORT_OPTIONS = [
  { label: 'Newest First', value: 'createdAt,desc' },
  { label: 'Oldest First', value: 'createdAt,asc' },
  { label: 'Status (A–Z)', value: 'status,asc' },
  { label: 'Carrier (A–Z)', value: 'carrier,asc' },
  { label: 'Recently Updated', value: 'updatedAt,desc' },
];

export const AdminShipmentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [status, setStatus] = useState<ShipmentStatus | ''>(
    initialStatus &&
      SHIPMENT_STATUS_OPTIONS.some((opt) => opt.value !== '' && opt.value === initialStatus)
      ? (initialStatus as ShipmentStatus)
      : ''
  );
  const [carrier, setCarrier] = useState('');
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [trackingDrawerNumber, setTrackingDrawerNumber] = useState<string | null>(null);

  const metricsQuery = useAdminShipmentMetrics();
  const shipmentsQuery = useAdminShipmentsList({
    q: search,
    status,
    carrier,
    sort,
    page,
    size,
  });

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const m = metricsQuery.data;
    if (!m) return [];
    const activeTransit = m.inTransitShipments + m.outForDeliveryShipments;
    return [
      {
        id: 'total-shipments',
        label: 'Total Shipments',
        value: formatAdminCount(m.totalShipments),
        helper: `${formatAdminCount(m.createdShipments)} awaiting pickup`,
        tone: 'indigo',
      },
      {
        id: 'active-transit',
        label: 'Active Transit',
        value: formatAdminCount(activeTransit),
        helper: `${formatAdminCount(m.inTransitShipments)} in transit · ${formatAdminCount(m.outForDeliveryShipments)} out for delivery`,
        tone: 'default',
      },
      {
        id: 'delivered',
        label: 'Delivered',
        value: formatAdminCount(m.deliveredShipments),
        helper: `${formatAdminCount(m.cancelledShipments)} cancelled pre-dispatch`,
        tone: 'success',
      },
      {
        id: 'delivery-failed',
        label: 'Failed Deliveries',
        value: formatAdminCount(m.failedDeliveryShipments),
        helper: 'Requires carrier follow-up',
        tone: m.failedDeliveryShipments > 0 ? 'danger' : 'success',
      },
    ];
  }, [metricsQuery.data]);

  const carrierOptions = useMemo(() => {
    const known = new Set(['STANDARD_COURIER', 'FEDEX', 'UPS', 'DHL', 'USPS']);
    for (const key of Object.keys(metricsQuery.data?.countByCarrier ?? {})) {
      known.add(key);
    }
    return [
      { label: 'All Carriers', value: '' },
      ...Array.from(known).map((c) => ({ label: c, value: c })),
    ];
  }, [metricsQuery.data]);

  const filterFields: AdminFilterField[] = [
    {
      id: 'admin-shipments-status-filter',
      label: 'Status',
      type: 'select',
      value: status,
      onChange: (val) => {
        setStatus(val as ShipmentStatus | '');
        setPage(0);
      },
      options: SHIPMENT_STATUS_OPTIONS,
    },
    {
      id: 'admin-shipments-carrier-filter',
      label: 'Carrier',
      type: 'select',
      value: carrier,
      onChange: (val) => {
        setCarrier(val);
        setPage(0);
      },
      options: carrierOptions,
    },
  ];

  const hasActiveFilters = search.trim().length > 0 || status !== '' || carrier !== '';

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setCarrier('');
    setSort('createdAt,desc');
    setPage(0);
  };

  const columns: AdminColumn<ShipmentResponse>[] = [
    {
      id: 'shipmentNumber',
      header: 'Shipment / Tracking',
      sortField: 'shipmentNumber',
      renderCell: (row) => (
        <div className="space-y-0.5">
          <p className="font-mono font-semibold text-foreground text-xs">{row.shipmentNumber}</p>
          <p className="font-mono text-xs text-muted-foreground">{row.trackingNumber}</p>
        </div>
      ),
    },
    {
      id: 'orderNumber',
      header: 'Order',
      sortField: 'orderNumber',
      renderCell: (row) => (
        <Link
          to={ADMIN_ROUTE_BUILDERS.orderDetail(row.orderNumber)}
          className="font-mono text-xs font-semibold text-primary hover:underline"
        >
          {row.orderNumber}
        </Link>
      ),
    },
    {
      id: 'carrier',
      header: 'Carrier / Recipient',
      sortField: 'carrier',
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-foreground">{row.carrier}</p>
          <p className="text-muted-foreground truncate max-w-[180px]">{row.recipientName}</p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortField: 'status',
      renderCell: (row) => <AdminStatusBadge domain="shipmentStatus" value={row.status} />,
    },
    {
      id: 'estimatedDeliveryAt',
      header: 'Est. Delivery / Updated',
      sortField: 'updatedAt',
      renderCell: (row) => (
        <div className="space-y-0.5 text-xs text-muted-foreground whitespace-nowrap">
          <p>ETA: {formatDateTime(row.estimatedDeliveryAt)}</p>
          <p>Upd: {formatDateTime(row.updatedAt)}</p>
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
          onClick={() => setTrackingDrawerNumber(row.trackingNumber)}
        >
          <Eye className="mr-1 h-3.5 w-3.5" />
          Tracking Timeline
        </Button>
      ),
    },
  ];

  const carrierBreakdownEntries = Object.entries(metricsQuery.data?.countByCarrier ?? {});

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Shipment Fulfillment & Tracking"
        description="Search shipments across orders, create fulfillment dispatches for confirmed orders, and inspect carrier tracking timelines."
        badgeText="Order / Logistics"
        badgeVariant="secondary"
        actions={
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create Shipment
          </Button>
        }
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={metricsQuery.isLoading}
        isError={metricsQuery.isError}
        errorLabel="Shipment metrics are temporarily unavailable."
        onRetry={() => metricsQuery.refetch()}
      />

      {carrierBreakdownEntries.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
          aria-label="Carrier shipment volume"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground mr-1">
            <Truck className="h-3.5 w-3.5" />
            Carriers:
          </span>
          {carrierBreakdownEntries.map(([name, count]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setCarrier(carrier === name ? '' : name);
                setPage(0);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                carrier === name
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-white text-foreground hover:bg-slate-100'
              }`}
            >
              {name} · {count}
            </button>
          ))}
        </div>
      )}

      <AdminFilterBar
        searchLabel="Search Shipments"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Shipment #, tracking #, or order #..."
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
        caption="Admin shipments directory"
        columns={columns}
        rows={shipmentsQuery.data?.content ?? []}
        getRowKey={(row) => row.shipmentNumber}
        isLoading={shipmentsQuery.isLoading}
        isFetching={shipmentsQuery.isFetching}
        isError={shipmentsQuery.isError}
        errorMessage={parseAdminError(shipmentsQuery.error, 'Failed to load shipments.').message}
        onRetry={() => shipmentsQuery.refetch()}
        emptyTitle="No matching shipments"
        emptyDescription="Create a shipment for a confirmed order or adjust search and carrier filters."
        emptyAction={
          hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : undefined
        }
        pagination={
          shipmentsQuery.data
            ? {
                page: shipmentsQuery.data.page,
                size: shipmentsQuery.data.size,
                totalElements: shipmentsQuery.data.totalElements,
                totalPages: shipmentsQuery.data.totalPages,
                first: shipmentsQuery.data.first,
                last: shipmentsQuery.data.last,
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

      <AdminCreateShipmentDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreated={(created) => setTrackingDrawerNumber(created.trackingNumber)}
        onExistingDetected={(existing) => setTrackingDrawerNumber(existing.trackingNumber)}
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

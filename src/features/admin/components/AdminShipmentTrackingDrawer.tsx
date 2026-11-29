import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MapPin, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { computeShipmentMilestones } from '@/features/shipments/utils/shipmentStatusUtils';
import type { ShipmentStatus } from '@/features/shipments/types/shipmentTypes';
import { ADMIN_ROUTE_BUILDERS } from '@/routes';
import { useAdminShipmentTracking, useAdminIngestTrackingEvent } from '../hooks/useAdminShipments';
import { parseAdminError } from '../utils/adminErrorParser';
import { formatDateTime } from '../utils/adminFormatters';
import { AdminDrawerPanel } from './AdminDrawerPanel';
import { AdminStatusBadge } from './AdminStatusBadge';

export interface AdminShipmentTrackingDrawerProps {
  trackingNumber: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NEXT_SHIPMENT_STATUS: Partial<Record<ShipmentStatus, ShipmentStatus>> = {
  PENDING: 'READY_FOR_PICKUP',
  READY_FOR_PICKUP: 'PICKED_UP',
  PICKED_UP: 'IN_TRANSIT',
  IN_TRANSIT: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

export const AdminShipmentTrackingDrawer: React.FC<AdminShipmentTrackingDrawerProps> = ({
  trackingNumber,
  open,
  onOpenChange,
}) => {
  const trackingQuery = useAdminShipmentTracking(open && trackingNumber ? trackingNumber : undefined);
  const ingestMutation = useAdminIngestTrackingEvent();

  const shipment = trackingQuery.data?.shipment;
  const events = trackingQuery.data?.events ?? [];
  const milestones = shipment ? computeShipmentMilestones(shipment.status, events) : [];
  const nextStatus = shipment ? NEXT_SHIPMENT_STATUS[shipment.status as ShipmentStatus] : undefined;

  const handleAdvanceStatus = async (status: ShipmentStatus) => {
    if (!shipment) return;
    const externalEventId = `EVT-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    await ingestMutation.mutateAsync({
      trackingNumber: shipment.trackingNumber,
      payload: {
        externalEventId,
        status,
        eventTimestamp: new Date().toISOString(),
        carrier: shipment.carrier,
        location: 'Logistics Facility',
        description: `Shipment advanced to ${status} by administrator`,
      },
    });
  };

  return (
    <AdminDrawerPanel
      open={open}
      onOpenChange={onOpenChange}
      title={trackingNumber ? `Tracking ${trackingNumber}` : 'Shipment Tracking'}
      subtitle="Live logistics telemetry & carrier milestone timeline"
    >
      {trackingQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : trackingQuery.isError || !shipment ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            <span>Unable to load shipment tracking history</span>
          </div>
          <p>{parseAdminError(trackingQuery.error).message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => trackingQuery.refetch()}
            className="bg-white"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          <div className="rounded-xl border border-border bg-slate-50/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-primary" />
                <span className="font-mono font-semibold text-foreground">
                  {shipment.shipmentNumber}
                </span>
              </div>
              <AdminStatusBadge domain="shipmentStatus" value={shipment.status} />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Order</dt>
                <dd className="font-mono font-medium">
                  <Link
                    to={ADMIN_ROUTE_BUILDERS.orderDetail(shipment.orderNumber)}
                    onClick={() => onOpenChange(false)}
                    className="text-primary hover:underline"
                  >
                    {shipment.orderNumber}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Carrier</dt>
                <dd className="font-semibold text-foreground">{shipment.carrier}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Recipient</dt>
                <dd className="text-foreground">{shipment.recipientName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Est. Delivery</dt>
                <dd className="text-foreground">{formatDateTime(shipment.estimatedDeliveryAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Destination Snapshot</dt>
                <dd className="text-foreground mt-0.5">{shipment.shippingAddress}</dd>
              </div>
              {shipment.cancelReason && (
                <div className="col-span-2">
                  <dt className="text-rose-700 font-semibold">Cancel Reason</dt>
                  <dd className="text-rose-900">{shipment.cancelReason}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Carrier Progression
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {milestones.map((step) => (
                <div
                  key={step.status}
                  className={`rounded-lg border px-2.5 py-2 text-xs flex items-center gap-1.5 ${
                    step.state === 'completed'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : step.state === 'current'
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-900 font-semibold'
                        : 'border-border bg-slate-50 text-muted-foreground'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{step.shortLabel}</span>
                </div>
              ))}
            </div>
          </div>

          {nextStatus && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-foreground">Update Shipment Milestone</h4>
                  <p className="text-xs text-muted-foreground">
                    Advance tracking state from <strong className="text-foreground">{shipment.status}</strong> to{' '}
                    <strong className="text-primary font-bold">{nextStatus}</strong>.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={ingestMutation.isPending}
                  onClick={() => handleAdvanceStatus(nextStatus)}
                  className="bg-primary text-primary-foreground font-semibold shadow-sm shrink-0"
                >
                  {ingestMutation.isPending ? 'Advancing...' : `Advance to ${nextStatus}`}
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
            <ShieldCheck className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
            <span>
              Carrier tracking milestones advance monotonically through trusted logistics event
              ingestion. Direct arbitrary status overrides are intentionally blocked to preserve audit integrity.
            </span>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Carrier Tracking Event Log ({events.length})
            </h3>
            {events.length === 0 ? (
              <p className="text-xs text-muted-foreground">No carrier events ingested yet.</p>
            ) : (
              <ol className="space-y-2.5">
                {events.map((evt) => (
                  <li
                    key={evt.id}
                    className="rounded-lg border border-border bg-white p-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <AdminStatusBadge domain="shipmentStatus" value={evt.status} />
                      <AdminStatusBadge
                        domain="trackingProcessingStatus"
                        value={evt.processingStatus}
                      />
                    </div>
                    <p className="font-medium text-foreground">
                      {evt.description || evt.eventType}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {evt.location || 'Facility scan'}
                      </span>
                      <span>{formatDateTime(evt.eventTimestamp)}</span>
                    </div>
                    {evt.externalEventId && (
                      <p className="font-mono text-[10px] text-muted-foreground">
                        eventId={evt.externalEventId}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </AdminDrawerPanel>
  );
};

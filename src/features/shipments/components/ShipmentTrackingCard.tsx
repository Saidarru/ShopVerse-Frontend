import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  PackageCheck,
  RefreshCw,
  Truck,
  Clock,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDateTime } from '@/utils/formatDateTime';
import type {
  ShipmentResponse,
  ShipmentTrackingEventResponse,
} from '../types/shipmentTypes';
import {
  computeShipmentMilestones,
  getShipmentStatusMeta,
} from '../utils/shipmentStatusUtils';

export interface ShipmentTrackingCardProps {
  shipment: ShipmentResponse | null;
  events: ShipmentTrackingEventResponse[];
  orderStatus?: string;
  isLoading?: boolean;
  isFetching?: boolean;
  isNotCreatedYet?: boolean;
  isError?: boolean;
  errorMessage?: string;
  isPolling?: boolean;
  onRefresh: () => void;
}

const PROCESSING_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  IGNORED_OUT_OF_ORDER: {
    label: 'Logged out of sequence',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  DUPLICATE: {
    label: 'Duplicate scan',
    className: 'border-border bg-muted text-muted-foreground',
  },
  REJECTED_INVALID: {
    label: 'Ignored transition',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
};

export const ShipmentTrackingCard: React.FC<ShipmentTrackingCardProps> = ({
  shipment,
  events,
  orderStatus,
  isLoading = false,
  isFetching = false,
  isNotCreatedYet = false,
  isError = false,
  errorMessage,
  isPolling = false,
  onRefresh,
}) => {
  const [copiedTracking, setCopiedTracking] = useState(false);

  const handleCopyTracking = async () => {
    if (!shipment?.trackingNumber) return;
    try {
      await navigator.clipboard?.writeText(shipment.trackingNumber);
      setCopiedTracking(true);
      toast.success('Tracking number copied');
      setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      toast.info(`Tracking number: ${shipment.trackingNumber}`);
    }
  };

  if (isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4"
        data-testid="shipment-loading-skeleton"
      >
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-28" />
        </div>
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (isNotCreatedYet) {
    const normalizedOrder = (orderStatus || '').toUpperCase();
    return (
      <section
        className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-3"
        aria-label="Shipment Tracking"
        data-testid="shipment-not-dispatched"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Shipment & Delivery Tracking
              </h2>
              <p className="text-xs text-muted-foreground">
                Not Dispatched Yet
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isFetching}
            data-testid="refresh-tracking-button"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            Check Status
          </Button>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed rounded-xl border border-border/60 bg-muted/30 p-4">
          {normalizedOrder === 'CANCELLED'
            ? 'This order is cancelled, so no active shipment was created for delivery.'
            : normalizedOrder === 'PENDING_PAYMENT'
            ? 'A shipment will be scheduled once payment is completed and the order is confirmed for fulfillment.'
            : 'No carrier shipment record has been created yet. Once dispatched by the warehouse, your carrier tracking number and timeline will appear here.'}
        </p>
      </section>
    );
  }

  if (isError || !shipment) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-destructive space-y-3"
        aria-label="Shipment Tracking Error"
        data-testid="shipment-error-state"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold">Unable to Load Shipment Details</h2>
            <p className="text-xs leading-relaxed opacity-90">
              {errorMessage || 'Could not retrieve logistics information at this time.'}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isFetching}
          className="border-destructive/40 text-destructive hover:bg-destructive/10"
          data-testid="retry-tracking-button"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          Retry Tracking
        </Button>
      </section>
    );
  }

  const statusMeta = getShipmentStatusMeta(shipment.status);
  const milestones = computeShipmentMilestones(shipment.status, events);

  return (
    <section
      className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6"
      aria-label="Shipment Tracking"
      data-testid="shipment-tracking-card"
    >
      {/* Header: Carrier, Tracking Number, Status Badge, Polling & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border/60 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Truck className="h-5 w-5 text-brand-indigo" />
              <span>Shipment Tracking</span>
            </h2>
            <Badge
              variant="outline"
              className={statusMeta.badgeClassName}
              data-testid="shipment-status-badge"
            >
              {statusMeta.label}
            </Badge>
            {isPolling && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                data-testid="tracking-live-indicator"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live polling
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">{statusMeta.description}</p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs pt-1">
            <span>
              <span className="text-muted-foreground">Carrier: </span>
              <span className="font-semibold text-foreground" data-testid="shipment-carrier">
                {shipment.carrier}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="text-muted-foreground">Tracking #: </span>
              <code
                className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground"
                data-testid="shipment-tracking-number"
              >
                {shipment.trackingNumber}
              </code>
              <button
                type="button"
                onClick={handleCopyTracking}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Copy tracking number"
              >
                {copiedTracking ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </span>

            <span>
              <span className="text-muted-foreground">Shipment #: </span>
              <span className="font-mono text-foreground">{shipment.shipmentNumber}</span>
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isFetching}
          className="shrink-0 self-start"
          aria-label="Refresh tracking"
          data-testid="refresh-tracking-button"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {/* Delivery Estimates & Timestamps (only displayed when provided by backend) */}
      {(shipment.estimatedDeliveryAt ||
        shipment.dispatchedAt ||
        shipment.deliveredAt) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {shipment.dispatchedAt && (
            <div className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-0.5">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-brand-indigo" />
                Dispatched At
              </span>
              <p className="font-semibold text-foreground" data-testid="shipment-dispatched-at">
                {formatDateTime(shipment.dispatchedAt)}
              </p>
            </div>
          )}

          {shipment.estimatedDeliveryAt && !shipment.deliveredAt && (
            <div className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-0.5">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-brand-cyan" />
                Estimated Delivery
              </span>
              <p
                className="font-semibold text-foreground"
                data-testid="shipment-estimated-delivery"
              >
                {formatDateTime(shipment.estimatedDeliveryAt)}
              </p>
            </div>
          )}

          {shipment.deliveredAt && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-0.5">
              <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5" />
                Delivered At
              </span>
              <p
                className="font-semibold text-emerald-950 dark:text-emerald-100"
                data-testid="shipment-delivered-at"
              >
                {formatDateTime(shipment.deliveredAt)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Exception / Cancelled / Unknown Alert */}
      {(statusMeta.isException || !statusMeta.isKnown) && (
        <div
          role="status"
          className={`rounded-xl border p-4 text-xs flex items-start gap-2.5 ${
            shipment.status === 'CANCELLED' || shipment.status === 'RETURNED'
              ? 'border-destructive/30 bg-destructive/10 text-destructive'
              : statusMeta.isException
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
              : 'border-border bg-muted/50 text-foreground'
          }`}
          data-testid="shipment-exception-banner"
        >
          {shipment.status === 'CANCELLED' ? (
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">{statusMeta.label}</p>
            <p className="opacity-90 leading-relaxed">{statusMeta.description}</p>
            {shipment.cancelReason && (
              <p className="font-medium pt-0.5" data-testid="shipment-cancel-reason">
                Reason: {shipment.cancelReason}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 6-Stage Milestone Stepper */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Delivery Progress
        </h3>
        <ol
          className="grid grid-cols-2 sm:grid-cols-6 gap-2.5"
          aria-label="Shipment milestones"
          data-testid="shipment-milestones"
        >
          {milestones.map((step) => {
            const isCompleted = step.state === 'completed';
            const isCurrent = step.state === 'current';
            return (
              <li
                key={step.status}
                className={`rounded-xl border p-2.5 text-center space-y-1.5 transition-colors ${
                  isCompleted
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    : isCurrent
                    ? 'border-brand-indigo bg-brand-indigo/10 text-brand-indigo dark:text-brand-cyan ring-1 ring-brand-indigo/30'
                    : 'border-border/60 bg-muted/20 text-muted-foreground'
                }`}
                aria-current={isCurrent ? 'step' : undefined}
                data-milestone-status={step.status}
                data-milestone-state={step.state}
              >
                <div className="flex justify-center">
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : isCurrent ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-indigo text-[10px] font-bold text-white">
                      {step.rank}
                    </span>
                  ) : (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]">
                      {step.rank}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold leading-tight">
                  {step.shortLabel}
                </p>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Chronological Event Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tracking Event History ({events.length})
          </h3>
        </div>

        {events.length === 0 ? (
          <p
            className="text-xs text-muted-foreground rounded-xl border border-border/60 bg-muted/20 p-4"
            data-testid="shipment-events-empty"
          >
            No carrier scan events have been recorded yet. Updates will appear here once the carrier scans your parcel.
          </p>
        ) : (
          <ol
            className="relative border-l-2 border-border ml-2.5 space-y-4 pl-5"
            data-testid="shipment-events-timeline"
          >
            {events.map((event) => {
              const evtMeta = getShipmentStatusMeta(event.status);
              const processingMeta =
                event.processingStatus && event.processingStatus !== 'PROCESSED'
                  ? PROCESSING_BADGE[event.processingStatus] ?? {
                      label: event.processingStatus,
                      className: 'border-border bg-muted text-muted-foreground',
                    }
                  : null;

              return (
                <li
                  key={event.id}
                  className="relative"
                  data-testid={`tracking-event-${event.id}`}
                >
                  <span
                    className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 rounded-full border-2 border-card ${
                      processingMeta
                        ? 'bg-muted-foreground/50'
                        : 'bg-brand-indigo dark:bg-brand-cyan'
                    }`}
                  />
                  <div className="rounded-xl border border-border/60 bg-card/60 p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[11px] py-0 ${evtMeta.badgeClassName}`}
                        >
                          {evtMeta.label}
                        </Badge>
                        {processingMeta && (
                          <Badge
                            variant="outline"
                            className={`text-[10px] py-0 ${processingMeta.className}`}
                          >
                            {processingMeta.label}
                          </Badge>
                        )}
                      </div>
                      <time className="text-[11px] font-mono text-muted-foreground">
                        {formatDateTime(event.eventTimestamp)}
                      </time>
                    </div>

                    {event.description && (
                      <p className="text-xs font-medium text-foreground">
                        {event.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      {event.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{event.location}</span>
                        </span>
                      )}
                      {event.carrier && <span>Carrier: {event.carrier}</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

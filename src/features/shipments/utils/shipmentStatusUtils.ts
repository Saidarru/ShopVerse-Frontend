import type { ShipmentTrackingEventResponse } from '../types/shipmentTypes';

export interface ShipmentMilestoneStep {
  status: string;
  label: string;
  shortLabel: string;
  rank: number;
}

export const FORWARD_SHIPMENT_STAGES: readonly ShipmentMilestoneStep[] = [
  { status: 'PENDING', label: 'Shipment Created', shortLabel: 'Created', rank: 1 },
  {
    status: 'READY_FOR_PICKUP',
    label: 'Ready for Pickup',
    shortLabel: 'Ready',
    rank: 2,
  },
  { status: 'PICKED_UP', label: 'Picked Up by Carrier', shortLabel: 'Picked Up', rank: 3 },
  { status: 'IN_TRANSIT', label: 'In Transit', shortLabel: 'In Transit', rank: 4 },
  {
    status: 'OUT_FOR_DELIVERY',
    label: 'Out for Delivery',
    shortLabel: 'Out for Delivery',
    rank: 5,
  },
  { status: 'DELIVERED', label: 'Delivered', shortLabel: 'Delivered', rank: 6 },
];

export const TERMINAL_SHIPMENT_STATUSES = new Set([
  'DELIVERED',
  'RETURNED',
  'CANCELLED',
]);

export const PRE_DISPATCH_SHIPMENT_STATUSES = new Set([
  'PENDING',
  'READY_FOR_PICKUP',
]);

export function isTerminalShipmentStatus(status?: string | null): boolean {
  if (!status) return false;
  return TERMINAL_SHIPMENT_STATUSES.has(status.toUpperCase());
}

/**
 * Returns true if the shipment has moved past pre-dispatch stages and therefore
 * blocks order cancellation in backend ShipmentServiceImpl.
 */
export function isShipmentBlockingCancellation(status?: string | null): boolean {
  if (!status) return false;
  const normalized = status.toUpperCase();
  return !PRE_DISPATCH_SHIPMENT_STATUSES.has(normalized) && normalized !== 'CANCELLED';
}

export interface ShipmentStatusMeta {
  label: string;
  badgeClassName: string;
  isTerminal: boolean;
  isException: boolean;
  isKnown: boolean;
  description: string;
}

const KNOWN_STATUS_META: Record<string, Omit<ShipmentStatusMeta, 'isKnown'>> = {
  PENDING: {
    label: 'Shipment Pending',
    badgeClassName: 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    isTerminal: false,
    isException: false,
    description: 'Fulfillment label created and awaiting warehouse handoff.',
  },
  READY_FOR_PICKUP: {
    label: 'Ready for Pickup',
    badgeClassName: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    isTerminal: false,
    isException: false,
    description: 'Package is packed and scheduled for carrier pickup.',
  },
  PICKED_UP: {
    label: 'Picked Up',
    badgeClassName: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    isTerminal: false,
    isException: false,
    description: 'Carrier has scanned and picked up the parcel.',
  },
  IN_TRANSIT: {
    label: 'In Transit',
    badgeClassName: 'border-brand-indigo/30 bg-brand-indigo/10 text-brand-indigo dark:text-brand-cyan',
    isTerminal: false,
    isException: false,
    description: 'Parcel is moving through the carrier network.',
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    badgeClassName: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    isTerminal: false,
    isException: false,
    description: 'Parcel is on the local delivery vehicle.',
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClassName: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    isTerminal: true,
    isException: false,
    description: 'Delivery completed at destination address.',
  },
  DELIVERY_FAILED: {
    label: 'Delivery Attempt Failed',
    badgeClassName: 'border-amber-500/40 bg-amber-500/15 text-amber-900 dark:text-amber-200',
    isTerminal: false,
    isException: true,
    description: 'Carrier reported an unsuccessful delivery attempt.',
  },
  RETURN_INITIATED: {
    label: 'Return Initiated',
    badgeClassName: 'border-orange-500/40 bg-orange-500/15 text-orange-800 dark:text-orange-200',
    isTerminal: false,
    isException: true,
    description: 'Shipment return to sender has started.',
  },
  RETURNED: {
    label: 'Returned to Sender',
    badgeClassName: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    isTerminal: true,
    isException: true,
    description: 'Parcel has been returned to the origin warehouse.',
  },
  CANCELLED: {
    label: 'Shipment Cancelled',
    badgeClassName: 'border-destructive/30 bg-destructive/10 text-destructive',
    isTerminal: true,
    isException: true,
    description: 'Shipment was cancelled prior to carrier dispatch.',
  },
};

export function getShipmentStatusMeta(status?: string | null): ShipmentStatusMeta {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const known = KNOWN_STATUS_META[normalized];
  if (known) {
    return { ...known, isKnown: true };
  }
  return {
    label: normalized.replace(/_/g, ' '),
    badgeClassName: 'border-border bg-muted text-muted-foreground',
    isTerminal: false,
    isException: false,
    isKnown: false,
    description: 'Status reported by logistics carrier.',
  };
}

export type MilestoneStepState = 'completed' | 'current' | 'upcoming' | 'inactive';

export interface ComputedMilestone extends ShipmentMilestoneStep {
  state: MilestoneStepState;
}

/**
 * Computes visual milestone step states without fabricating forward progress
 * for exception/return/cancelled or unknown statuses.
 */
export function computeShipmentMilestones(
  status: string,
  events: ShipmentTrackingEventResponse[] = []
): ComputedMilestone[] {
  const normalized = status.toUpperCase();
  const stageByStatus = new Map(
    FORWARD_SHIPMENT_STAGES.map((stage) => [stage.status, stage.rank])
  );
  const currentRank = stageByStatus.get(normalized);

  if (currentRank !== undefined) {
    return FORWARD_SHIPMENT_STAGES.map((stage) => {
      if (normalized === 'DELIVERED') {
        return { ...stage, state: 'completed' };
      }
      if (stage.rank < currentRank) {
        return { ...stage, state: 'completed' };
      }
      if (stage.rank === currentRank) {
        return { ...stage, state: 'current' };
      }
      return { ...stage, state: 'upcoming' };
    });
  }

  // Exception / Return / Cancelled / Unknown: infer only genuinely reached forward steps from PROCESSED events
  const reachedRanks = new Set<number>();
  for (const evt of events) {
    if (evt.processingStatus && evt.processingStatus !== 'PROCESSED') {
      continue;
    }
    const rank = stageByStatus.get((evt.status || '').toUpperCase());
    if (rank !== undefined) {
      reachedRanks.add(rank);
    }
  }
  const maxReachedRank = reachedRanks.size > 0 ? Math.max(...reachedRanks) : 0;

  return FORWARD_SHIPMENT_STAGES.map((stage) => ({
    ...stage,
    state: stage.rank <= maxReachedRank ? 'completed' : 'inactive',
  }));
}

import React from 'react';
import { Briefcase, Home, Lock, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { OrderAddressSnapshotDto } from '../types/orderTypes';

export interface OrderAddressSnapshotDisplayProps {
  title: string;
  snapshot?: OrderAddressSnapshotDto | null;
  fallbackText?: string | null;
  testId?: string;
}

const SNAPSHOT_LABEL_ICON: Record<string, React.ReactNode> = {
  HOME: <Home className="h-3 w-3" />,
  WORK: <Briefcase className="h-3 w-3" />,
  OTHER: <MapPin className="h-3 w-3" />,
};

/**
 * Renders an order's immutable checkout address snapshot so subsequent changes
 * or deletions in the customer's address book never alter historical order views.
 */
export const OrderAddressSnapshotDisplay: React.FC<
  OrderAddressSnapshotDisplayProps
> = ({ title, snapshot, fallbackText, testId }) => {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-foreground text-xs">{title}</span>
        {snapshot && (
          <div className="flex items-center gap-1.5">
            {snapshot.label && (
              <Badge variant="secondary" className="text-[10px] py-0 px-2 gap-1">
                {SNAPSHOT_LABEL_ICON[snapshot.label.toUpperCase()] ?? (
                  <MapPin className="h-3 w-3" />
                )}
                <span>{snapshot.label}</span>
              </Badge>
            )}
            <span
              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
              title="Locked snapshot captured at checkout"
            >
              <Lock className="h-2.5 w-2.5" />
              <span>Checkout Snapshot</span>
            </span>
          </div>
        )}
      </div>

      {snapshot ? (
        <div
          className="text-xs text-muted-foreground leading-relaxed space-y-0.5"
          data-testid={testId}
        >
          {snapshot.recipientName && (
            <p className="font-medium text-foreground">{snapshot.recipientName}</p>
          )}
          {snapshot.line1 && <p>{snapshot.line1}</p>}
          {snapshot.line2 && <p>{snapshot.line2}</p>}
          {(snapshot.city || snapshot.state || snapshot.postalCode) && (
            <p>
              {[snapshot.city, snapshot.state].filter(Boolean).join(', ')}{' '}
              {snapshot.postalCode}
            </p>
          )}
          {snapshot.countryCode && (
            <p className="font-mono text-[11px] uppercase">
              {snapshot.countryCode}
            </p>
          )}
          {snapshot.phone && <p>{snapshot.phone}</p>}
        </div>
      ) : (
        <p
          className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line"
          data-testid={testId}
        >
          {fallbackText || 'Not specified'}
        </p>
      )}
    </div>
  );
};

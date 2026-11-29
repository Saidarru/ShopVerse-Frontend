import React from 'react';
import { History, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import type { AdminAuditLogResponse } from '../types/adminOperationsTypes';
import { formatDateTime } from '../utils/adminFormatters';

export interface AdminAuditEventListProps {
  events: AdminAuditLogResponse[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  emptyMessage?: string;
}

export const AdminAuditEventList: React.FC<AdminAuditEventListProps> = ({
  events,
  isLoading,
  isError,
  errorMessage = 'Audit log history could not be loaded.',
  onRetry,
  emptyMessage = 'No audit log entries recorded for this record yet.',
}) => {
  if (isLoading) {
    return (
      <div className="space-y-3" aria-label="Loading audit history">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="rounded-lg border border-border p-3 space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-64" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
      >
        <span>{errorMessage}</span>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="bg-white h-7">
            <RefreshCw className="mr-1 h-3 w-3" />
            Retry
          </Button>
        )}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-4 py-5 text-xs text-muted-foreground">
        <History className="h-4 w-4 shrink-0" />
        <span>{emptyMessage}</span>
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {events.map((evt) => (
        <li
          key={evt.auditId}
          className="rounded-lg border border-border bg-slate-50/70 p-3.5 text-xs space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-semibold text-foreground">{evt.actionType}</span>
            <span className="text-muted-foreground">{formatDateTime(evt.createdAt)}</span>
          </div>
          <div className="text-muted-foreground">
            Actor: <span className="font-medium text-foreground">{evt.actorEmail || 'SYSTEM'}</span>
            {evt.correlationId && (
              <span className="ml-2 font-mono text-[11px]">corr={evt.correlationId}</span>
            )}
          </div>
          {(evt.beforeState || evt.afterState) && (
            <div className="font-mono text-[11px] bg-white border border-border rounded px-2.5 py-1.5 text-slate-700 break-all">
              {evt.beforeState ? `${evt.beforeState} -> ` : ''}
              {evt.afterState ?? ''}
            </div>
          )}
          {evt.reason && (
            <p className="text-slate-700">
              Reason: <span className="font-medium">{evt.reason}</span>
            </p>
          )}
        </li>
      ))}
    </ol>
  );
};

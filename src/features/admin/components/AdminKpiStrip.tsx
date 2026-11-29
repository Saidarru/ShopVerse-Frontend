import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

export interface AdminKpiItem {
  id: string;
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'indigo';
}

export interface AdminKpiStripProps {
  items: AdminKpiItem[];
  isLoading: boolean;
  isError: boolean;
  errorLabel?: string;
  onRetry?: () => void;
  columnsClassName?: string;
}

const VALUE_TONE_CLASSES: Record<NonNullable<AdminKpiItem['tone']>, string> = {
  default: 'text-foreground',
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-rose-700',
  indigo: 'text-indigo-700',
};

export const AdminKpiStrip: React.FC<AdminKpiStripProps> = ({
  items,
  isLoading,
  isError,
  errorLabel = 'Operational metrics unavailable.',
  onRetry,
  columnsClassName = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
}) => {
  if (isLoading) {
    return (
      <div className={cn('grid gap-3.5', columnsClassName)} aria-label="Loading metrics">
        {Array.from({ length: Math.max(items.length || 4, 3) }).map((_, index) => (
          <Card key={index} className="shadow-sm border-border bg-card">
            <CardContent className="p-4 space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
      >
        <div className="flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
          <span>{errorLabel}</span>
        </div>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="bg-white">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry metrics
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={cn('grid gap-3.5', columnsClassName)}>
      {items.map((item) => (
        <Card key={item.id} className="shadow-sm border-border bg-card">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <p
              className={cn(
                'mt-1.5 text-2xl font-bold tracking-tight',
                VALUE_TONE_CLASSES[item.tone ?? 'default']
              )}
            >
              {item.value}
            </p>
            {item.helper && (
              <p className="mt-1 text-xs text-muted-foreground leading-snug">{item.helper}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

import React from 'react';
import { Badge } from '@/components/ui/Badge';

export interface AdminPageHeaderProps {
  title: string;
  description: string;
  badgeText?: string;
  badgeVariant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'gradient';
  actions?: React.ReactNode;
}

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  description,
  badgeText,
  badgeVariant = 'outline',
  actions,
}) => {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            {title}
          </h1>
          {badgeText && (
            <Badge variant={badgeVariant} className="font-semibold">
              {badgeText}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
          {description}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

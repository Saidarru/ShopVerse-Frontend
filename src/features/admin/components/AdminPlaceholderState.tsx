import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ADMIN_ROUTES } from '@/routes';

export interface AdminPlaceholderStateProps {
  moduleTitle: string;
  targetMilestone: 'F8.4' | 'F8.5' | 'F8.6';
  summary: string;
  availableEndpoints: string[];
  plannedCapabilities: string[];
  primaryLink?: { label: string; to: string };
}

/**
 * Honest F8.3 workspace frame for domain views scheduled in F8.4–F8.6.
 * Displays real F8.2 backend endpoints and planned capabilities without fabricated sample data.
 */
export const AdminPlaceholderState: React.FC<AdminPlaceholderStateProps> = ({
  moduleTitle,
  targetMilestone,
  summary,
  availableEndpoints,
  plannedCapabilities,
  primaryLink,
}) => {
  return (
    <div className="space-y-6" data-testid="admin-placeholder-state">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl admin-accent-gradient text-white shadow-sm">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  {moduleTitle} Workspace Shell
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Routed and protected under F8.3; interactive workflows deliver in {targetMilestone}.
                </p>
              </div>
            </div>
            <Badge variant="outline" className="gap-1.5 font-semibold text-primary border-primary/30 bg-accent">
              <LockKeyhole className="h-3 w-3" aria-hidden="true" />
              <span>Scheduled: {targetMilestone}</span>
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <p className="text-sm text-foreground/85 leading-relaxed">{summary}</p>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-secondary/40 p-4 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                F8.2 Backend Contracts Verified
              </h2>
              <ul className="space-y-1.5">
                {availableEndpoints.map((endpoint) => (
                  <li
                    key={endpoint}
                    className="font-mono text-xs text-foreground bg-card px-2.5 py-1.5 rounded-lg border border-border/80 truncate"
                    title={endpoint}
                  >
                    {endpoint}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-secondary/40 p-4 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Planned {targetMilestone} Operator Capabilities
              </h2>
              <ul className="space-y-2 text-sm text-foreground/85">
                {plannedCapabilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/80">
            <Button asChild size="sm" variant="default">
              <Link to={ADMIN_ROUTES.DASHBOARD} className="inline-flex items-center gap-2">
                <span>Return to Overview</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {primaryLink && (
              <Button asChild size="sm" variant="outline">
                <Link to={primaryLink.to}>{primaryLink.label}</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

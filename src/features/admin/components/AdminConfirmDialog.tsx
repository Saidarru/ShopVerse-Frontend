import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';

export interface AdminConfirmReasonConfig {
  label: string;
  placeholder: string;
  required?: boolean;
  maxLength?: number;
  initialValue?: string;
}

export interface AdminConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  impactWarning?: string;
  confirmLabel: string;
  confirmVariant?: 'default' | 'destructive';
  isPending?: boolean;
  errorMessage?: string | null;
  reasonConfig?: AdminConfirmReasonConfig;
  onConfirm: (reason: string) => void | Promise<void>;
}

export const AdminConfirmDialog: React.FC<AdminConfirmDialogProps> = ({
  open,
  onOpenChange,
  title,
  description,
  impactWarning,
  confirmLabel,
  confirmVariant = 'default',
  isPending = false,
  errorMessage,
  reasonConfig,
  onConfirm,
}) => {
  const [reason, setReason] = useState(reasonConfig?.initialValue ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason(reasonConfig?.initialValue ?? '');
      setValidationError(null);
    }
  }, [open, reasonConfig?.initialValue]);

  const maxLength = reasonConfig?.maxLength ?? 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;

    const trimmed = reason.trim();
    if (reasonConfig?.required && trimmed.length === 0) {
      setValidationError(`${reasonConfig.label} is required.`);
      return;
    }
    if (trimmed.length > maxLength) {
      setValidationError(`Must not exceed ${maxLength} characters.`);
      return;
    }

    setValidationError(null);
    await onConfirm(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="admin-theme bg-white text-foreground border-border">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="text-muted-foreground">{description}</DialogDescription>
          </DialogHeader>

          {impactWarning && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{impactWarning}</span>
            </div>
          )}

          {reasonConfig && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-confirm-reason"
                  className="text-xs font-semibold uppercase tracking-wide text-foreground"
                >
                  {reasonConfig.label}
                  {reasonConfig.required && <span className="text-destructive ml-0.5">*</span>}
                </label>
                <span className="text-[11px] text-muted-foreground">
                  {reason.length}/{maxLength}
                </span>
              </div>
              <textarea
                id="admin-confirm-reason"
                rows={3}
                maxLength={maxLength}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder={reasonConfig.placeholder}
                disabled={isPending}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
              {validationError && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {validationError}
                </p>
              )}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
            >
              {errorMessage}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
              className="bg-white"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={confirmVariant}
              disabled={isPending}
            >
              {isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

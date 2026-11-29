import React, { useState } from 'react';
import { AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import type { OrderResponse } from '../types/orderTypes';
import { parseOrderError } from '../utils/orderErrors';

export interface CancelOrderDialogProps {
  order: OrderResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason?: string) => Promise<void> | void;
  isSubmitting?: boolean;
  error?: unknown | null;
}

export const CancelOrderDialog: React.FC<CancelOrderDialogProps> = ({
  order,
  open,
  onOpenChange,
  onConfirm,
  isSubmitting = false,
  error = null,
}) => {
  const [reason, setReason] = useState('');
  const parsedError = error ? parseOrderError(error) : null;
  const isConfirmed = order.status === 'CONFIRMED';

  const handleConfirmClick = async () => {
    await onConfirm(reason.trim() || undefined);
    setReason('');
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          setReason('');
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-[480px]" data-testid="cancel-order-dialog">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <DialogTitle>Cancel Order {order.orderNumber}?</DialogTitle>
          </div>
          <DialogDescription className="pt-1 space-y-2.5 text-xs leading-relaxed">
            <span className="block">
              {isConfirmed
                ? 'Cancelling this confirmed order will automatically release reserved inventory back to stock and schedule a refund for your completed payment.'
                : 'Cancelling this order will immediately release all inventory holds reserved for your items and cancel your awaiting payment.'}
            </span>
          </DialogDescription>
        </DialogHeader>

        {parsedError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2"
            data-testid="cancel-order-error"
          >
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{parsedError.message}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="cancel-order-reason"
            className="text-xs font-medium text-foreground"
          >
            Reason for cancellation{' '}
            <span className="text-muted-foreground font-normal">(Optional)</span>
          </label>
          <textarea
            id="cancel-order-reason"
            rows={3}
            maxLength={255}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Ordered incorrect size or found an alternative"
            className="w-full rounded-lg border border-slate-500 bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none rgb-border-focus"
          />
          <p className="text-[11px] text-muted-foreground text-right">
            {reason.length}/255
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Keep Order
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={isSubmitting}
            onClick={handleConfirmClick}
            data-testid="confirm-cancel-order-button"
          >
            Confirm Cancellation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

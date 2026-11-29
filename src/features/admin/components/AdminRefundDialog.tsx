import React, { useEffect, useState } from 'react';
import { Info, Loader2, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { createIdempotencyKey } from '@/features/checkout/utils/idempotency';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';
import { useAdminRefundPayment } from '../hooks/useAdminPayments';
import { parseAdminError } from '../utils/adminErrorParser';
import { formatAdminMoney } from '../utils/adminFormatters';
import { AdminStatusBadge } from './AdminStatusBadge';

export interface AdminRefundDialogProps {
  payment: PaymentResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefundResult?: (updated: PaymentResponse) => void;
}

export const AdminRefundDialog: React.FC<AdminRefundDialogProps> = ({
  payment,
  open,
  onOpenChange,
  onRefundResult,
}) => {
  const refundMutation = useAdminRefundPayment();

  const [amountInput, setAmountInput] = useState('');
  const [reason, setReason] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingOutcome, setPendingOutcome] = useState<PaymentResponse | null>(null);

  useEffect(() => {
    if (open && payment) {
      setAmountInput(String(payment.amount));
      setReason('');
      setIdempotencyKey(createIdempotencyKey());
      setValidationError(null);
      setServerError(null);
      setPendingOutcome(null);
      refundMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, payment?.paymentId]);

  if (!payment) return null;

  const isStatusEligible =
    payment.status === 'SUCCESS' ||
    payment.status === 'REFUND_FAILED' ||
    pendingOutcome?.status === 'REFUND_PENDING';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (refundMutation.isPending) return;

    setValidationError(null);
    setServerError(null);

    const trimmedAmount = amountInput.trim();
    let numericAmount: number | null = null;
    if (trimmedAmount.length > 0) {
      const parsed = Number(trimmedAmount);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setValidationError('Refund amount must be greater than zero.');
        return;
      }
      if (parsed > payment.amount) {
        setValidationError(
          `Refund amount cannot exceed original payment (${formatAdminMoney(payment.amount, payment.currency)}).`
        );
        return;
      }
      numericAmount = parsed;
    }

    try {
      const result = await refundMutation.mutateAsync({
        paymentId: payment.paymentId,
        idempotencyKey,
        payload: {
          amount: numericAmount,
          reason: reason.trim() || undefined,
        },
      });
      onRefundResult?.(result);

      if (result.status === 'REFUND_PENDING') {
        setPendingOutcome(result);
        return;
      }
      if (result.status === 'REFUND_FAILED') {
        setPendingOutcome(result);
        setServerError(
          result.failureReason || 'Payment provider declined refund. Check failure reason before retrying.'
        );
        return;
      }

      onOpenChange(false);
    } catch (err) {
      setServerError(parseAdminError(err, 'Refund submission failed.').message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !refundMutation.isPending && onOpenChange(next)}>
      <DialogContent className="admin-theme bg-white text-foreground border-border sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Issue Idempotent Refund
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Payment <span className="font-mono">{payment.paymentId}</span> · Order{' '}
              <span className="font-mono">{payment.orderNumber}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-slate-50/80 p-3 text-xs">
            <div>
              <span className="text-muted-foreground block">Captured Amount</span>
              <span className="text-base font-bold text-foreground">
                {formatAdminMoney(payment.amount, payment.currency)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Current Status</span>
              <div className="mt-1">
                <AdminStatusBadge
                  domain="paymentStatus"
                  value={pendingOutcome?.status ?? payment.status}
                />
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-2 border-t border-border pt-2">
              <div className="min-w-0">
                <span className="text-muted-foreground block">Locked Idempotency-Key</span>
                <span
                  data-testid="refund-idempotency-key"
                  className="font-mono text-[11px] text-foreground break-all"
                >
                  {idempotencyKey}
                </span>
              </div>
              {payment.status === 'REFUND_FAILED' && !pendingOutcome && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] bg-white shrink-0"
                  disabled={refundMutation.isPending}
                  onClick={() => setIdempotencyKey(createIdempotencyKey())}
                >
                  <RefreshCw className="mr-1 h-3 w-3" />
                  New key
                </Button>
              )}
            </div>
          </div>

          {!isStatusEligible && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900"
            >
              Only payments in <strong>SUCCESS</strong> or <strong>REFUND_FAILED</strong> status can
              be refunded (current: {payment.status}).
            </div>
          )}

          {pendingOutcome?.status === 'REFUND_PENDING' && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2.5 text-xs text-sky-950"
            >
              <Info className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                Provider returned <strong>REFUND_PENDING</strong>. Retrying with this preserved
                Idempotency-Key safely replays status without creating a duplicate refund charge.
              </span>
            </div>
          )}

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="refund-amount" className="text-xs font-semibold text-foreground">
                Refund Amount ({payment.currency})
              </label>
              <Input
                id="refund-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={payment.amount}
                disabled={refundMutation.isPending || !isStatusEligible || Boolean(pendingOutcome)}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (validationError) setValidationError(null);
                  setIdempotencyKey(createIdempotencyKey());
                }}
                className="border-slate-300 bg-white"
              />
              <p className="text-[11px] text-muted-foreground">
                Leave at full amount or enter a partial amount up to{' '}
                {formatAdminMoney(payment.amount, payment.currency)}. Confirmed refunds mark the
                payment record REFUNDED.
              </p>
              {validationError && (
                <p role="alert" className="text-xs text-destructive font-medium">
                  {validationError}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="refund-reason" className="text-xs font-semibold text-foreground">
                Audit Reason
              </label>
              <textarea
                id="refund-reason"
                rows={3}
                maxLength={500}
                placeholder="Customer cancellation, damaged delivery, or duplicate billing..."
                disabled={refundMutation.isPending || !isStatusEligible || Boolean(pendingOutcome)}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span>
              Protected by Payment Service <code className="font-mono">Idempotency-Key</code>{' '}
              header enforcement.
            </span>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
            >
              {serverError}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={refundMutation.isPending}
              onClick={() => onOpenChange(false)}
              className="bg-white"
            >
              Close
            </Button>
            {isStatusEligible && (
              <Button
                type="submit"
                variant="destructive"
                disabled={refundMutation.isPending}
              >
                {refundMutation.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                {pendingOutcome?.status === 'REFUND_PENDING'
                  ? 'Re-check Pending Refund'
                  : 'Submit Refund'}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

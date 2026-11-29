import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Boxes, Loader2 } from 'lucide-react';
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
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';
import { useAdminAdjustProductStock } from '../hooks/useAdminProducts';
import {
  adminStockAdjustmentSchema,
  type AdminStockAdjustmentFormValues,
} from '../schemas/adminProductSchemas';
import { parseAdminError } from '../utils/adminErrorParser';

export interface AdminStockAdjustmentDialogProps {
  product: ProductResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRESET_DELTAS = [-5, -1, 10, 25, 100];

export const AdminStockAdjustmentDialog: React.FC<AdminStockAdjustmentDialogProps> = ({
  product,
  open,
  onOpenChange,
}) => {
  const adjustStock = useAdminAdjustProductStock();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AdminStockAdjustmentFormValues>({
    resolver: zodResolver(adminStockAdjustmentSchema),
    defaultValues: { delta: 10, reason: '' },
  });

  useEffect(() => {
    if (open) {
      reset({ delta: 10, reason: '' });
      setServerError(null);
      adjustStock.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?.id, reset]);

  const rawDelta = watch('delta');
  const parsedDelta = Number(rawDelta);
  const currentStock = product?.stockQuantity ?? 0;
  const projectedStock =
    Number.isFinite(parsedDelta) && Number.isInteger(parsedDelta)
      ? currentStock + parsedDelta
      : null;
  const wouldGoNegative = projectedStock !== null && projectedStock < 0;

  const onSubmit = async (values: AdminStockAdjustmentFormValues) => {
    if (!product) return;
    if (product.stockQuantity + values.delta < 0) {
      setError('delta', {
        type: 'manual',
        message: `Adjustment would reduce stock below zero (${product.stockQuantity + values.delta}).`,
      });
      return;
    }

    setServerError(null);
    try {
      await adjustStock.mutateAsync({
        productId: product.id,
        payload: { delta: values.delta, reason: values.reason },
      });
      onOpenChange(false);
    } catch (err) {
      const parsed = parseAdminError(err, 'Could not adjust stock quantity.');
      setServerError(parsed.message);
      for (const [field, msg] of Object.entries(parsed.fieldErrors)) {
        if (field === 'delta' || field === 'reason') {
          setError(field, { type: 'server', message: msg });
        }
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !adjustStock.isPending && onOpenChange(next)}>
      <DialogContent className="admin-theme bg-white text-foreground border-border sm:max-w-md">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Boxes className="h-5 w-5 text-primary" />
              Atomic Stock Adjustment
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {product ? `${product.name} (${product.sku})` : 'Adjust inventory using an audited delta.'}
            </DialogDescription>
          </DialogHeader>

          {product && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-slate-50/80 p-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Current On-Hand Stock</span>
                <span className="text-lg font-bold text-foreground">{currentStock}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Projected Stock</span>
                <span
                  className={
                    wouldGoNegative
                      ? 'text-lg font-bold text-rose-700'
                      : 'text-lg font-bold text-indigo-700'
                  }
                >
                  {projectedStock !== null ? projectedStock : '—'}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5" aria-label="Quick stock adjustment deltas">
              {PRESET_DELTAS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs bg-white"
                  disabled={adjustStock.isPending}
                  onClick={() => setValue('delta', preset, { shouldValidate: true })}
                >
                  {preset > 0 ? `+${preset}` : preset}
                </Button>
              ))}
            </div>

            <div className="space-y-1">
              <label htmlFor="stock-adjust-delta" className="text-xs font-semibold text-foreground">
                Quantity Delta (positive to add, negative to deduct)
              </label>
              <Input
                id="stock-adjust-delta"
                type="number"
                step={1}
                disabled={adjustStock.isPending}
                error={errors.delta?.message}
                className="border-slate-300 bg-white"
                {...register('delta')}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="stock-adjust-reason" className="text-xs font-semibold text-foreground">
                Audit Reason <span className="text-destructive">*</span>
              </label>
              <textarea
                id="stock-adjust-reason"
                rows={3}
                maxLength={500}
                placeholder="Warehouse cycle count, inbound restock batch, or damaged unit write-off..."
                disabled={adjustStock.isPending}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                {...register('reason')}
              />
              {errors.reason?.message && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.reason.message}
                </p>
              )}
            </div>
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
              disabled={adjustStock.isPending}
              onClick={() => onOpenChange(false)}
              className="bg-white"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={adjustStock.isPending || wouldGoNegative}>
              {adjustStock.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Apply Stock Delta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

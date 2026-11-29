import React from 'react';
import { ShieldCheck, Clock, Lock } from 'lucide-react';
import { formatProductPrice } from '@/features/catalog/utils/productImageResolver';

export interface CheckoutSummaryCardProps {
  totalItems: number;
  subtotal: number;
  currency?: string;
  className?: string;
}

export const CheckoutSummaryCard: React.FC<CheckoutSummaryCardProps> = ({
  totalItems,
  subtotal,
  currency = 'USD',
  className = '',
}) => {
  const grandTotal = subtotal;

  return (
    <div
      className={`rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5 ${className}`}
      data-testid="checkout-summary-card"
    >
      <div className="flex items-center justify-between pb-3 border-b border-border/60">
        <h2 className="text-base font-semibold text-foreground">Order Summary</h2>
        <span className="text-xs text-muted-foreground font-medium">
          {totalItems} item{totalItems !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Items Subtotal</span>
          <span className="font-medium text-foreground">
            {formatProductPrice(subtotal)}
          </span>
        </div>

        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Authoritative Item Pricing</span>
          <span className="font-medium text-foreground">Validated</span>
        </div>

        <div className="pt-3 border-t border-border flex justify-between items-baseline">
          <div>
            <span className="text-base font-bold text-foreground">Total Due</span>
            <span className="block text-[11px] text-muted-foreground">
              Currency: {currency}
            </span>
          </div>
          <span
            className="text-xl font-extrabold text-foreground"
            data-testid="checkout-grand-total"
          >
            {formatProductPrice(grandTotal)}
          </span>
        </div>
      </div>

      {/* Payment Deadline Policy Advisory */}
      <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
        <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-amber-900 dark:text-amber-200">
            5-Minute Stock Reservation
          </p>
          <p className="text-[11px] leading-relaxed">
            Placing this order validates live prices and initiates a 5-minute inventory
            reservation while you finalize payment.
          </p>
        </div>
      </div>

      {/* Trust Badges */}
      <div className="pt-2 border-t border-border/60 space-y-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-brand-indigo" />
          <span>Idempotent 256-bit encrypted checkout</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Authoritative Gateway inventory pre-validation</span>
        </div>
      </div>
    </div>
  );
};

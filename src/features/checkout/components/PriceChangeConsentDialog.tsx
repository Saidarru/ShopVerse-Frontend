import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Loader2,
  XCircle,
  HelpCircle,
  Info,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatProductPrice } from '@/features/catalog/utils/productImageResolver';
import type {
  PricingConflictDetail,
  PricingChangeType,
} from '../types/checkoutTypes';

export interface PriceChangeConsentDialogProps {
  isOpen: boolean;
  pricingConflict: PricingConflictDetail | null;
  isSubmitting?: boolean;
  isAccepting?: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export const PriceChangeConsentDialog: React.FC<PriceChangeConsentDialogProps> = ({
  isOpen,
  pricingConflict,
  isSubmitting = false,
  isAccepting = false,
  onAccept,
  onCancel,
}) => {
  const acceptingState = isSubmitting || isAccepting;
  if (!pricingConflict) {
    return null;
  }

  const {
    expectedTotalAmount,
    actualTotalAmount,
    currency,
    changedItems,
    errorCode,
  } = pricingConflict;

  const priceDiff = actualTotalAmount - expectedTotalAmount;
  const isPriceIncrease = priceDiff > 0.001;
  const isPriceDecrease = priceDiff < -0.001;
  const isNetZero = !isPriceIncrease && !isPriceDecrease;
  const isCurrencyMismatch = errorCode === 'CURRENCY_MISMATCH';

  const renderChangeTypeBadge = (type: PricingChangeType) => {
    switch (type) {
      case 'PRICE_INCREASED':
        return (
          <Badge
            variant="destructive"
            className="text-[11px] font-semibold flex items-center gap-1 bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30"
            data-testid="badge-price-increased"
          >
            <TrendingUp className="h-3 w-3" />
            Price Increased
          </Badge>
        );
      case 'PRICE_DECREASED':
        return (
          <Badge
            variant="outline"
            className="text-[11px] font-semibold flex items-center gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
            data-testid="badge-price-decreased"
          >
            <TrendingDown className="h-3 w-3" />
            Price Decreased
          </Badge>
        );
      case 'QUANTITY_MISMATCH':
        return (
          <Badge
            variant="outline"
            className="text-[11px] font-semibold flex items-center gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
            data-testid="badge-quantity-mismatch"
          >
            <AlertCircle className="h-3 w-3" />
            Quantity Changed
          </Badge>
        );
      case 'ITEM_MISSING':
        return (
          <Badge
            variant="destructive"
            className="text-[11px] font-semibold flex items-center gap-1"
            data-testid="badge-item-missing"
          >
            <XCircle className="h-3 w-3" />
            Item Missing
          </Badge>
        );
      case 'ITEM_UNEXPECTED':
        return (
          <Badge
            variant="outline"
            className="text-[11px] font-semibold flex items-center gap-1 bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30"
            data-testid="badge-item-unexpected"
          >
            <HelpCircle className="h-3 w-3" />
            Item Added
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !acceptingState) {
          onCancel();
        }
      }}
    >
      <DialogContent
        className="sm:max-w-xl md:max-w-2xl max-h-[90vh] overflow-y-auto"
        data-testid="price-change-dialog"
      >
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-bold">
              {isCurrencyMismatch ? 'Currency Verification' : 'Review Updated Prices'}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {isCurrencyMismatch
              ? `Your checkout review requested currency "${currency}". All ShopVerse orders settle strictly in USD.`
              : 'Catalogue prices for items in your cart changed after you reviewed them. Please review the updated prices and total below before confirming your order.'}
          </DialogDescription>
        </DialogHeader>

        {/* Price Decrease Celebratory Banner */}
        {isPriceDecrease && (
          <div
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-200"
            data-testid="price-decrease-alert"
          >
            <TrendingDown className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-900 dark:text-emerald-100">
                Good news! Items in your cart have decreased in price.
              </p>
              <p className="mt-0.5 leading-relaxed text-emerald-700 dark:text-emerald-300">
                Your total is now lower than previously calculated. You can confirm your order with these savings.
              </p>
            </div>
          </div>
        )}

        {/* Currency Mismatch Alert Banner */}
        {isCurrencyMismatch && (
          <div
            className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200"
            data-testid="currency-mismatch-alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900 dark:text-amber-100">
                Currency Verification
              </p>
              <p className="mt-0.5 leading-relaxed text-amber-700 dark:text-amber-300">
                Cart currency differs from store currency. All orders must be finalized and charged in USD.
              </p>
            </div>
          </div>
        )}

        {/* Informational Callout */}
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 flex items-start gap-2.5 text-xs text-sky-900 dark:text-sky-200">
          <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="font-semibold">No payment has been charged.</strong> You can review the new prices and place your order with the updated total, or cancel checkout to modify your cart.
          </p>
        </div>

        {/* Total Summary Comparison Card */}
        <div
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4 shadow-sm"
          data-testid="price-comparison-summary"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center sm:text-left items-center">
            {/* Previous Total */}
            <div className="space-y-0.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
                Previously Reviewed
              </span>
              <p
                className="text-base sm:text-lg font-mono font-medium text-muted-foreground line-through decoration-muted-foreground/60"
                data-testid="reviewed-total-amount"
              >
                {formatProductPrice(expectedTotalAmount)}
              </p>
            </div>

            {/* Current Total */}
            <div className="space-y-0.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-foreground">
                Current Total
              </span>
              <p
                className="text-lg sm:text-xl font-mono font-extrabold text-foreground"
                data-testid="authoritative-total-amount"
              >
                {formatProductPrice(actualTotalAmount)}
              </p>
            </div>

            {/* Difference / Indicator */}
            <div className="col-span-2 sm:col-span-1 flex flex-col justify-center items-center sm:items-end">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground mb-1">
                Difference
              </span>
              {isPriceIncrease && (
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                  data-testid="price-diff-increase"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>+{formatProductPrice(priceDiff)}</span>
                </div>
              )}
              {isPriceDecrease && (
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                  data-testid="price-diff-decrease"
                >
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>-{formatProductPrice(Math.abs(priceDiff))}</span>
                </div>
              )}
              {isNetZero && (
                <div
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-indigo-500/10 text-brand-indigo border border-indigo-500/30"
                  data-testid="price-diff-netzero"
                >
                  <span>$0.00 (Rebalanced)</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Changed Line Items List */}
        {changedItems && changedItems.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Changed Item Details ({changedItems.length})
            </h4>

            <div
              className="divide-y divide-border/60 rounded-2xl border border-border bg-card overflow-hidden"
              data-testid="changed-items-list"
            >
              {changedItems.map((item) => (
                <div
                  key={item.productId}
                  className="p-3.5 sm:p-4 space-y-2 hover:bg-muted/20 transition-colors"
                  data-testid={`changed-item-${item.productId}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        {item.productName || `Product #${item.productId}`}
                      </span>
                      <span className="block text-[11px] text-muted-foreground font-mono">
                        Product ID: {item.productId} • Qty: {item.expectedQuantity || item.requestedQuantity}
                      </span>
                    </div>
                    <div>{renderChangeTypeBadge(item.changeType)}</div>
                  </div>

                  {/* Unit and Line Totals Comparison */}
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/40">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Unit Price:
                      </span>
                      <span className="font-mono text-muted-foreground line-through mr-2">
                        {item.expectedUnitPrice !== null
                          ? formatProductPrice(item.expectedUnitPrice)
                          : '—'}
                      </span>
                      <span className="font-mono font-semibold text-foreground">
                        {item.actualUnitPrice !== null
                          ? formatProductPrice(item.actualUnitPrice)
                          : '—'}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-muted-foreground block">
                        Line Total:
                      </span>
                      <span className="font-mono text-muted-foreground line-through mr-2">
                        {formatProductPrice(item.expectedLineTotal)}
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {formatProductPrice(item.actualLineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={acceptingState}
            className="w-full sm:w-auto"
            data-testid="cancel-price-change-button"
          >
            Cancel Checkout
          </Button>

          <Button
            type="button"
            onClick={onAccept}
            disabled={acceptingState}
            className="w-full sm:w-auto bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90 shadow-sm"
            data-testid="accept-price-change-button"
          >
            {acceptingState ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating Checkout...
              </>
            ) : (
              <>Review & Accept Updated Prices ({formatProductPrice(actualTotalAmount)})</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  MapPin,
  Building2,
  Edit3,
  ArrowLeft,
  AlertTriangle,
  Loader2,
  Lock,
  ShoppingCart,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { parseCheckoutError } from '../utils/checkoutErrors';
import { ROUTES } from '@/routes';
import type { CartResponse, CartItemResponse } from '@/features/cart/types/cartTypes';

export interface ReviewStepProps {
  cart: CartResponse;
  shippingAddress: string;
  billingAddress: string;
  hasUnavailableItems: boolean;
  unavailableItems: CartItemResponse[];
  onEditAddress: () => void;
  onPlaceOrder: () => void;
  isSubmitting: boolean;
  error: unknown | null;
  onModifyCart?: () => void;
  isBuyNow?: boolean;
}

export const ReviewStep: React.FC<ReviewStepProps> = ({
  cart,
  shippingAddress,
  billingAddress,
  hasUnavailableItems,
  unavailableItems,
  onEditAddress,
  onPlaceOrder,
  isSubmitting,
  error,
  onModifyCart,
  isBuyNow = false,
}) => {
  const parsedError = error ? parseCheckoutError(error) : null;
  const isBlocked = hasUnavailableItems || cart.items.length === 0;

  return (
    <div className="space-y-6" data-testid="review-step" data-buy-now={isBuyNow}>
      {/* 1. Unavailable Items Blocker Banner */}
      {hasUnavailableItems && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-destructive space-y-3"
          data-testid="unavailable-items-banner"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">
                Checkout Blocked: Unavailable Items Detected
              </h3>
              <p className="text-xs leading-relaxed text-destructive/90">
                Your cart contains {unavailableItems.length} item{unavailableItems.length !== 1 ? 's' : ''}{' '}
                that are out of stock or no longer available. In accordance with strict inventory consistency
                rules, order submission is blocked until these items are removed.
              </p>
            </div>
          </div>
          <div className="pl-8 pt-1">
            {/* Old link navigation commented out per guidelines */}
            {/* <Link
              to={ROUTES.CART}
              className="inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-destructive-foreground bg-destructive hover:bg-destructive/90 transition-colors"
            >
              Return to Cart to Remove Unavailable Items
            </Link> */}
            {onModifyCart ? (
              <button
                type="button"
                onClick={onModifyCart}
                className="inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-destructive-foreground bg-destructive hover:bg-destructive/90 transition-colors select-none"
                data-testid="return-to-cart-unavailable-button"
              >
                Open Cart Drawer to Remove Unavailable Items
              </button>
            ) : (
              <Link
                to={ROUTES.CART}
                className="inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-destructive-foreground bg-destructive hover:bg-destructive/90 transition-colors"
                data-testid="return-to-cart-unavailable-button"
              >
                Return to Cart to Remove Unavailable Items
              </Link>
            )}
          </div>
        </div>
      )}

      {/* 2. Submission Error Alert */}
      {parsedError && !parsedError.isPricingConflict && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-3"
          data-testid="checkout-error-banner"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <div className="space-y-1.5 flex-1">
            <p className="font-semibold text-rose-900 dark:text-rose-100">
              Order Placement Failed
            </p>
            <p className="leading-relaxed">{parsedError.message}</p>
            {parsedError.isInsufficientStock && (
              <div className="pt-2 flex items-center gap-2">
                {/* Old direct Link navigation */}
                {/* <Button
                  asChild
                  size="sm"
                  variant="destructive"
                  className="h-8 text-xs font-semibold gap-1.5 shadow-sm"
                  data-testid="return-to-cart-stock-button"
                >
                  <Link to={ROUTES.CART}>
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>Return to Cart to Update Quantity</span>
                  </Link>
                </Button> */}
                {onModifyCart ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={onModifyCart}
                    className="h-8 text-xs font-semibold gap-1.5 shadow-sm select-none"
                    data-testid="return-to-cart-stock-button"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>Open Cart to Update Quantity</span>
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    variant="destructive"
                    className="h-8 text-xs font-semibold gap-1.5 shadow-sm"
                    data-testid="return-to-cart-stock-button"
                  >
                    <Link to={ROUTES.CART}>
                      <ShoppingCart className="h-3.5 w-3.5" />
                      <span>Return to Cart to Update Quantity</span>
                    </Link>
                  </Button>
                )}
              </div>
            )}
            {(parsedError.isAddressNotFound || parsedError.isUserServiceUnavailable) && (
              <div className="pt-1.5 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onEditAddress}
                  className="h-7 text-xs border-rose-500/40 text-rose-900 dark:text-rose-100 hover:bg-rose-500/15"
                  data-testid="address-recovery-button"
                >
                  {parsedError.isAddressNotFound
                    ? 'Choose Another Address'
                    : 'Enter Manual Address'}
                </Button>
                {parsedError.isUserServiceUnavailable && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onPlaceOrder}
                    disabled={isSubmitting}
                    className="h-7 text-xs border-rose-500/40 text-rose-900 dark:text-rose-100 hover:bg-rose-500/15"
                    data-testid="retry-checkout-order-button"
                  >
                    Retry Checkout
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Address Review Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Shipping Address Review */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-indigo" />
              <h3 className="text-sm font-semibold text-foreground">Delivery Address</h3>
            </div>
            <button
              type="button"
              onClick={onEditAddress}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-indigo dark:text-brand-cyan hover:underline disabled:opacity-50"
              aria-label="Edit shipping address"
            >
              <Edit3 className="h-3 w-3" />
              Edit
            </button>
          </div>
          <p
            className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed"
            data-testid="review-shipping-address"
          >
            {shippingAddress}
          </p>
        </div>

        {/* Billing Address Review */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-brand-cyan" />
              <h3 className="text-sm font-semibold text-foreground">Billing Address</h3>
            </div>
            <button
              type="button"
              onClick={onEditAddress}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-indigo dark:text-brand-cyan hover:underline disabled:opacity-50"
              aria-label="Edit billing address"
            >
              <Edit3 className="h-3 w-3" />
              Edit
            </button>
          </div>
          <p
            className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed"
            data-testid="review-billing-address"
          >
            {billingAddress}
          </p>
        </div>
      </div>

      {/* 4. Cart Items Review Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="p-5 border-b border-border/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Order Items</h3>
            <p className="text-xs text-muted-foreground">
              {cart.items.length} line item{cart.items.length !== 1 ? 's' : ''} to be reserved
            </p>
          </div>
          {/* Old link navigation commented out to support side cart drawer */}
          {/* <Link
            to={ROUTES.CART}
            className="text-xs font-medium text-brand-indigo dark:text-brand-cyan hover:underline"
          >
            Modify in Cart
          </Link> */}
          {onModifyCart ? (
            <button
              type="button"
              onClick={onModifyCart}
              className="text-xs font-medium text-brand-indigo dark:text-brand-cyan hover:underline select-none"
              data-testid="modify-cart-button"
            >
              Modify Cart
            </button>
          ) : (
            <Link
              to={ROUTES.CART}
              className="text-xs font-medium text-brand-indigo dark:text-brand-cyan hover:underline"
              data-testid="modify-cart-button"
            >
              Modify in Cart
            </Link>
          )}
        </div>

        {cart.items.length === 0 ? (
          <div className="p-8 text-center space-y-3" data-testid="review-empty-cart-message">
            <p className="text-sm text-muted-foreground">Your cart is currently empty.</p>
            {onModifyCart && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onModifyCart}
                className="select-none"
                data-testid="empty-review-open-cart-button"
              >
                Open Cart Drawer
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {cart.items.map((item) => (
              <div
                key={item.productId}
                className="p-4 sm:p-5 flex items-center gap-4 transition-colors hover:bg-muted/30"
                data-testid={`review-item-${item.productId}`}
              >
                {/* Product Thumbnail Placeholder */}
                <div className="h-16 w-16 shrink-0 rounded-xl bg-muted/60 flex items-center justify-center p-2 border border-border/40 overflow-hidden">
                  <img
                    src={getCategorySvgPlaceholder('General', item.productName ?? undefined)}
                    alt={item.productName ?? 'Cart item visual'}
                    className="h-full w-full object-contain"
                  />
                </div>

                {/* Item Info */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-foreground truncate">
                      {item.productName}
                    </h4>
                    {!item.available && (
                      <Badge variant="destructive" className="text-[10px] py-0 px-1.5">
                        Unavailable
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span>SKU: {item.sku}</span>
                    <span>Qty: {item.quantity}</span>
                    <span>Unit: {formatProductPrice(item.unitPrice)}</span>
                  </div>
                </div>

                {/* Line Total */}
                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-foreground">
                    {formatProductPrice(item.lineTotal)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Navigation & Order Submission Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onEditAddress}
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Address
        </Button>

        <Button
          type="button"
          onClick={onPlaceOrder}
          disabled={isBlocked || isSubmitting}
          className="w-full sm:w-auto min-w-[200px] bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90 transition-opacity"
          data-testid="place-order-button"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Coordinating Saga...
            </>
          ) : (
            <>
              <Lock className="mr-2 h-4 w-4" />
              Place Order ({formatProductPrice(cart.subtotal)})
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

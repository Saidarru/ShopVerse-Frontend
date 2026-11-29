import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useCart } from '@/features/cart/hooks/useCart';
import { useUpdateCartItem } from '@/features/cart/hooks/useUpdateCartItem';
import { useRemoveCartItem } from '@/features/cart/hooks/useRemoveCartItem';
import { useClearCart } from '@/features/cart/hooks/useClearCart';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';
import type { CartItemResponse } from '@/features/cart/types/cartTypes';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { cart, isLoading, isEmpty, totalItems, subtotal, hasUnavailableItems } = useCart();

  const updateMutation = useUpdateCartItem({ showToast: false });
  const removeMutation = useRemoveCartItem();
  const clearMutation = useClearCart();

  const [confirmClear, setConfirmClear] = useState(false);

  const handleQuantityChange = (productId: number, currentQty: number, delta: number) => {
    const newQty = currentQty + delta;
    if (newQty < 1) return;
    updateMutation.mutate({ productId, quantity: newQty });
  };

  const handleRemove = (productId: number) => {
    removeMutation.mutate(productId);
  };

  const handleClear = () => {
    clearMutation.mutate(undefined, {
      onSuccess: () => {
        setConfirmClear(false);
      },
    });
  };

  const handleCheckout = () => {
    navigate(ROUTES.CHECKOUT.ROOT, { state: { returnFromCart: true } });
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-7xl">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link to={ROUTES.CATALOG.ROOT} className="hover:text-foreground transition-colors">
          Products
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-semibold text-foreground" aria-current="page">
          Shopping Cart
        </span>
      </nav>

      {/* Page Header */}
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Shopping Cart
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Authoritative inventory pre-validation directly connected to Spring Cloud Gateway.
          </p>
        </div>
        {!isEmpty && !isLoading && (
          <Badge variant="cyan" className="self-start text-xs font-semibold px-3 py-1">
            {totalItems} active item{totalItems > 1 ? 's' : ''}
          </Badge>
        )}
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" data-testid="cart-page-skeleton">
          <div className="lg:col-span-8 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 p-4 border border-border rounded-2xl bg-card">
                <Skeleton className="h-24 w-24 rounded-xl flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-1/4" />
                  <div className="pt-4 flex justify-between items-center">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      ) : isEmpty ? (
        /* Empty Cart State */
        <div
          className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 bg-card/40 py-16 px-4 text-center"
          data-testid="cart-page-empty"
        >
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted text-muted-foreground shadow-inner">
            <ShoppingBag className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="mt-6 text-xl font-bold text-foreground">Your Shopping Cart is Empty</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Explore our curated catalog to find mechanical keyboards, high-fidelity audio, displays,
            and tech accessories.
          </p>
          <div className="mt-6">
            <Button
              variant="gradient"
              asChild
              className="rounded-xl px-6"
              data-testid="empty-cart-explore-btn"
            >
              <Link to={ROUTES.CATALOG.ROOT}>Explore Products</Link>
            </Button>
          </div>
        </div>
      ) : (
        /* Populated Cart Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" data-testid="cart-page-content">
          {/* Main Left Column: Cart Items */}
          <div className="lg:col-span-8 space-y-6">
            {/* Unavailable Items Global Warning Banner */}
            {hasUnavailableItems && (
              <div
                className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-destructive flex items-start gap-3 shadow-sm"
                data-testid="cart-page-unavailable-banner"
              >
                <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-sm">Unavailable Items in Your Cart</h3>
                  <p className="mt-1 text-xs text-destructive/90 leading-relaxed">
                    Some items in your cart are currently discontinued or out of stock in our
                    catalogue. Unavailable items are explicitly excluded from your subtotal and
                    cannot be purchased. Please remove them to proceed with checkout.
                  </p>
                </div>
              </div>
            )}

            {/* Line Items Container */}
            <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden divide-y divide-border/60">
              {cart?.items.map((item) => (
                <CartPageItemRow
                  key={item.id ?? item.productId}
                  item={item}
                  onQuantityChange={(delta) =>
                    handleQuantityChange(item.productId, item.quantity, delta)
                  }
                  onRemove={() => handleRemove(item.productId)}
                  isUpdating={updateMutation.isPending}
                  isRemoving={removeMutation.isPending}
                />
              ))}
            </div>

            {/* Action Bar Below Items */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <Button variant="outline" asChild className="w-full sm:w-auto rounded-xl">
                <Link to={ROUTES.CATALOG.ROOT} className="flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 rotate-180" />
                  <span>Continue Shopping</span>
                </Link>
              </Button>

              {confirmClear ? (
                <div className="flex items-center gap-2 w-full sm:w-auto bg-destructive/10 border border-destructive/20 p-2 rounded-xl">
                  <span className="text-xs text-destructive font-medium px-1">
                    Clear all items?
                  </span>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleClear}
                    disabled={clearMutation.isPending}
                    data-testid="page-confirm-clear-btn"
                  >
                    Yes, Clear
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => setConfirmClear(true)}
                  className="w-full sm:w-auto text-muted-foreground hover:text-destructive rounded-xl"
                  data-testid="page-clear-cart-trigger"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  <span>Clear Shopping Cart</span>
                </Button>
              )}
            </div>
          </div>

          {/* Sticky Right Column: Order Summary */}
          <div className="lg:col-span-4 sticky top-24 space-y-4">
            <Card className="rounded-2xl shadow-sm border-border bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Subtotal */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Authoritative Subtotal</span>
                  <span
                    className="font-bold text-foreground text-base"
                    data-testid="cart-page-subtotal"
                  >
                    {formatProductPrice(subtotal)}
                  </span>
                </div>

                {/* Items Count */}
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span>Purchasable Items</span>
                  <span>
                    {totalItems} item{totalItems > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="border-t border-border/80 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-foreground">Order Total</span>
                    <span
                      className="text-xl font-black text-brand-indigo"
                      data-testid="cart-page-estimated-total"
                    >
                      {formatProductPrice(subtotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Excludes unavailable items. Final prices and stock are validated during checkout.
                  </p>
                </div>

                {/* Unavailable Items Checkout Block Notice */}
                {hasUnavailableItems && (
                  <div
                    className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                    data-testid="checkout-blocked-notice"
                  >
                    <p className="font-semibold">Checkout Blocked</p>
                    <p className="text-[11px] text-destructive/80 mt-0.5">
                      Please remove unavailable items from your cart before proceeding to checkout.
                    </p>
                  </div>
                )}

                {/* Proceed to Checkout CTA */}
                <Button
                  variant="gradient"
                  size="lg"
                  className="w-full rounded-xl flex items-center justify-center gap-2 font-semibold shadow-md"
                  disabled={hasUnavailableItems || isEmpty}
                  onClick={handleCheckout}
                  data-testid="cart-page-checkout-btn"
                >
                  <Lock className="h-4 w-4" />
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            {/* Trust and Assurance Badges */}
            <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                <span>Real-Time Inventory Pre-Validation</span>
              </div>
              <div className="flex items-center gap-2.5">
                <RotateCcw className="h-4 w-4 text-brand-cyan flex-shrink-0" />
                <span>Cancel orders anytime prior to dispatch</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 text-brand-indigo flex-shrink-0" />
                <span>Encrypted 256-bit Gateway Protection</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CartPageItemRowProps {
  item: CartItemResponse;
  onQuantityChange: (delta: number) => void;
  onRemove: () => void;
  isUpdating: boolean;
  isRemoving: boolean;
}

const CartPageItemRow: React.FC<CartPageItemRowProps> = ({
  item,
  onQuantityChange,
  onRemove,
  isUpdating,
  isRemoving,
}) => {
  const displayName = item.productName || `Item #${item.productId}`;
  const displaySku = item.sku || 'N/A';
  const placeholderUrl = getCategorySvgPlaceholder(null, item.productName || '');

  return (
    <div
      className={`p-4 sm:p-6 flex flex-col sm:flex-row items-start gap-4 transition-colors ${
        !item.available ? 'bg-destructive/5' : ''
      }`}
      data-testid={`cart-page-item-${item.productId}`}
    >
      {/* Category SVG Thumbnail */}
      <div className="relative h-20 w-20 sm:h-24 sm:w-24 flex-shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/30">
        <img
          src={placeholderUrl}
          alt={displayName}
          className="h-full w-full object-cover"
        />
        {!item.available && (
          <div className="absolute inset-0 bg-background/70 backdrop-blur-[1px] flex items-center justify-center">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
        )}
      </div>

      {/* Info & Metadata */}
      <div className="flex-1 min-w-0 w-full">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div>
            <Link
              to={`/products/${item.productId}`}
              className="text-base font-semibold text-foreground hover:text-brand-indigo transition-colors"
            >
              {displayName}
            </Link>
            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-xs font-mono text-muted-foreground">SKU: {displaySku}</span>
              <Badge variant="outline" className="text-[10px] py-0 px-2 h-4">
                {item.productStatus}
              </Badge>
            </div>
          </div>

          {/* Unit Price on Desktop */}
          <div className="text-right sm:block hidden">
            {item.available && item.unitPrice ? (
              <div className="text-sm font-semibold text-foreground">
                {formatProductPrice(item.unitPrice)}
                <span className="text-xs font-normal text-muted-foreground"> / unit</span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-destructive">N/A</span>
            )}
          </div>
        </div>

        {/* Unavailable Item Banner */}
        {!item.available ? (
          <div className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-semibold text-xs">Item Unavailable in Catalogue</span>
                <p className="text-[11px] text-destructive/80">
                  {item.unavailableReason || 'Product is inactive or stock has depleted.'}
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={onRemove}
                disabled={isRemoving}
                className="rounded-lg h-7 px-3 text-xs flex-shrink-0 ml-3"
                data-testid={`page-remove-unavailable-${item.productId}`}
              >
                Remove Item
              </Button>
            </div>
          </div>
        ) : (
          /* Controls and Line Total */
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border/40">
            {/* Stepper Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-border bg-card">
                <button
                  type="button"
                  onClick={() => onQuantityChange(-1)}
                  disabled={isUpdating || item.quantity <= 1}
                  className="px-2.5 py-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                  aria-label="Decrease quantity"
                  data-testid={`page-qty-decrease-${item.productId}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span
                  className="w-10 text-center text-xs font-bold text-foreground select-none"
                  data-testid={`page-qty-value-${item.productId}`}
                >
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onQuantityChange(1)}
                  disabled={
                    isUpdating ||
                    (item.availableStock !== null && item.quantity >= item.availableStock)
                  }
                  className="px-2.5 py-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                  aria-label="Increase quantity"
                  data-testid={`page-qty-increase-${item.productId}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {item.availableStock !== null && item.availableStock <= 5 && (
                <span className="text-[11px] text-amber-500 font-medium">
                  Only {item.availableStock} left
                </span>
              )}
            </div>

            {/* Line Total & Remove */}
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div
                  className="text-base font-bold text-foreground"
                  data-testid={`page-line-total-${item.productId}`}
                >
                  {formatProductPrice(item.lineTotal ?? 0)}
                </div>
              </div>

              <button
                type="button"
                onClick={onRemove}
                disabled={isRemoving}
                className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-lg hover:bg-destructive/10"
                aria-label={`Remove ${displayName}`}
                data-testid={`page-remove-item-${item.productId}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

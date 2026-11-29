import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  ShoppingBag,
  X,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  LogIn,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useUpdateCartItem } from '../hooks/useUpdateCartItem';
import { useRemoveCartItem } from '../hooks/useRemoveCartItem';
import { useClearCart } from '../hooks/useClearCart';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';
import type { CartItemResponse } from '../types/cartTypes';

export interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // Standard hook resolution: useAuth supports global AuthProvider and mocked test environments
  // const authContext = useContext(AuthContext);
  // const isAuthenticated = authContext ? authContext.isAuthenticated : false;
  const { isAuthenticated } = useAuth();
  const { cart, isLoading, isEmpty, totalItems, subtotal, hasUnavailableItems } = useCart();

  const updateMutation = useUpdateCartItem();
  const removeMutation = useRemoveCartItem();
  const clearMutation = useClearCart();

  const [confirmClear, setConfirmClear] = useState(false);

  const handleSignIn = () => {
    onClose();
    navigate(ROUTES.AUTH.LOGIN, { state: { from: location } });
  };

  const handleBrowseCatalog = () => {
    onClose();
    navigate(ROUTES.CATALOG.ROOT);
  };

  const handleViewFullCart = () => {
    onClose();
    navigate(ROUTES.CART);
  };

  const handleCheckout = () => {
    onClose();
    navigate(ROUTES.CHECKOUT.ROOT);
  };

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

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          data-testid="cart-drawer-overlay"
        />
        <DialogPrimitive.Content
          className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-card p-0 shadow-2xl transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right duration-300"
          aria-describedby="cart-drawer-description"
          data-testid="cart-drawer"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-brand-indigo" />
              <DialogPrimitive.Title className="text-base font-semibold text-foreground">
                Shopping Cart
              </DialogPrimitive.Title>
              {isAuthenticated && totalItems > 0 && (
                <Badge variant="cyan" className="text-xs px-2 py-0.5">
                  {totalItems} item{totalItems > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            <DialogPrimitive.Close
              className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Close cart drawer"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </DialogPrimitive.Close>
          </div>

          <div id="cart-drawer-description" className="sr-only">
            Active shopping cart items and order summary drawer.
          </div>

          {/* Drawer Body Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {!isAuthenticated ? (
              /* Unauthenticated State */
              <div
                className="flex h-full flex-col items-center justify-center text-center space-y-4 py-8"
                data-testid="cart-unauthenticated-state"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <LogIn className="h-8 w-8 text-brand-indigo" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-foreground">Sign in to view your cart</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Items added to your cart are synced with your ShopVerse account across all your
                    devices.
                  </p>
                </div>
                <div className="flex flex-col w-full gap-2 pt-4">
                  <Button
                    variant="gradient"
                    onClick={handleSignIn}
                    className="w-full"
                    data-testid="cart-drawer-signin-btn"
                  >
                    Sign In
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleBrowseCatalog}
                    className="w-full"
                  >
                    Browse Catalog
                  </Button>
                </div>
              </div>
            ) : isLoading ? (
              /* Loading Skeleton */
              <div className="space-y-4" data-testid="cart-drawer-skeleton">
                {[1, 2, 3].map((key) => (
                  <div key={key} className="flex gap-3.5 border-b border-border/50 pb-4">
                    <Skeleton className="h-16 w-16 rounded-xl flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                      <div className="flex justify-between items-center pt-2">
                        <Skeleton className="h-6 w-20" />
                        <Skeleton className="h-4 w-12" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : isEmpty ? (
              /* Empty Cart State */
              <div
                className="flex h-full flex-col items-center justify-center text-center space-y-4 py-8"
                data-testid="cart-empty-state"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <ShoppingBag className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-semibold text-foreground">Your cart is empty</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Looks like you haven&apos;t added any items yet. Explore our curated selection of
                    products.
                  </p>
                </div>
                <Button
                  variant="gradient"
                  onClick={handleBrowseCatalog}
                  className="mt-2"
                  data-testid="cart-empty-browse-btn"
                >
                  {/* Replaced 'Explore Catalog' with 'Explore Products' per customer terminology */}
                  {/* Explore Catalog */}
                  Explore Products
                </Button>
              </div>
            ) : (
              /* Populated Cart Items List */
              <div className="space-y-4" data-testid="cart-drawer-items-list">
                {/* Unavailable Items Global Warning Banner */}
                {hasUnavailableItems && (
                  <div
                    className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive flex items-start gap-2.5"
                    data-testid="cart-drawer-unavailable-banner"
                  >
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Unavailable Items Detected</p>
                      <p className="mt-0.5 text-destructive/90">
                        Some items are no longer available in catalogue. They are excluded from your
                        subtotal and cannot be checked out. Please remove them to proceed.
                      </p>
                    </div>
                  </div>
                )}

                {/* Items List */}
                <div className="divide-y divide-border/60">
                  {cart?.items.map((item) => (
                    <CartDrawerItemRow
                      key={item.id ?? item.productId}
                      item={item}
                      onQuantityChange={(delta) =>
                        handleQuantityChange(item.productId, item.quantity, delta)
                      }
                      onRemove={() => handleRemove(item.productId)}
                      onClose={onClose}
                      isUpdating={updateMutation.isPending}
                      isRemoving={removeMutation.isPending}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer (Summary & Checkout) */}
          {isAuthenticated && !isEmpty && !isLoading && (
            <div
              className="border-t border-border bg-card/60 p-5 space-y-4"
              data-testid="cart-drawer-footer"
            >
              {/* Subtotal Row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Subtotal</span>
                  <span
                    className="text-lg font-bold text-foreground"
                    data-testid="cart-drawer-subtotal"
                  >
                    {formatProductPrice(subtotal)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Excludes unavailable items. Final prices and stock are validated during checkout.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button
                  variant="gradient"
                  className="w-full flex items-center justify-center gap-2"
                  disabled={hasUnavailableItems || isEmpty}
                  onClick={handleCheckout}
                  data-testid="cart-drawer-checkout-btn"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleViewFullCart}
                  data-testid="cart-drawer-view-full-btn"
                >
                  View Full Cart
                </Button>
              </div>

              {/* Clear Cart Trigger */}
              <div className="pt-1 flex items-center justify-between text-xs">
                {confirmClear ? (
                  <div className="flex items-center gap-2 w-full justify-between bg-destructive/10 border border-destructive/20 p-2 rounded-lg">
                    <span className="text-destructive font-medium">Clear entire cart?</span>
                    <div className="flex gap-1.5">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleClear}
                        className="h-7 px-2.5 text-xs"
                        disabled={clearMutation.isPending}
                        data-testid="confirm-clear-cart-btn"
                      >
                        Yes, Clear
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmClear(false)}
                        className="h-7 px-2 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-muted-foreground hover:text-destructive transition-colors text-xs"
                    data-testid="clear-cart-trigger"
                  >
                    Clear Cart
                  </button>
                )}
                <span className="text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Verified Stock
                </span>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

interface CartDrawerItemRowProps {
  item: CartItemResponse;
  onQuantityChange: (delta: number) => void;
  onRemove: () => void;
  onClose: () => void;
  isUpdating: boolean;
  isRemoving: boolean;
}

const CartDrawerItemRow: React.FC<CartDrawerItemRowProps> = ({
  item,
  onQuantityChange,
  onRemove,
  onClose,
  isUpdating,
  isRemoving,
}) => {
  const displayName = item.productName || `Item #${item.productId}`;
  const displaySku = item.sku || 'N/A';
  const placeholderUrl = getCategorySvgPlaceholder(null, item.productName || '');

  return (
    <div
      className={`py-3.5 flex gap-3.5 items-start ${
        !item.available ? 'opacity-85' : ''
      }`}
      data-testid={`cart-drawer-item-${item.productId}`}
    >
      {/* Category SVG Thumbnail */}
      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/30">
        <img
          src={placeholderUrl}
          alt={displayName}
          className="h-full w-full object-cover"
        />
        {!item.available && (
          <div className="absolute inset-0 bg-background/70 backdrop-blur-[1px] flex items-center justify-center">
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${item.productId}`}
            onClick={onClose}
            className="text-sm font-semibold text-foreground hover:text-brand-indigo line-clamp-1"
          >
            {displayName}
          </Link>
          <button
            type="button"
            onClick={onRemove}
            disabled={isRemoving}
            className="text-muted-foreground hover:text-destructive transition-colors p-1"
            aria-label={`Remove ${displayName} from cart`}
            data-testid={`remove-item-${item.productId}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[11px] font-mono text-muted-foreground">SKU: {displaySku}</span>
          {item.available && (
            <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4 text-emerald-600 border-emerald-500/30">
              Verified
            </Badge>
          )}
        </div>

        {/* Unavailable item alert banner */}
        {!item.available ? (
          <div className="mt-2 rounded-lg bg-destructive/10 border border-destructive/20 p-2 text-xs text-destructive">
            <p className="font-semibold text-[11px]">Unavailable</p>
            <p className="text-[10px] text-destructive/80 mt-0.5">
              {item.unavailableReason || 'Product is currently inactive or out of stock.'}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted-foreground">
                Excluded from subtotal
              </span>
              <Button
                variant="destructive"
                size="sm"
                onClick={onRemove}
                disabled={isRemoving}
                className="h-6 px-2 text-[10px]"
                data-testid={`remove-unavailable-${item.productId}`}
              >
                Remove Item
              </Button>
            </div>
          </div>
        ) : (
          /* Available item price & stepper controls */
          <div className="mt-2 flex items-center justify-between">
            {/* Quantity Stepper */}
            <div className="flex items-center rounded-lg border border-border bg-card select-none">
              <button
                type="button"
                onClick={() => onQuantityChange(-1)}
                disabled={isUpdating || item.quantity <= 1}
                className="px-2 py-1 text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors select-none"
                aria-label="Decrease quantity"
                data-testid={`qty-decrease-${item.productId}`}
              >
                <Minus className="h-3 w-3" />
              </button>
              <span
                className="w-7 text-center text-xs font-semibold text-foreground select-none"
                data-testid={`qty-value-${item.productId}`}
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
                className="px-2 py-1 text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors select-none"
                aria-label="Increase quantity"
                data-testid={`qty-increase-${item.productId}`}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {/* Price calculation */}
            <div className="text-right">
              <div
                className="text-sm font-bold text-foreground"
                data-testid={`line-total-${item.productId}`}
              >
                {formatProductPrice(item.lineTotal ?? 0)}
              </div>
              {item.quantity > 1 && item.unitPrice && (
                <div className="text-[10px] text-muted-foreground">
                  {formatProductPrice(item.unitPrice)} each
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

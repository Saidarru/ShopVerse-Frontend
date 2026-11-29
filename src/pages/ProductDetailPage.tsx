import React, { useState, useEffect, useContext } from 'react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useCart } from '@/features/cart/hooks/useCart';
import { AuthContext } from '@/context/AuthContext';
import { ProductQuantitySelector } from '@/features/catalog/components/ProductQuantitySelector';
import { ProductDetailSkeleton } from '@/features/catalog/components/ProductDetailSkeleton';
import {
  categoryToSlug,
  formatProductPrice,
  getCategorySvgPlaceholder,
  getCategoryTheme,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';
import { toast } from 'sonner';

/**
 * ProductDetailPage Component
 * Detailed product inspection view mounted at /products/:id and /products/sku/:sku.
 *
 * ARCHITECTURAL INVARIANTS:
 * - Publicly accessible without authentication.
 * - Authoritative stock count, pricing, and availability status derived strictly from backend.
 * - Add to Cart coordinates with authoritative Spring Cloud Gateway Cart Service in Package F4.
 * - Unauthenticated customer redirection preserves return navigation.
 * - Honest 404 and error states with clear retry and navigation actions.
 */
export const ProductDetailPage: React.FC = () => {
  const { id, sku } = useParams<{ id?: string; sku?: string }>();
  const isSkuRoute = Boolean(sku && sku.trim() !== '');

  const navigate = useNavigate();
  const location = useLocation();
  const authContext = useContext(AuthContext);
  const isAuthenticated = authContext?.isAuthenticated ?? false;
  const isAuthKnown = authContext !== null && authContext !== undefined;

  // 1. Conditional query by SKU or ID
  const idQuery = useProduct(id, { enabled: !isSkuRoute && Boolean(id) });
  const skuQuery = useProductBySku(sku, { enabled: isSkuRoute });

  const activeQuery = isSkuRoute ? skuQuery : idQuery;
  const { data: product, isLoading, isError, error, refetch } = activeQuery;

  // Active customer cart inspection for stock headroom synchronization
  const { cart } = useCart();
  const cartItem = cart?.items?.find((item) => item.productId === product?.id);
  const currentCartQuantity = cartItem?.quantity ?? 0;
  const availableToAdd = product ? Math.max(0, product.stockQuantity - currentCartQuantity) : 0;
  const isMaxInCart = product ? (product.stockQuantity > 0 && currentCartQuantity >= product.stockQuantity) : false;

  // Local state for quantity selector, visual confirmation & buy-now processing
  const [quantity, setQuantity] = useState<number>(1);
  const [showF4CartNotice, setShowF4CartNotice] = useState<boolean>(false);
  const [isBuyNowPending, setIsBuyNowPending] = useState<boolean>(false);

  // Authoritative cart source of truth synchronization:
  // When the item is removed from the active cart or cart is cleared, immediately dismiss the notice
  useEffect(() => {
    if (cart?.id && currentCartQuantity === 0) {
      setShowF4CartNotice(false);
    }
  }, [cart?.id, currentCartQuantity]);

  // Derive notice visibility and displayed count directly from authoritative cart data:
  // 1. If product is in the active cart (currentCartQuantity > 0), show its live cart quantity.
  // 2. If the user just added the item in this session (showF4CartNotice === true), display the notice.
  // 3. If the product is not in the cart (currentCartQuantity === 0) and an authoritative cart is active, the notice disappears immediately.
  const isItemInCart = currentCartQuantity > 0;
  // Prior visibility only checked the local showF4CartNotice flag
  // const isCartNoticeVisible = showF4CartNotice;
  // Replacement below: Synchronized visibility linked to real-time cart cache
  const isCartNoticeVisible = isItemInCart || (showF4CartNotice && (!cart?.id || isItemInCart));
  // Display count uses authoritative cart quantity when item is in cart, falling back to local selector quantity
  const displayCartQuantity = isItemInCart ? currentCartQuantity : quantity;

  // Cart mutation hook
  const addToCartMutation = useAddToCart({
    showToast: true,
    onSuccess: () => {
      setShowF4CartNotice(true);
    },
  });

  const handleAddToCart = () => {
    if (!product) return;
    // In-flight guard: prevent duplicate submissions or race conditions from rapid clicking
    if (addToCartMutation.isPending || isBuyNowPending || isMaxInCart) return;

    if (isAuthKnown && !isAuthenticated) {
      toast.info('Sign In Required', {
        description: 'Please sign in to add items to your shopping cart.',
      });
      navigate(ROUTES.AUTH.LOGIN, { state: { from: location } });
      return;
    }

    addToCartMutation.mutate(
      { productId: product.id, quantity },
      {
        onSuccess: () => setShowF4CartNotice(true),
      }
    );
  };

  /**
   * Buy Now Action:
   * Direct purchase intent decoupled completely from active cart.
   * Navigates directly to /checkout with product payload without modifying or bundling active cart items.
   */
  const handleBuyNow = () => {
    if (!product) return;
    if (isOutOfStock || isInactive) return;
    if (addToCartMutation.isPending || isBuyNowPending) return;

    if (isAuthKnown && !isAuthenticated) {
      toast.info('Sign In Required', {
        description: 'Please sign in to complete your purchase.',
      });
      navigate(ROUTES.AUTH.LOGIN, { state: { from: location } });
      return;
    }

    setIsBuyNowPending(true);
    navigate(ROUTES.CHECKOUT.ROOT, {
      state: {
        buyNowItem: {
          product,
          quantity,
        },
      },
    });
  };

  // 2. Loading State
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <ProductDetailSkeleton />
      </div>
    );
  }

  // 3. 404 Not Found & Error State Handling
  if (isError || !product) {
    const isNotFound =
      (error as any)?.response?.status === 404 ||
      error?.message?.includes('404') ||
      error?.message?.includes('not found');

    return (
      <div className="container mx-auto px-4 py-16 max-w-2xl text-center space-y-6">
        <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-muted text-muted-foreground">
          {isNotFound ? <Package className="h-8 w-8" /> : <AlertCircle className="h-8 w-8 text-destructive" />}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            {isNotFound ? 'Product Not Found' : 'Unable to Load Product'}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isNotFound
              ? `We couldn't find a product matching ${isSkuRoute ? `SKU "${sku}"` : `ID "${id}"`}. It may have been removed or the link is incorrect.`
              : error?.message || 'A network error occurred while loading product details. Please try again.'}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link to="/catalog">
            <Button variant="outline" className="gap-2" aria-label="Back to Catalog">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Products</span>
            </Button>
          </Link>
          {!isNotFound && (
            <Button onClick={() => refetch()} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </Button>
          )}
        </div>
      </div>
    );
  }

  // 4. Resolve Presentation Metadata
  const theme = getCategoryTheme(product.category);
  const categorySlug = categoryToSlug(product.category);
  const placeholderUrl = getCategorySvgPlaceholder(product.category, product.name);

  const isOutOfStock = product.stockQuantity === 0;
  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;
  const isInactive = product.status === 'INACTIVE';

  const formattedDate = new Date(product.updatedAt || product.createdAt).toLocaleDateString(
    'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <Link to="/catalog" className="hover:text-foreground transition-colors" aria-label="Catalog">
          Products
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <Link to={`/category/${categorySlug}`} className="hover:text-foreground transition-colors">
          {theme.label}
        </Link>
        <ChevronRight className="h-3 w-3 shrink-0" />
        <span className="font-semibold text-foreground truncate max-w-[200px]" aria-current="page">
          {product.name}
        </span>
      </nav>

      {/* Main Two-Column Product Presentation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Visual Media Showcase (~55% width) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <img
              src={placeholderUrl}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-700 ease-out hover:scale-105"
            />
            {/* Category Tag Overlay */}
            <div className="absolute left-4 top-4 z-10">
              <Badge
                variant="secondary"
                className="border border-border/60 bg-background/90 text-xs font-semibold backdrop-blur-md px-3 py-1"
              >
                {theme.label}
              </Badge>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Category visual shown (product image URLs are not provided by the catalog API).
          </p>
        </div>

        {/* Right Column: Buy-Box & Specifications (~45% width) */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          <div className="space-y-3 pb-6 border-b border-border/60">
            {/* SKU & Status */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-medium text-muted-foreground tracking-wider">
                SKU: {product.sku}
              </span>
              {isInactive ? (
                <Badge variant="destructive" className="font-semibold text-xs">
                  Archived / Inactive
                </Badge>
              ) : isOutOfStock ? (
                <Badge variant="destructive" className="font-semibold text-xs">
                  Out of Stock
                </Badge>
              ) : isLowStock ? (
                <Badge
                  variant="outline"
                  className="border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold text-xs"
                >
                  Only {product.stockQuantity} left
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs"
                >
                  In Stock ({product.stockQuantity} available)
                </Badge>
              )}
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Price Display */}
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-3xl font-extrabold text-foreground tracking-tight">
                {formatProductPrice(product.price)}
              </span>
              <span className="text-xs font-medium text-muted-foreground">USD</span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Description
            </h2>
            <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
              {product.description ||
                'No detailed description has been provided for this product catalogue entry.'}
            </p>
          </div>

          {/* Quantity Selector, Add to Cart & Buy Now Actions */}
          {/* Added select-none to container to prevent accidental text selection */}
          <div className="space-y-4 pt-4 border-t border-border/60 select-none">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex flex-col gap-1 shrink-0">
                <span className="text-xs font-semibold text-muted-foreground">Quantity</span>
                <ProductQuantitySelector
                  quantity={quantity}
                  max={availableToAdd > 0 ? availableToAdd : 1}
                  onChange={(qty) => setQuantity(qty)}
                  disabled={isOutOfStock || isInactive || isMaxInCart}
                />
                {currentCartQuantity > 0 && !isOutOfStock && (
                  <span className="text-[10px] text-muted-foreground">
                    {currentCartQuantity} already in cart
                  </span>
                )}
              </div>

              {/* Stabilized action buttons: Add to Cart & Buy Now */}
              <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
                {/* Add to Cart Button */}
                <Button
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isInactive || isMaxInCart || addToCartMutation.isPending || isBuyNowPending}
                  variant="outline"
                  className="flex-1 min-w-[140px] shrink-0 gap-2 h-10 font-bold border-primary/30 hover:border-primary/60 hover:bg-primary/5 shadow-sm whitespace-nowrap"
                  aria-label={`Add ${product.name} to cart`}
                  data-testid="add-to-cart-button"
                >
                  {addToCartMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <ShoppingCart className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {isOutOfStock
                      ? 'Sold Out'
                      : isMaxInCart
                      ? 'Max in Cart'
                      : addToCartMutation.isPending
                      ? 'Adding...'
                      : 'Add to Cart'}
                  </span>
                </Button>

                {/* Buy Now Button */}
                <Button
                  onClick={handleBuyNow}
                  disabled={isOutOfStock || isInactive || addToCartMutation.isPending || isBuyNowPending}
                  variant="gradient"
                  className="flex-1 min-w-[140px] shrink-0 gap-2 h-10 font-bold shadow-md shadow-primary/20 whitespace-nowrap"
                  aria-label={`Buy ${product.name} now`}
                  data-testid="buy-now-button"
                >
                  {isBuyNowPending ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  ) : (
                    <Zap className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {isOutOfStock
                      ? 'Sold Out'
                      : isBuyNowPending
                      ? 'Processing...'
                      : 'Buy Now'}
                  </span>
                </Button>
              </div>
            </div>

            {/* Visual Cart Addition Confirmation Notice */}
            {/* Prior implementation rendered local showF4CartNotice and static quantity */}
            {/* {showF4CartNotice && (
              <div ...>
                <p>Item Selected ({quantity} unit{quantity > 1 ? 's' : ''})</p>
              </div>
            )} */}
            {/* Replacement below: Uses isCartNoticeVisible and displayCartQuantity synchronized with real-time cart query */}
            {isCartNoticeVisible && (
              <div
                className="flex items-start justify-between gap-2.5 p-3 rounded-xl border border-primary/20 bg-primary/5 text-xs text-foreground"
                role="status"
                data-testid="f4-cart-notice"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-primary">
                      Item Selected ({displayCartQuantity} unit{displayCartQuantity > 1 ? 's' : ''})
                    </p>
                    <p className="text-muted-foreground">
                      Added to your active shopping cart.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="h-7 text-xs rounded-lg flex-shrink-0"
                >
                  <Link to={ROUTES.CART} className="flex items-center gap-1">
                    <span>View Cart</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </Button>
              </div>
            )}
          </div>

          {/* Value Assurances & Audit Timestamp */}
          <div className="space-y-3 pt-6 border-t border-border/50 text-xs text-muted-foreground">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <span>Authentic Guarantee</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand-cyan shrink-0" />
                <span>Tracked Courier Delivery</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pt-2 text-[11px]">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Catalogue updated on {formattedDate}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

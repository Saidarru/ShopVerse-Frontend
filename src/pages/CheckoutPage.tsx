import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import {
  ChevronRight,
  CheckCircle2,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCart, EMPTY_CART } from '@/features/cart/hooks/useCart';
import { cartKeys, cartApi } from '@/features/cart';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { orderKeys } from '@/features/orders/api/orderKeys';
import { AddressStep } from '@/features/checkout/components/AddressStep';
import { ReviewStep } from '@/features/checkout/components/ReviewStep';
import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { CheckoutSummaryCard } from '@/features/checkout/components/CheckoutSummaryCard';
import { PriceChangeConsentDialog } from '@/features/checkout/components/PriceChangeConsentDialog';
import { useCheckout } from '@/features/checkout/hooks/useCheckout';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import { checkoutKeys } from '@/features/checkout/api/checkoutKeys';
import {
  addressKeys,
  useAddresses,
  useCreateAddress,
  useUpdateAddress,
} from '@/features/addresses';
import {
  formatAddressToString,
  type AddressFormData,
} from '@/features/checkout/schemas/addressSchema';
import { createIdempotencyKey } from '@/features/checkout/utils/idempotency';
import { buildCheckoutPriceSnapshot } from '@/features/checkout/utils/checkoutSnapshot';
import { parseCheckoutError } from '@/features/checkout/utils/checkoutErrors';
import type {
  CheckoutAddressSelection,
  CheckoutRequest,
  CreateOrderRequest,
  OrderResponse,
  PricingConflictDetail,
} from '@/features/checkout/types/checkoutTypes';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';
import type { CartResponse } from '@/features/cart/types/cartTypes';
import { ROUTES } from '@/routes';

const CHECKOUT_ADDRESS_STORAGE_KEY = 'shopverse_checkout_address';

type CheckoutStep = 'address' | 'review';

function buildAddressRequestFields(
  selection: CheckoutAddressSelection
): Pick<
  CheckoutRequest,
  'shippingAddress' | 'billingAddress' | 'shippingAddressId' | 'billingAddressId'
> {
  if (selection.mode === 'saved' && selection.shippingAddressId) {
    return {
      shippingAddressId: selection.shippingAddressId,
      billingAddressId: selection.sameAsShipping
        ? selection.shippingAddressId
        : selection.billingAddressId ?? selection.shippingAddressId,
    };
  }

  return {
    shippingAddress: selection.shippingDisplay,
    billingAddress: selection.billingDisplay || undefined,
  };
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  // Inspect navigation state for direct Buy Now intent or return from cart
  const buyNowState = (location.state as any)?.buyNowItem as
    | { product: ProductResponse; quantity: number }
    | undefined;
  const isReturningFromCart = Boolean((location.state as any)?.returnFromCart);

  const { cart, isLoading: isCartLoading, isEmpty, totalItems, subtotal, hasUnavailableItems, unavailableItems } = useCart();
  const checkoutMutation = useCheckout();

  // Direct order placement mutation for Buy Now
  const directOrderMutation = useMutation<
    OrderResponse,
    Error,
    { request: CreateOrderRequest; idempotencyKey: string }
  >({
    mutationFn: ({ request, idempotencyKey }) =>
      checkoutApi.createDirectOrder(request, idempotencyKey),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
      queryClient.setQueryData(checkoutKeys.order(order.id), order);
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });

  const {
    data: savedAddresses = [],
    isLoading: isLoadingSavedAddresses,
    error: savedAddressesError,
    refetch: refetchSavedAddresses,
  } = useAddresses();
  const createAddressMutation = useCreateAddress();
  const updateAddressMutation = useUpdateAddress();

  // Restore persistent address selection from session storage ONLY when returning from cart
  const [addressSelection, setAddressSelection] =
    useState<CheckoutAddressSelection | null>(() => {
      if (isReturningFromCart) {
        try {
          const raw = sessionStorage.getItem(CHECKOUT_ADDRESS_STORAGE_KEY);
          return raw ? JSON.parse(raw) : null;
        } catch {
          return null;
        }
      }
      return null;
    });

  const [addressData, setAddressData] = useState<AddressFormData | null>(() => {
    return addressSelection?.manualFormData || null;
  });

  // Advance directly to review step ONLY when returning from cart with a valid preserved address
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(() => {
    if (isReturningFromCart) {
      try {
        const raw = sessionStorage.getItem(CHECKOUT_ADDRESS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.shippingAddressId || parsed.shippingDisplay)) {
            return 'review';
          }
        }
      } catch {}
    }
    return 'address';
  });

  // Pricing conflict state for B7.1 consent modal
  const [pricingConflict, setPricingConflict] = useState<PricingConflictDetail | null>(null);
  const [isPriceChangeDialogOpen, setIsPriceChangeDialogOpen] = useState<boolean>(false);
  const [isAcceptingPriceChange, setIsAcceptingPriceChange] = useState<boolean>(false);

  // In-place cart modification side drawer state
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);

  // Persistent Idempotency Key per checkout attempt session
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  // Track cart fingerprint changes to regenerate idempotency key when cart content mutates
  const lastCartFingerprint = useRef<string>('');
  useEffect(() => {
    if (cart && !buyNowState) {
      const fingerprint = `${cart.updatedAt}_${cart.totalItems}_${cart.subtotal}_${cart.items
        .map((i) => `${i.productId}:${i.quantity}:${i.unitPrice}`)
        .join('|')}`;
      if (lastCartFingerprint.current && lastCartFingerprint.current !== fingerprint) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      lastCartFingerprint.current = fingerprint;
    }
  }, [cart, buyNowState]);

  // Derive synthesized cart view for Buy Now vs standard cart
  const effectiveCart: CartResponse | undefined = useMemo(() => {
    if (buyNowState) {
      const { product, quantity } = buyNowState;
      const unitPriceNum =
        typeof product.price === 'string' ? parseFloat(product.price) : Number(product.price);
      const lineTotal = unitPriceNum * quantity;
      return {
        id: null,
        userId: 0,
        status: 'ACTIVE',
        items: [
          {
            id: 0,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            unitPrice: unitPriceNum,
            quantity,
            lineTotal,
            available: product.status === 'ACTIVE' && product.stockQuantity >= quantity,
            availableStock: product.stockQuantity,
            productStatus: product.status,
            unavailableReason: null,
            addedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        subtotal: lineTotal,
        totalItems: quantity,
        createdAt: null,
        updatedAt: null,
      };
    }
    return cart;
  }, [buyNowState, cart]);

  const effectiveTotalItems = buyNowState ? buyNowState.quantity : totalItems;
  const effectiveSubtotal = buyNowState
    ? (typeof buyNowState.product.price === 'string'
        ? parseFloat(buyNowState.product.price)
        : Number(buyNowState.product.price)) * buyNowState.quantity
    : subtotal;
  const effectiveIsEmpty = buyNowState ? false : isEmpty;
  const effectiveHasUnavailable = buyNowState
    ? !(buyNowState.product.status === 'ACTIVE' && buyNowState.product.stockQuantity >= buyNowState.quantity)
    : hasUnavailableItems;
  const effectiveUnavailableItems = buyNowState
    ? effectiveHasUnavailable && effectiveCart?.items
      ? effectiveCart.items
      : []
    : unavailableItems;

  const shippingAddressFormatted = addressSelection?.shippingDisplay || '';
  const billingAddressFormatted = addressSelection?.billingDisplay || '';

  const handleAddressSubmit = (data: AddressFormData) => {
    setAddressData(data);
    const shippingDisplay = formatAddressToString({
      fullName: data.fullName,
      phone: data.phone,
      streetAddress: data.streetAddress,
      aptSuite: data.aptSuite,
      city: data.city,
      stateProvince: data.stateProvince,
      postalCode: data.postalCode,
      country: data.country,
    });
    const billingDisplay = data.sameAsShipping
      ? shippingDisplay
      : formatAddressToString({
          fullName: data.billingFullName || data.fullName,
          phone: data.billingPhone || data.phone,
          streetAddress: data.billingStreetAddress || data.streetAddress,
          aptSuite: data.billingAptSuite,
          city: data.billingCity || data.city,
          stateProvince: data.billingStateProvince || data.stateProvince,
          postalCode: data.billingPostalCode || data.postalCode,
          country: data.billingCountry || data.country,
        });
    const selection: CheckoutAddressSelection = {
      mode: 'manual',
      sameAsShipping: data.sameAsShipping,
      shippingDisplay,
      billingDisplay,
      manualFormData: data,
    };
    setAddressSelection(selection);
    try {
      sessionStorage.setItem(CHECKOUT_ADDRESS_STORAGE_KEY, JSON.stringify(selection));
    } catch {}
    setCurrentStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectionSubmit = (selection: CheckoutAddressSelection) => {
    setAddressSelection((prev) => {
      const changed =
        prev &&
        (prev.mode !== selection.mode ||
          prev.shippingAddressId !== selection.shippingAddressId ||
          prev.billingAddressId !== selection.billingAddressId ||
          prev.shippingDisplay !== selection.shippingDisplay ||
          prev.billingDisplay !== selection.billingDisplay);
      if (changed) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      return selection;
    });
    try {
      sessionStorage.setItem(CHECKOUT_ADDRESS_STORAGE_KEY, JSON.stringify(selection));
    } catch {}
    if (selection.manualFormData) {
      setAddressData(selection.manualFormData);
    }
    setCurrentStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = () => {
    if (!addressSelection) return;

    const addressFields = buildAddressRequestFields(addressSelection);

    if (buyNowState) {
      // Direct Buy Now checkout flow without mutating active cart
      const { product, quantity } = buyNowState;
      const unitPriceNum =
        typeof product.price === 'string' ? parseFloat(product.price) : Number(product.price);
      const orderTotal = unitPriceNum * quantity;
      const directRequest: CreateOrderRequest = {
        items: [{ productId: product.id, quantity }],
        ...addressFields,
        expectedTotalAmount: orderTotal,
        expectedCurrency: 'USD',
        expectedItems: [
          {
            productId: product.id,
            quantity,
            expectedUnitPrice: unitPriceNum,
          },
        ],
      };

      directOrderMutation.mutate(
        {
          request: directRequest,
          idempotencyKey: idempotencyKeyRef.current,
        },
        {
          onSuccess: (order) => {
            try {
              sessionStorage.removeItem(CHECKOUT_ADDRESS_STORAGE_KEY);
            } catch {}
            navigate(`${ROUTES.CHECKOUT.CONFIRMATION}?orderId=${order.id}`, {
              state: { order },
              replace: true,
            });
          },
          onError: (err) => {
            const parsed = parseCheckoutError(err);
            if (parsed.isPricingConflict && parsed.pricingConflict) {
              setPricingConflict(parsed.pricingConflict);
              setIsPriceChangeDialogOpen(true);
            } else if (parsed.isAddressNotFound) {
              queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
            }
          },
        }
      );
      return;
    }

    const priceSnapshot = cart ? buildCheckoutPriceSnapshot(cart) : undefined;

    checkoutMutation.mutate(
      {
        request: {
          ...addressFields,
          expectedTotalAmount: priceSnapshot?.expectedTotalAmount,
          expectedCurrency: priceSnapshot?.expectedCurrency,
          expectedItems: priceSnapshot?.expectedItems,
        },
        idempotencyKey: idempotencyKeyRef.current,
      },
      {
        onSuccess: (order) => {
          try {
            sessionStorage.removeItem(CHECKOUT_ADDRESS_STORAGE_KEY);
          } catch {}
          navigate(`${ROUTES.CHECKOUT.CONFIRMATION}?orderId=${order.id}`, {
            state: { order },
            replace: true,
          });
        },
        onError: (err) => {
          const parsed = parseCheckoutError(err);
          if (parsed.isPricingConflict && parsed.pricingConflict) {
            setPricingConflict(parsed.pricingConflict);
            setIsPriceChangeDialogOpen(true);
          } else if (parsed.isAddressNotFound) {
            queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
          }
        },
      }
    );
  };

  const handleAcceptPriceChange = async () => {
    if (isAcceptingPriceChange || !addressSelection) return;
    setIsAcceptingPriceChange(true);

    try {
      // 1. Refresh cart data from server
      const freshCart = await cartApi.getCart();
      queryClient.setQueryData(cartKeys.detail(), freshCart);

      // Check if fresh cart is empty or has unavailable items
      const hasUnavailable = freshCart.items.some((item) => !item.available);
      if (freshCart.items.length === 0 || hasUnavailable) {
        setIsPriceChangeDialogOpen(false);
        setIsAcceptingPriceChange(false);
        return;
      }

      // 2. Generate a fresh idempotency key per specification for accepted price change
      idempotencyKeyRef.current = createIdempotencyKey();

      // 3. Build updated snapshot from fresh cart
      const freshSnapshot = buildCheckoutPriceSnapshot(freshCart);
      const addressFields = buildAddressRequestFields(addressSelection);

      // 4. Submit checkout with updated snapshot and fresh idempotency key
      checkoutMutation.mutate(
        {
          request: {
            ...addressFields,
            expectedTotalAmount: freshSnapshot.expectedTotalAmount,
            expectedCurrency: freshSnapshot.expectedCurrency,
            expectedItems: freshSnapshot.expectedItems,
          },
          idempotencyKey: idempotencyKeyRef.current,
        },
        {
          onSuccess: (order) => {
            setIsPriceChangeDialogOpen(false);
            setIsAcceptingPriceChange(false);
            navigate(`${ROUTES.CHECKOUT.CONFIRMATION}?orderId=${order.id}`, {
              state: { order },
              replace: true,
            });
          },
          onError: (err) => {
            setIsAcceptingPriceChange(false);
            const parsed = parseCheckoutError(err);
            if (parsed.isPricingConflict && parsed.pricingConflict) {
              // Update dialog with latest pricing conflict (handles repeated price changes)
              setPricingConflict(parsed.pricingConflict);
              setIsPriceChangeDialogOpen(true);
            } else {
              // Non-pricing error: close dialog to surface error banner on ReviewStep
              setIsPriceChangeDialogOpen(false);
            }
          },
        }
      );
    } catch {
      setIsAcceptingPriceChange(false);
      setIsPriceChangeDialogOpen(false);
    }
  };

  const handleCancelPriceChange = () => {
    setIsPriceChangeDialogOpen(false);
    // Refresh cart silently in background so review page reflects current reality without submitting
    queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
  };

  // 1. Loading Skeleton
  if (isCartLoading && !buyNowState) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-7xl" data-testid="checkout-loading-skeleton">
        <div className="mb-8 space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Empty Cart Guard
  if (!buyNowState && (effectiveIsEmpty || !effectiveCart || effectiveCart.items.length === 0)) {
    return (
      <div className="container mx-auto px-4 py-16 text-center max-w-md space-y-5" data-testid="checkout-empty-cart">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Your Cart is Empty
          </h1>
          <p className="text-sm text-muted-foreground">
            There are no items in your shopping cart to checkout. Explore our products and add items before placing an order.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to={ROUTES.CATALOG.ROOT} aria-label="Browse Catalog">
            <Button className="w-full sm:w-auto bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90">
              Browse Products
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Link to={ROUTES.CART}>
            <Button variant="outline" className="w-full sm:w-auto">
              View Cart
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-7xl" data-testid="checkout-page">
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
        <Link to={ROUTES.CART} className="hover:text-foreground transition-colors">
          Cart
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-semibold text-foreground" aria-current="page">
          Checkout
        </span>
      </nav>

      {/* Stepper Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Checkout
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your delivery details and review your order before placing it.
        </p>

        {/* Multi-step Visual Stepper */}
        <div className="mt-6 flex items-center max-w-md">
          {/* Step 1: Address */}
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                currentStep === 'address'
                  ? 'bg-brand-indigo text-white shadow-sm'
                  : 'bg-emerald-500 text-white'
              }`}
            >
              {currentStep === 'review' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                '1'
              )}
            </div>
            <span
              className={`text-sm font-medium ${
                currentStep === 'address' ? 'text-foreground font-semibold' : 'text-muted-foreground'
              }`}
            >
              Address
            </span>
          </div>

          {/* Stepper Divider */}
          <div className="flex-1 h-0.5 mx-3 bg-border/80" />

          {/* Step 2: Review */}
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                currentStep === 'review'
                  ? 'bg-brand-indigo text-white shadow-sm'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              2
            </div>
            <span
              className={`text-sm font-medium ${
                currentStep === 'review' ? 'text-foreground font-semibold' : 'text-muted-foreground'
              }`}
            >
              Review & Place
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Step Content */}
        <div className="lg:col-span-8">
          {currentStep === 'address' ? (
            <AddressStep
              initialValues={addressData || undefined}
              onSubmit={handleAddressSubmit}
              onBackToCart={() => navigate(ROUTES.CART)}
              savedAddresses={savedAddresses}
              isLoadingSavedAddresses={isLoadingSavedAddresses}
              savedAddressesError={savedAddressesError}
              onRetrySavedAddresses={() => refetchSavedAddresses()}
              initialSelection={addressSelection}
              onSubmitSelection={handleSelectionSubmit}
              onCreateSavedAddress={(req) => createAddressMutation.mutateAsync(req)}
              onUpdateSavedAddress={(addressId, req) =>
                updateAddressMutation.mutateAsync({ addressId, request: req })
              }
              isMutatingSavedAddress={
                createAddressMutation.isPending || updateAddressMutation.isPending
              }
              savedAddressMutationError={
                createAddressMutation.error || updateAddressMutation.error
              }
            />
          ) : (
            <ReviewStep
              cart={effectiveCart || cart || EMPTY_CART}
              shippingAddress={shippingAddressFormatted}
              billingAddress={billingAddressFormatted}
              hasUnavailableItems={effectiveHasUnavailable}
              unavailableItems={effectiveUnavailableItems}
              onEditAddress={() => setCurrentStep('address')}
              onPlaceOrder={handlePlaceOrder}
              isSubmitting={checkoutMutation.isPending || directOrderMutation.isPending || isAcceptingPriceChange}
              error={checkoutMutation.error || directOrderMutation.error}
              onModifyCart={() => setIsCartDrawerOpen(true)}
              isBuyNow={Boolean(buyNowState)}
            />
          )}
        </div>

        {/* Sticky Summary Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <CheckoutSummaryCard
            totalItems={effectiveTotalItems}
            subtotal={effectiveSubtotal}
          />
        </div>
      </div>

      {/* B7.1 Price Change Consent Modal */}
      {pricingConflict && (
        <PriceChangeConsentDialog
          isOpen={isPriceChangeDialogOpen}
          pricingConflict={pricingConflict}
          isAccepting={isAcceptingPriceChange}
          onAccept={handleAcceptPriceChange}
          onCancel={handleCancelPriceChange}
        />
      )}

      {/* Side Cart Drawer for in-place cart modification during Checkout Review */}
      {/* Conditionally mounted when active to prevent background drawer instances */}
      {/* <CartDrawer isOpen={isCartDrawerOpen} onClose={() => setIsCartDrawerOpen(false)} /> */}
      {isCartDrawerOpen && (
        <CartDrawer
          isOpen={isCartDrawerOpen}
          onClose={() => setIsCartDrawerOpen(false)}
        />
      )}
    </div>
  );
};

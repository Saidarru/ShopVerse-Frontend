import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MapPin,
  Info,
  ArrowRight,
  ArrowLeft,
  Building2,
  Plus,
  Edit3,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Home,
  Briefcase,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import {
  AddressFormDialog,
  parseAddressError,
  type UserAddressRequest,
  type UserAddressResponse,
} from '@/features/addresses';
import {
  addressFormSchema,
  formatAddressToString,
  type AddressFormData,
} from '../schemas/addressSchema';
import type { CheckoutAddressSelection } from '../types/checkoutTypes';

export interface AddressStepProps {
  initialValues?: Partial<AddressFormData>;
  onSubmit: (data: AddressFormData) => void;
  onBackToCart: () => void;
  // Optional F7 Saved Address Book integration props
  savedAddresses?: UserAddressResponse[];
  isLoadingSavedAddresses?: boolean;
  savedAddressesError?: unknown | null;
  onRetrySavedAddresses?: () => void;
  initialSelection?: CheckoutAddressSelection | null;
  onSubmitSelection?: (selection: CheckoutAddressSelection) => void;
  onCreateSavedAddress?: (request: UserAddressRequest) => Promise<UserAddressResponse>;
  onUpdateSavedAddress?: (
    addressId: number,
    request: UserAddressRequest
  ) => Promise<UserAddressResponse>;
  isMutatingSavedAddress?: boolean;
  savedAddressMutationError?: unknown | null;
}

const getAddressLabelIcon = (label?: string) => {
  if (label === 'HOME') return <Home className="h-3 w-3" />;
  if (label === 'WORK') return <Briefcase className="h-3 w-3" />;
  return <MapPin className="h-3 w-3" />;
};

function computeDefaultIds(addresses: UserAddressResponse[]): {
  shippingId?: number;
  billingId?: number;
  sameAsShipping: boolean;
} {
  const defaultShipping = addresses.find((a) => a.defaultShipping);
  const defaultBilling = addresses.find((a) => a.defaultBilling);

  const hasSeparateBillingDefault = Boolean(
    defaultBilling && defaultBilling.id !== defaultShipping?.id
  );

  return {
    shippingId: defaultShipping?.id,
    billingId: hasSeparateBillingDefault ? defaultBilling?.id : defaultShipping?.id,
    sameAsShipping: !hasSeparateBillingDefault,
  };
}

export const AddressStep: React.FC<AddressStepProps> = ({
  initialValues,
  onSubmit,
  onBackToCart,
  savedAddresses = [],
  savedAddressesError = null,
  onRetrySavedAddresses,
  initialSelection,
  onSubmitSelection,
  onCreateSavedAddress,
  onUpdateSavedAddress,
  isMutatingSavedAddress = false,
  savedAddressMutationError = null,
}) => {
  const hasSavedAddresses = savedAddresses.length > 0;
  const defaults = useMemo(() => computeDefaultIds(savedAddresses), [savedAddresses]);

  const [mode, setMode] = useState<'saved' | 'manual'>(() => {
    if (initialSelection?.mode) return initialSelection.mode;
    return hasSavedAddresses ? 'saved' : 'manual';
  });
  const [userChoseManual, setUserChoseManual] = useState(
    initialSelection?.mode === 'manual'
  );

  const [selectedShippingId, setSelectedShippingId] = useState<number | undefined>(() =>
    initialSelection?.mode === 'saved'
      ? initialSelection.shippingAddressId
      : defaults.shippingId
  );
  const [selectedBillingId, setSelectedBillingId] = useState<number | undefined>(() =>
    initialSelection?.mode === 'saved'
      ? initialSelection.billingAddressId
      : defaults.billingId
  );
  const [savedSameAsShipping, setSavedSameAsShipping] = useState<boolean>(() =>
    initialSelection?.mode === 'saved'
      ? initialSelection.sameAsShipping
      : defaults.sameAsShipping
  );
  const [savedSelectionError, setSavedSelectionError] = useState<string | null>(null);
  const hasAppliedInitialDefaultsRef = useRef(
    Boolean(initialSelection?.mode === 'saved' || savedAddresses.length > 0)
  );

  // Dialog state for inline Create/Edit of saved address
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddressResponse | null>(null);
  const [assignCreatedFor, setAssignCreatedFor] = useState<'shipping' | 'billing'>('shipping');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      fullName: initialValues?.fullName || '',
      phone: initialValues?.phone || '',
      streetAddress: initialValues?.streetAddress || '',
      aptSuite: initialValues?.aptSuite || '',
      city: initialValues?.city || '',
      stateProvince: initialValues?.stateProvince || '',
      postalCode: initialValues?.postalCode || '',
      country: initialValues?.country || 'United States',
      sameAsShipping: initialValues?.sameAsShipping ?? true,
      billingFullName: initialValues?.billingFullName || '',
      billingPhone: initialValues?.billingPhone || '',
      billingStreetAddress: initialValues?.billingStreetAddress || '',
      billingAptSuite: initialValues?.billingAptSuite || '',
      billingCity: initialValues?.billingCity || '',
      billingStateProvince: initialValues?.billingStateProvince || '',
      billingPostalCode: initialValues?.billingPostalCode || '',
      billingCountry: initialValues?.billingCountry || 'United States',
    },
  });

  // Switch cleanly into saved-address mode if saved addresses load asynchronously while form is untouched
  useEffect(() => {
    if (hasSavedAddresses && !userChoseManual && !isDirty && !initialSelection) {
      setMode('saved');
    }
    if (!hasSavedAddresses && mode === 'saved') {
      setMode('manual');
    }
  }, [hasSavedAddresses, userChoseManual, isDirty, initialSelection, mode]);

  // Keep selected IDs valid if savedAddresses refetches and apply backend defaults on initial async load
  useEffect(() => {
    if (!hasSavedAddresses) {
      hasAppliedInitialDefaultsRef.current = false;
      setSelectedShippingId(undefined);
      setSelectedBillingId(undefined);
      return;
    }

    if (!hasAppliedInitialDefaultsRef.current && !initialSelection) {
      hasAppliedInitialDefaultsRef.current = true;
      setSavedSameAsShipping(defaults.sameAsShipping);
    }

    setSelectedShippingId((prev) => {
      if (prev && savedAddresses.some((a) => a.id === prev)) return prev;
      return defaults.shippingId;
    });

    setSelectedBillingId((prev) => {
      if (prev && savedAddresses.some((a) => a.id === prev)) return prev;
      return defaults.billingId;
    });
  }, [
    hasSavedAddresses,
    savedAddresses,
    defaults.shippingId,
    defaults.billingId,
    defaults.sameAsShipping,
    initialSelection,
  ]);

  const sameAsShipping = watch('sameAsShipping');

  const handleManualSubmit = (data: AddressFormData) => {
    onSubmit(data);
    if (onSubmitSelection) {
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
      onSubmitSelection({
        mode: 'manual',
        sameAsShipping: data.sameAsShipping,
        shippingDisplay,
        billingDisplay,
        manualFormData: data,
      });
    }
  };

  const handleSavedContinue = () => {
    const shippingAddr = savedAddresses.find((a) => a.id === selectedShippingId);
    if (!shippingAddr) {
      setSavedSelectionError('Please select a saved shipping address to continue.');
      return;
    }

    const effectiveBillingAddr = savedSameAsShipping
      ? shippingAddr
      : savedAddresses.find((a) => a.id === selectedBillingId);

    if (!effectiveBillingAddr) {
      setSavedSelectionError('Please select a saved billing address to continue.');
      return;
    }

    setSavedSelectionError(null);
    if (onSubmitSelection) {
      onSubmitSelection({
        mode: 'saved',
        shippingAddressId: shippingAddr.id,
        billingAddressId: effectiveBillingAddr.id,
        sameAsShipping: savedSameAsShipping,
        shippingDisplay: shippingAddr.formattedAddress,
        billingDisplay: effectiveBillingAddr.formattedAddress,
      });
    }
  };

  const handleSaveAddressFromDialog = async (request: UserAddressRequest) => {
    if (editingAddress && onUpdateSavedAddress) {
      const updated = await onUpdateSavedAddress(editingAddress.id, request);
      if (assignCreatedFor === 'shipping' || selectedShippingId === updated.id) {
        setSelectedShippingId(updated.id);
      }
      if (assignCreatedFor === 'billing' || selectedBillingId === updated.id) {
        setSelectedBillingId(updated.id);
      }
    } else if (onCreateSavedAddress) {
      const created = await onCreateSavedAddress(request);
      if (assignCreatedFor === 'billing' && !savedSameAsShipping) {
        setSelectedBillingId(created.id);
      } else {
        setSelectedShippingId(created.id);
      }
      setMode('saved');
      setUserChoseManual(false);
    }
    setDialogOpen(false);
    setEditingAddress(null);
    setSavedSelectionError(null);
  };

  const renderSavedAddressCard = (
    addr: UserAddressResponse,
    selected: boolean,
    onSelect: () => void,
    target: 'shipping' | 'billing'
  ) => (
    <div
      key={`${target}-${addr.id}`}
      className={`rounded-xl border p-4 transition-all cursor-pointer ${
        selected
          ? 'border-brand-indigo bg-brand-indigo/5 ring-1 ring-brand-indigo/30'
          : 'border-border bg-card hover:border-muted-foreground/40'
      }`}
      onClick={onSelect}
      data-testid={`checkout-${target}-address-${addr.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
          <input
            type="radio"
            name={`checkout-${target}-address`}
            checked={selected}
            onChange={onSelect}
            className="mt-1 h-4 w-4 text-brand-indigo focus:ring-brand-indigo"
            aria-label={`Select ${addr.label} address for ${addr.recipientName}`}
          />
          <div className="space-y-1 text-xs min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">
                {addr.recipientName}
              </span>
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 gap-1">
                {getAddressLabelIcon(addr.label)}
                <span>{addr.label}</span>
              </Badge>
              {addr.defaultShipping && (
                <Badge variant="cyan" className="text-[10px] py-0 px-1.5">
                  Default Shipping
                </Badge>
              )}
              {addr.defaultBilling && (
                <Badge variant="gradient" className="text-[10px] py-0 px-1.5">
                  Default Billing
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {addr.line1}
              {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state}{' '}
              {addr.postalCode}, {addr.countryCode}
            </p>
            <p className="text-muted-foreground font-mono text-[11px]">{addr.phone}</p>
          </div>
        </label>

        {onUpdateSavedAddress && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setAssignCreatedFor(target);
              setEditingAddress(addr);
              setDialogOpen(true);
            }}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground shrink-0"
            aria-label={`Edit saved address ${addr.id}`}
          >
            <Edit3 className="h-3 w-3 mr-1" />
            Edit
          </Button>
        )}
      </div>
    </div>
  );

  // Saved Addresses Selection View
  if (mode === 'saved' && hasSavedAddresses && onSubmitSelection) {
    return (
      <div className="space-y-6" data-testid="saved-address-selector">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-brand-indigo/25 bg-brand-indigo/5 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-indigo dark:text-brand-cyan mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Saved Address Book Ready
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Your selected address will be locked as an immutable snapshot on this order.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setUserChoseManual(true);
              setMode('manual');
            }}
            data-testid="use-manual-address-button"
          >
            Enter One-Time Address
          </Button>
        </div>

        {savedSelectionError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive flex items-center gap-2"
            data-testid="saved-address-selection-error"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{savedSelectionError}</span>
          </div>
        )}

        {/* Saved Shipping Address Selector */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-border/60">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-indigo/10 text-brand-indigo dark:text-brand-cyan">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Select Shipping Address
                </h2>
                <p className="text-xs text-muted-foreground">
                  {defaults.shippingId
                    ? 'Your default shipping address is preselected.'
                    : 'Choose where your order should be delivered.'}
                </p>
              </div>
            </div>

            {onCreateSavedAddress && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAssignCreatedFor('shipping');
                  setEditingAddress(null);
                  setDialogOpen(true);
                }}
                data-testid="checkout-add-address-button"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add New Address
              </Button>
            )}
          </div>

          <div className="space-y-3" role="radiogroup" aria-label="Saved shipping addresses">
            {savedAddresses.map((addr) =>
              renderSavedAddressCard(
                addr,
                selectedShippingId === addr.id,
                () => {
                  setSelectedShippingId(addr.id);
                  setSavedSelectionError(null);
                },
                'shipping'
              )
            )}
          </div>
        </div>

        {/* Saved Billing Address Selector */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Billing Address
              </h2>
              <p className="text-xs text-muted-foreground">
                Address associated with your payment method
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3 pt-1 text-sm font-medium text-foreground cursor-pointer">
            <input
              type="checkbox"
              id="saved-sameAsShipping"
              checked={savedSameAsShipping}
              onChange={(e) => {
                setSavedSameAsShipping(e.target.checked);
                setSavedSelectionError(null);
              }}
              className="h-4 w-4 rounded border-slate-400 text-brand-indigo focus:ring-brand-indigo"
            />
            <span>Billing address is the same as shipping address</span>
          </label>

          {!savedSameAsShipping && (
            <div
              className="space-y-3 pt-3 border-t border-border/60"
              role="radiogroup"
              aria-label="Saved billing addresses"
              data-testid="saved-billing-address-selector"
            >
              {savedAddresses.map((addr) =>
                renderSavedAddressCard(
                  addr,
                  selectedBillingId === addr.id,
                  () => {
                    setSelectedBillingId(addr.id);
                    setSavedSelectionError(null);
                  },
                  'billing'
                )
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onBackToCart}
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Return to Cart
          </Button>

          <Button
            type="button"
            onClick={handleSavedContinue}
            className="w-full sm:w-auto bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90 transition-opacity"
            data-testid="continue-to-review-saved"
          >
            Continue to Review
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>

        {(onCreateSavedAddress || onUpdateSavedAddress) && (
          <AddressFormDialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) setEditingAddress(null);
            }}
            editingAddress={editingAddress}
            onSubmit={handleSaveAddressFromDialog}
            isSubmitting={isMutatingSavedAddress}
            submitError={savedAddressMutationError}
          />
        )}
      </div>
    );
  }

  // Manual Inline Address Form View (Fallback & Standalone Mode)
  return (
    <form
      onSubmit={handleSubmit(handleManualSubmit)}
      className="space-y-6"
      noValidate
      aria-label="Shipping and Billing Address Form"
      data-testid="address-step-form"
    >
      {/* Non-blocking User Service error banner if saved address lookup failed */}
      {Boolean(savedAddressesError) && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200"
          data-testid="saved-addresses-unavailable-banner"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              <p className="font-semibold">Saved Address Book Temporarily Unavailable</p>
              <p className="opacity-90">
                {parseAddressError(savedAddressesError).message} You can still enter your address below.
              </p>
            </div>
          </div>
          {onRetrySavedAddresses && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetrySavedAddresses}
              data-testid="retry-checkout-addresses"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Switch back / Save option banner */}
      {hasSavedAddresses && onSubmitSelection ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 text-xs text-sky-800 dark:text-sky-300">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
            <div>
              <p className="font-semibold text-sky-900 dark:text-sky-200">
                Order Fulfillment Address
              </p>
              <p className="leading-relaxed">
                Entering a one-time delivery address for this checkout session.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setUserChoseManual(false);
              setMode('saved');
            }}
            data-testid="use-saved-address-button"
          >
            Choose Saved Address
          </Button>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 text-xs text-sky-800 dark:text-sky-300">
          <div className="flex items-start gap-3">
            <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-sky-900 dark:text-sky-200">
                Order Fulfillment Address
              </p>
              <p className="leading-relaxed">
                Addresses are captured inline for this order&apos;s fulfillment snapshot and saga coordination.
                {onCreateSavedAddress
                  ? ' You can also save an address to your account address book for faster future checkouts.'
                  : ' ShopVerse processes delivery details securely per checkout session.'}
              </p>
            </div>
          </div>

          {onCreateSavedAddress && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setAssignCreatedFor('shipping');
                setEditingAddress(null);
                setDialogOpen(true);
              }}
              data-testid="checkout-save-new-address-button"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Save to Address Book
            </Button>
          )}
        </div>
      )}

      {/* Shipping Address Section */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 pb-2 border-b border-border/60">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-indigo/10 text-brand-indigo dark:bg-brand-indigo/20 dark:text-brand-cyan">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Shipping Address</h2>
            <p className="text-xs text-muted-foreground">Where should we deliver your order?</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Full Name */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="fullName" className="text-xs font-medium text-foreground">
              Full Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="fullName"
              placeholder="e.g. Alex Morgan"
              {...register('fullName')}
              error={errors.fullName?.message}
              aria-invalid={Boolean(errors.fullName)}
            />
          </div>

          {/* Phone */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="phone" className="text-xs font-medium text-foreground">
              Phone Number <span className="text-destructive">*</span>
            </label>
            <Input
              id="phone"
              type="tel"
              placeholder="e.g. +1 555-019-2834"
              {...register('phone')}
              error={errors.phone?.message}
              aria-invalid={Boolean(errors.phone)}
            />
          </div>

          {/* Street Address */}
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="streetAddress" className="text-xs font-medium text-foreground">
              Street Address <span className="text-destructive">*</span>
            </label>
            <Input
              id="streetAddress"
              placeholder="e.g. 742 Evergreen Terrace"
              {...register('streetAddress')}
              error={errors.streetAddress?.message}
              aria-invalid={Boolean(errors.streetAddress)}
            />
          </div>

          {/* Apt / Suite */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="aptSuite" className="text-xs font-medium text-foreground">
              Apt, Suite, Unit <span className="text-xs text-muted-foreground">(Optional)</span>
            </label>
            <Input
              id="aptSuite"
              placeholder="e.g. Apt 4B"
              {...register('aptSuite')}
              error={errors.aptSuite?.message}
            />
          </div>

          {/* City */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="city" className="text-xs font-medium text-foreground">
              City <span className="text-destructive">*</span>
            </label>
            <Input
              id="city"
              placeholder="e.g. Springfield"
              {...register('city')}
              error={errors.city?.message}
              aria-invalid={Boolean(errors.city)}
            />
          </div>

          {/* State / Province */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="stateProvince" className="text-xs font-medium text-foreground">
              State / Province <span className="text-destructive">*</span>
            </label>
            <Input
              id="stateProvince"
              placeholder="e.g. OR"
              {...register('stateProvince')}
              error={errors.stateProvince?.message}
              aria-invalid={Boolean(errors.stateProvince)}
            />
          </div>

          {/* Postal Code */}
          <div className="space-y-1.5 sm:col-span-1">
            <label htmlFor="postalCode" className="text-xs font-medium text-foreground">
              Postal / ZIP Code <span className="text-destructive">*</span>
            </label>
            <Input
              id="postalCode"
              placeholder="e.g. 97477"
              {...register('postalCode')}
              error={errors.postalCode?.message}
              aria-invalid={Boolean(errors.postalCode)}
            />
          </div>

          {/* Country */}
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="country" className="text-xs font-medium text-foreground">
              Country <span className="text-destructive">*</span>
            </label>
            <Input
              id="country"
              placeholder="e.g. United States"
              {...register('country')}
              error={errors.country?.message}
              aria-invalid={Boolean(errors.country)}
            />
          </div>
        </div>
      </div>

      {/* Billing Address Toggle & Section */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-cyan/10 text-brand-cyan dark:bg-brand-cyan/20">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Billing Address</h2>
              <p className="text-xs text-muted-foreground">Address associated with your payment method</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <input
            type="checkbox"
            id="sameAsShipping"
            {...register('sameAsShipping')}
            className="h-4 w-4 rounded border-slate-400 text-brand-indigo focus:ring-brand-indigo"
          />
          <label htmlFor="sameAsShipping" className="text-sm font-medium text-foreground cursor-pointer">
            Billing address is the same as shipping address
          </label>
        </div>

        {!sameAsShipping && (
          <div className="pt-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="billing-address-fields">
            {/* Billing Full Name */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingFullName" className="text-xs font-medium text-foreground">
                Billing Full Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingFullName"
                placeholder="e.g. Alex Morgan"
                {...register('billingFullName')}
                error={errors.billingFullName?.message}
                aria-invalid={Boolean(errors.billingFullName)}
              />
            </div>

            {/* Billing Phone */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingPhone" className="text-xs font-medium text-foreground">
                Billing Phone Number <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingPhone"
                type="tel"
                placeholder="e.g. +1 555-019-2834"
                {...register('billingPhone')}
                error={errors.billingPhone?.message}
                aria-invalid={Boolean(errors.billingPhone)}
              />
            </div>

            {/* Billing Street */}
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="billingStreetAddress" className="text-xs font-medium text-foreground">
                Billing Street Address <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingStreetAddress"
                placeholder="e.g. 100 Main Street"
                {...register('billingStreetAddress')}
                error={errors.billingStreetAddress?.message}
                aria-invalid={Boolean(errors.billingStreetAddress)}
              />
            </div>

            {/* Billing Apt / Suite */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingAptSuite" className="text-xs font-medium text-foreground">
                Billing Apt / Suite <span className="text-xs text-muted-foreground">(Optional)</span>
              </label>
              <Input
                id="billingAptSuite"
                placeholder="e.g. Suite 200"
                {...register('billingAptSuite')}
                error={errors.billingAptSuite?.message}
              />
            </div>

            {/* Billing City */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingCity" className="text-xs font-medium text-foreground">
                Billing City <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingCity"
                placeholder="e.g. New York"
                {...register('billingCity')}
                error={errors.billingCity?.message}
                aria-invalid={Boolean(errors.billingCity)}
              />
            </div>

            {/* Billing State */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingStateProvince" className="text-xs font-medium text-foreground">
                Billing State / Province <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingStateProvince"
                placeholder="e.g. NY"
                {...register('billingStateProvince')}
                error={errors.billingStateProvince?.message}
                aria-invalid={Boolean(errors.billingStateProvince)}
              />
            </div>

            {/* Billing Postal */}
            <div className="space-y-1.5 sm:col-span-1">
              <label htmlFor="billingPostalCode" className="text-xs font-medium text-foreground">
                Billing Postal / ZIP Code <span className="text-destructive">*</span>
              </label>
              <Input
                id="billingPostalCode"
                placeholder="e.g. 10001"
                {...register('billingPostalCode')}
                error={errors.billingPostalCode?.message}
                aria-invalid={Boolean(errors.billingPostalCode)}
              />
            </div>

            {/* Billing Country */}
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="billingCountry" className="text-xs font-medium text-foreground">
                Billing Country
              </label>
              <Input
                id="billingCountry"
                placeholder="e.g. United States"
                {...register('billingCountry')}
                error={errors.billingCountry?.message}
              />
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBackToCart}
          className="w-full sm:w-auto"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Return to Cart
        </Button>

        <Button
          type="submit"
          className="w-full sm:w-auto bg-gradient-to-r from-brand-indigo to-brand-cyan text-white hover:opacity-90 transition-opacity"
        >
          Continue to Review
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      {(onCreateSavedAddress || onUpdateSavedAddress) && (
        <AddressFormDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingAddress(null);
          }}
          editingAddress={editingAddress}
          onSubmit={handleSaveAddressFromDialog}
          isSubmitting={isMutatingSavedAddress}
          submitError={savedAddressMutationError}
        />
      )}
    </form>
  );
};

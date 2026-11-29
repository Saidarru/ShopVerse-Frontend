import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Home, MapPin, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  ADDRESS_LABELS,
  userAddressFormSchema,
  type UserAddressFormData,
} from '../schemas/userAddressSchema';
import type { AddressLabel, UserAddressRequest, UserAddressResponse } from '../types/addressTypes';
import { parseAddressError } from '../utils/addressErrors';

export interface AddressFormProps {
  initialAddress?: UserAddressResponse | null;
  defaultShippingChecked?: boolean;
  defaultBillingChecked?: boolean;
  onSubmit: (request: UserAddressRequest) => Promise<void> | void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  submitError?: unknown | null;
  submitLabel?: string;
}

const LABEL_OPTIONS: Array<{ value: AddressLabel; title: string; icon: React.ReactNode }> = [
  { value: 'HOME', title: 'Home', icon: <Home className="h-3.5 w-3.5" /> },
  { value: 'WORK', title: 'Work', icon: <Briefcase className="h-3.5 w-3.5" /> },
  { value: 'OTHER', title: 'Other', icon: <MapPin className="h-3.5 w-3.5" /> },
];

export const AddressForm: React.FC<AddressFormProps> = ({
  initialAddress,
  defaultShippingChecked = false,
  defaultBillingChecked = false,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitError = null,
  submitLabel,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<UserAddressFormData>({
    resolver: zodResolver(userAddressFormSchema),
    defaultValues: {
      label: initialAddress?.label ?? 'HOME',
      recipientName: initialAddress?.recipientName ?? '',
      phone: initialAddress?.phone ?? '',
      line1: initialAddress?.line1 ?? '',
      line2: initialAddress?.line2 ?? '',
      city: initialAddress?.city ?? '',
      state: initialAddress?.state ?? '',
      postalCode: initialAddress?.postalCode ?? '',
      countryCode: initialAddress?.countryCode ?? 'US',
      defaultShipping: initialAddress?.defaultShipping ?? defaultShippingChecked,
      defaultBilling: initialAddress?.defaultBilling ?? defaultBillingChecked,
    },
  });

  const selectedLabel = watch('label');
  const parsedError = submitError ? parseAddressError(submitError) : null;

  useEffect(() => {
    if (!parsedError?.fieldErrors) return;
    const validFields: Array<keyof UserAddressFormData> = [
      'label',
      'recipientName',
      'phone',
      'line1',
      'line2',
      'city',
      'state',
      'postalCode',
      'countryCode',
    ];
    for (const [field, msg] of Object.entries(parsedError.fieldErrors)) {
      if (validFields.includes(field as keyof UserAddressFormData)) {
        setError(field as keyof UserAddressFormData, { message: msg });
      }
    }
  }, [parsedError, setError]);

  const handleFormSubmit = async (data: UserAddressFormData) => {
    const payload: UserAddressRequest = {
      label: ADDRESS_LABELS.includes(data.label) ? data.label : 'HOME',
      recipientName: data.recipientName.trim(),
      phone: data.phone.trim(),
      line1: data.line1.trim(),
      line2: data.line2 && data.line2.trim().length > 0 ? data.line2.trim() : undefined,
      city: data.city.trim(),
      state: data.state.trim(),
      postalCode: data.postalCode.trim(),
      countryCode: data.countryCode.trim().toUpperCase(),
      defaultShipping: Boolean(data.defaultShipping),
      defaultBilling: Boolean(data.defaultBilling),
    };
    await onSubmit(payload);
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-4"
      noValidate
      aria-label={initialAddress ? 'Edit Saved Address Form' : 'Add Saved Address Form'}
      data-testid="saved-address-form"
    >
      {parsedError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2.5"
          data-testid="address-form-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{parsedError.message}</span>
        </div>
      )}

      {/* Label Selector */}
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-foreground block">
          Address Label
        </span>
        <div
          className="grid grid-cols-3 gap-2"
          role="radiogroup"
          aria-label="Address Label"
        >
          {LABEL_OPTIONS.map((option) => {
            const isSelected = selectedLabel === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setValue('label', option.value, { shouldValidate: true })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? 'border-brand-indigo bg-brand-indigo/10 text-brand-indigo dark:text-brand-cyan shadow-sm'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground hover:border-muted-foreground/40'
                }`}
                data-testid={`address-label-${option.value}`}
              >
                {option.icon}
                <span>{option.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Recipient Name */}
        <div className="space-y-1.5">
          <label htmlFor="addr-recipientName" className="text-xs font-medium text-foreground">
            Recipient Name <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-recipientName"
            placeholder="e.g. Jane Doe"
            {...register('recipientName')}
            error={errors.recipientName?.message}
            aria-invalid={Boolean(errors.recipientName)}
          />
        </div>

        {/* Phone */}
        <div className="space-y-1.5">
          <label htmlFor="addr-phone" className="text-xs font-medium text-foreground">
            Phone Number <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-phone"
            type="tel"
            placeholder="e.g. +1-555-010-2000"
            {...register('phone')}
            error={errors.phone?.message}
            aria-invalid={Boolean(errors.phone)}
          />
        </div>

        {/* Address Line 1 */}
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="addr-line1" className="text-xs font-medium text-foreground">
            Address Line 1 <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-line1"
            placeholder="Street address, P.O. box, company name"
            {...register('line1')}
            error={errors.line1?.message}
            aria-invalid={Boolean(errors.line1)}
          />
        </div>

        {/* Address Line 2 */}
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="addr-line2" className="text-xs font-medium text-foreground">
            Address Line 2{' '}
            <span className="text-muted-foreground font-normal">
              (Optional — Apt, suite, floor, building)
            </span>
          </label>
          <Input
            id="addr-line2"
            placeholder="e.g. Apt 4B"
            {...register('line2')}
            error={errors.line2?.message}
            aria-invalid={Boolean(errors.line2)}
          />
        </div>

        {/* City */}
        <div className="space-y-1.5">
          <label htmlFor="addr-city" className="text-xs font-medium text-foreground">
            City <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-city"
            placeholder="e.g. Springfield"
            {...register('city')}
            error={errors.city?.message}
            aria-invalid={Boolean(errors.city)}
          />
        </div>

        {/* State / Province */}
        <div className="space-y-1.5">
          <label htmlFor="addr-state" className="text-xs font-medium text-foreground">
            State / Province <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-state"
            placeholder="e.g. OR"
            {...register('state')}
            error={errors.state?.message}
            aria-invalid={Boolean(errors.state)}
          />
        </div>

        {/* Postal Code */}
        <div className="space-y-1.5">
          <label htmlFor="addr-postalCode" className="text-xs font-medium text-foreground">
            Postal / ZIP Code <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-postalCode"
            placeholder="e.g. 97477"
            {...register('postalCode')}
            error={errors.postalCode?.message}
            aria-invalid={Boolean(errors.postalCode)}
          />
        </div>

        {/* Country Code (ISO-2) */}
        <div className="space-y-1.5">
          <label htmlFor="addr-countryCode" className="text-xs font-medium text-foreground">
            Country Code (2-letter ISO) <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-countryCode"
            placeholder="US"
            maxLength={2}
            className="uppercase font-mono"
            {...register('countryCode')}
            error={errors.countryCode?.message}
            aria-invalid={Boolean(errors.countryCode)}
          />
        </div>
      </div>

      {/* Default Flags */}
      <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 space-y-2.5">
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            id="addr-defaultShipping"
            {...register('defaultShipping')}
            className="h-4 w-4 rounded border-slate-500 text-brand-indigo focus:ring-brand-indigo"
          />
          <span>Set as default shipping address</span>
        </label>
        <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
          <input
            type="checkbox"
            id="addr-defaultBilling"
            {...register('defaultBilling')}
            className="h-4 w-4 rounded border-slate-500 text-brand-indigo focus:ring-brand-indigo"
          />
          <span>Set as default billing address</span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          variant="gradient"
          isLoading={isSubmitting}
          data-testid="save-address-submit"
        >
          {submitLabel || (initialAddress ? 'Save Changes' : 'Save Address')}
        </Button>
      </div>
    </form>
  );
};

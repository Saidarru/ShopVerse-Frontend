import { z } from 'zod';

const phoneRegex = /^[+0-9\s\-().]{7,20}$/;

export const addressFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    phone: z
      .string()
      .trim()
      .min(7, 'Phone number must be at least 7 digits')
      .max(20, 'Phone number cannot exceed 20 characters')
      .regex(phoneRegex, 'Please enter a valid phone number'),
    streetAddress: z
      .string()
      .trim()
      .min(5, 'Street address must be at least 5 characters')
      .max(200, 'Street address cannot exceed 200 characters'),
    aptSuite: z
      .string()
      .trim()
      .max(100, 'Apt / Suite cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
    city: z
      .string()
      .trim()
      .min(2, 'City must be at least 2 characters')
      .max(100, 'City cannot exceed 100 characters'),
    stateProvince: z
      .string()
      .trim()
      .min(2, 'State / Province is required')
      .max(100, 'State / Province cannot exceed 100 characters'),
    postalCode: z
      .string()
      .trim()
      .min(3, 'Postal code must be at least 3 characters')
      .max(20, 'Postal code cannot exceed 20 characters'),
    country: z
      .string()
      .trim()
      .min(2, 'Country is required')
      .max(100, 'Country cannot exceed 100 characters')
      .default('United States'),

    // Toggle for matching billing address
    sameAsShipping: z.boolean().default(true),

    // Dedicated billing address fields
    billingFullName: z
      .string()
      .trim()
      .max(100, 'Billing name cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
    billingPhone: z
      .string()
      .trim()
      .max(20, 'Billing phone cannot exceed 20 characters')
      .optional()
      .or(z.literal('')),
    billingStreetAddress: z
      .string()
      .trim()
      .max(200, 'Billing street address cannot exceed 200 characters')
      .optional()
      .or(z.literal('')),
    billingAptSuite: z
      .string()
      .trim()
      .max(100, 'Billing apt / suite cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
    billingCity: z
      .string()
      .trim()
      .max(100, 'Billing city cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
    billingStateProvince: z
      .string()
      .trim()
      .max(100, 'Billing state / province cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
    billingPostalCode: z
      .string()
      .trim()
      .max(20, 'Billing postal code cannot exceed 20 characters')
      .optional()
      .or(z.literal('')),
    billingCountry: z
      .string()
      .trim()
      .max(100, 'Billing country cannot exceed 100 characters')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (!data.sameAsShipping) {
      if (!data.billingFullName || data.billingFullName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Billing full name must be at least 2 characters',
          path: ['billingFullName'],
        });
      }
      if (
        !data.billingPhone ||
        data.billingPhone.trim().length < 7 ||
        !phoneRegex.test(data.billingPhone.trim())
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Please enter a valid billing phone number',
          path: ['billingPhone'],
        });
      }
      if (!data.billingStreetAddress || data.billingStreetAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Billing street address must be at least 5 characters',
          path: ['billingStreetAddress'],
        });
      }
      if (!data.billingCity || data.billingCity.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Billing city is required',
          path: ['billingCity'],
        });
      }
      if (!data.billingStateProvince || data.billingStateProvince.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Billing state / province is required',
          path: ['billingStateProvince'],
        });
      }
      if (!data.billingPostalCode || data.billingPostalCode.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Billing postal code is required',
          path: ['billingPostalCode'],
        });
      }
    }
  });

export type AddressFormData = z.infer<typeof addressFormSchema>;

export interface AddressComponents {
  fullName: string;
  phone: string;
  streetAddress: string;
  aptSuite?: string | null;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

/**
 * Formats structured address components into the single 1-500 character string
 * accepted by the ShopVerse backend CheckoutRequest and CreateOrderRequest DTOs.
 */
export function formatAddressToString(address: AddressComponents): string {
  const parts = [
    address.fullName.trim(),
    address.phone.trim(),
    address.streetAddress.trim() + (address.aptSuite?.trim() ? `, ${address.aptSuite.trim()}` : ''),
    address.city.trim(),
    `${address.stateProvince.trim()} ${address.postalCode.trim()}`,
    address.country.trim() || 'United States',
  ].filter(Boolean);

  const formatted = parts.join(', ');
  // Backend validation constraint: @Size(max = 500)
  return formatted.length > 500 ? formatted.slice(0, 500) : formatted;
}

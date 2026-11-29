import { z } from 'zod';

/**
 * Matches backend UserAddressRequest validation pattern:
 * @Pattern(regexp = "^\\+?[0-9\\s\\-()]{7,25}$")
 */
export const USER_ADDRESS_PHONE_REGEX = /^\+?[0-9\s\-()]{7,25}$/;

/**
 * Matches backend UserAddressRequest countryCode pattern:
 * @Pattern(regexp = "^[A-Z]{2}$")
 */
export const USER_ADDRESS_COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

export const ADDRESS_LABELS = ['HOME', 'WORK', 'OTHER'] as const;

export const userAddressFormSchema = z.object({
  label: z.enum(ADDRESS_LABELS).default('HOME'),
  recipientName: z
    .string()
    .trim()
    .min(1, 'Recipient name is required')
    .max(120, 'Recipient name cannot exceed 120 characters'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be between 7 and 25 characters')
    .max(25, 'Phone number cannot exceed 25 characters')
    .regex(USER_ADDRESS_PHONE_REGEX, 'Phone number format is invalid'),
  line1: z
    .string()
    .trim()
    .min(1, 'Address line 1 is required')
    .max(200, 'Address line 1 cannot exceed 200 characters'),
  line2: z
    .string()
    .trim()
    .max(200, 'Address line 2 cannot exceed 200 characters')
    .optional()
    .or(z.literal('')),
  city: z
    .string()
    .trim()
    .min(1, 'City is required')
    .max(100, 'City cannot exceed 100 characters'),
  state: z
    .string()
    .trim()
    .min(1, 'State or province is required')
    .max(100, 'State cannot exceed 100 characters'),
  postalCode: z
    .string()
    .trim()
    .min(1, 'Postal code is required')
    .max(30, 'Postal code cannot exceed 30 characters'),
  countryCode: z
    .string()
    .trim()
    .transform((val) => val.toUpperCase())
    .refine((val) => USER_ADDRESS_COUNTRY_CODE_REGEX.test(val), {
      message: 'Country code must be a 2-letter ISO code (e.g. US, IN)',
    }),
  defaultShipping: z.boolean().default(false),
  defaultBilling: z.boolean().default(false),
});

export type UserAddressFormData = z.infer<typeof userAddressFormSchema>;

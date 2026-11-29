import { z } from 'zod';

const PHONE_REGEX = /^\+?[0-9. ()-]{7,20}$/;

export const adminCreateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be between 2 and 100 characters.')
    .max(100, 'Name must not exceed 100 characters.'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .max(255, 'Email must not exceed 255 characters.'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number must not exceed 20 characters.')
    .regex(PHONE_REGEX, 'Phone must contain 7 to 20 valid characters (+, digits, spaces, (), -).'),
  password: z
    .string()
    .min(8, 'Password must be between 8 and 100 characters.')
    .max(100, 'Password must not exceed 100 characters.'),
});

export type AdminCreateUserFormValues = z.infer<typeof adminCreateUserSchema>;

export const adminEditUserProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be between 2 and 100 characters.')
    .max(100, 'Name must not exceed 100 characters.'),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number must not exceed 20 characters.')
    .refine(
      (val) => val.length === 0 || PHONE_REGEX.test(val),
      'Leave blank or enter 7 to 20 valid phone characters (+, digits, spaces, (), -).'
    ),
});

export type AdminEditUserProfileFormValues = z.infer<typeof adminEditUserProfileSchema>;

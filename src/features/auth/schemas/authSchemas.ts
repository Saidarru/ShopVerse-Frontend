import { z } from 'zod';

/**
 * Zod validation schema for customer and admin login
 * Aligns with backend LoginRequest constraints
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .max(255, 'Email cannot exceed 255 characters'),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(100, 'Password cannot exceed 100 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

/**
 * Phone number validation pattern matching backend UserRegistrationRequest regex:
 * ^\+?[0-9. ()-]{7,20}$
 */
const phoneRegex = /^\+?[0-9. ()-]{7,20}$/;

/**
 * Zod validation schema for customer registration
 * Aligns with backend UserRegistrationRequest constraints
 */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Please enter a valid email address')
    .max(255, 'Email cannot exceed 255 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .max(20, 'Phone number cannot exceed 20 characters')
    .regex(phoneRegex, 'Phone number must be a valid international format (7-20 digits)'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password cannot exceed 100 characters'),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

/**
 * Optional phone regex allowing blank or valid international phone format:
 * ^$|^\+?[0-9. ()-]{7,20}$
 */
const optionalPhoneRegex = /^$|^\+?[0-9. ()-]{7,20}$/;

/**
 * Zod validation schema for customer profile updates
 * Aligns with backend UserProfileUpdateRequest constraints
 */
export const profileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .max(20, 'Phone number cannot exceed 20 characters')
    .regex(optionalPhoneRegex, 'Phone number must be a valid international format or empty')
    .optional(),
});

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>;

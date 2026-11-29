import { z } from 'zod';

const SKU_REGEX = /^[A-Za-z0-9_-]+$/;

export const adminCreateProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(150, 'Product name must not exceed 150 characters.'),
  sku: z
    .string()
    .trim()
    .min(2, 'SKU must be between 2 and 100 characters.')
    .max(100, 'SKU must not exceed 100 characters.')
    .regex(SKU_REGEX, 'SKU may only contain letters, numbers, hyphens, and underscores.'),
  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(100, 'Category must not exceed 100 characters.'),
  price: z.coerce
    .number({ invalid_type_error: 'Enter a valid numeric price.' })
    .min(0.01, 'Price must be at least 0.01.'),
  stockQuantity: z.coerce
    .number({ invalid_type_error: 'Enter a valid integer stock quantity.' })
    .int('Stock quantity must be a whole number.')
    .min(0, 'Stock quantity must be zero or greater.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must not exceed 2000 characters.')
    .optional()
    .default(''),
});

export type AdminCreateProductFormValues = z.infer<typeof adminCreateProductSchema>;

export const adminEditProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .max(150, 'Product name must not exceed 150 characters.'),
  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(100, 'Category must not exceed 100 characters.'),
  price: z.coerce
    .number({ invalid_type_error: 'Enter a valid numeric price.' })
    .min(0.01, 'Price must be at least 0.01.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must not exceed 2000 characters.')
    .optional()
    .default(''),
});

export type AdminEditProductFormValues = z.infer<typeof adminEditProductSchema>;

export const adminStockAdjustmentSchema = z.object({
  delta: z.coerce
    .number({ invalid_type_error: 'Enter a non-zero integer delta.' })
    .int('Stock delta must be a whole number.')
    .refine((value) => value !== 0, 'Delta cannot be zero.'),
  reason: z
    .string()
    .trim()
    .min(1, 'Audit reason is required for stock adjustments.')
    .max(500, 'Reason must not exceed 500 characters.'),
});

export type AdminStockAdjustmentFormValues = z.infer<typeof adminStockAdjustmentSchema>;

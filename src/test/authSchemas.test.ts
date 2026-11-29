import { describe, expect, it } from 'vitest';
import {
  loginSchema,
  profileUpdateSchema,
  registerSchema,
} from '@/features/auth/schemas/authSchemas';

describe('authSchemas — Zod Validation Foundation', () => {
  describe('loginSchema', () => {
    it('accepts valid customer and admin credentials', () => {
      const validPayload = {
        email: 'customer@example.com',
        password: 'ValidPassword123!',
      };
      const result = loginSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('customer@example.com');
        expect(result.data.password).toBe('ValidPassword123!');
      }
    });

    it('trims whitespace around email', () => {
      const payload = {
        email: '  admin@shopverse.com  ',
        password: 'Password123!',
      };
      const result = loginSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('admin@shopverse.com');
      }
    });

    it('rejects empty or whitespace-only email', () => {
      const payload = {
        email: '   ',
        password: 'Password123!',
      };
      const result = loginSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/email is required/i);
      }
    });

    it('rejects invalid email formats', () => {
      const invalidEmails = ['not-an-email', 'missing@domain', '@no-local.com', 'spaces in@email.com'];
      for (const email of invalidEmails) {
        const result = loginSchema.safeParse({ email, password: 'password123' });
        expect(result.success).toBe(false);
      }
    });

    it('rejects missing or empty password', () => {
      const payload = {
        email: 'user@example.com',
        password: '',
      };
      const result = loginSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toMatch(/password is required/i);
      }
    });
  });

  describe('registerSchema', () => {
    const validRegistration = {
      name: 'Rose Tyler',
      email: 'rose.tyler@example.com',
      phone: '+1-555-0199',
      password: 'SecurePassword123!',
    };

    it('accepts valid registration payload matching backend UserRegistrationRequest', () => {
      const result = registerSchema.safeParse(validRegistration);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Rose Tyler');
        expect(result.data.email).toBe('rose.tyler@example.com');
        expect(result.data.phone).toBe('+1-555-0199');
      }
    });

    it('rejects names shorter than 2 characters or longer than 100 characters', () => {
      expect(registerSchema.safeParse({ ...validRegistration, name: 'A' }).success).toBe(false);
      expect(registerSchema.safeParse({ ...validRegistration, name: 'A'.repeat(101) }).success).toBe(false);
      expect(registerSchema.safeParse({ ...validRegistration, name: 'Al' }).success).toBe(true);
    });

    it('validates phone numbers against backend international regex ^\\+?[0-9. ()-]{7,20}$', () => {
      // Valid international formats
      const validPhones = [
        '+1-555-0199',
        '+44 20 7946 0999',
        '0987654321',
        '(555) 123-4567',
        '+91.98765.43210',
      ];
      for (const phone of validPhones) {
        const result = registerSchema.safeParse({ ...validRegistration, phone });
        expect(result.success).toBe(true);
      }

      // Invalid formats (letters, too short, too long)
      const invalidPhones = ['abc12345', '12345', '1'.repeat(25), 'phone#1234'];
      for (const phone of invalidPhones) {
        const result = registerSchema.safeParse({ ...validRegistration, phone });
        expect(result.success).toBe(false);
      }
    });

    it('enforces minimum 8 character password constraint', () => {
      expect(registerSchema.safeParse({ ...validRegistration, password: 'short' }).success).toBe(false);
      expect(registerSchema.safeParse({ ...validRegistration, password: '1234567' }).success).toBe(false);
      expect(registerSchema.safeParse({ ...validRegistration, password: '12345678' }).success).toBe(true);
    });

    it('rejects passwords longer than 100 characters', () => {
      expect(registerSchema.safeParse({ ...validRegistration, password: 'P'.repeat(101) }).success).toBe(false);
    });
  });

  describe('profileUpdateSchema', () => {
    it('accepts valid partial name and phone updates', () => {
      const payload = {
        name: 'Martha Jones',
        phone: '+44 20 7946 0111',
      };
      const result = profileUpdateSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('accepts empty object (all fields optional in partial updates)', () => {
      const result = profileUpdateSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('accepts empty string for phone number to clear contact', () => {
      const result = profileUpdateSchema.safeParse({ phone: '' });
      expect(result.success).toBe(true);
    });

    it('rejects invalid phone string when provided', () => {
      const result = profileUpdateSchema.safeParse({ phone: 'invalid-phone-num' });
      expect(result.success).toBe(false);
    });

    it('rejects name shorter than 2 characters when provided', () => {
      const result = profileUpdateSchema.safeParse({ name: 'J' });
      expect(result.success).toBe(false);
    });
  });
});

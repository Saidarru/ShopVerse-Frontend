import { describe, it, expect } from 'vitest';
import {
  addressFormSchema,
  formatAddressToString,
} from '@/features/checkout/schemas/addressSchema';

describe('Package F5.2: Address Entry Schema & Formatting Validation', () => {
  const validShippingData = {
    fullName: 'Jane Doe',
    phone: '+1 555-234-5678',
    streetAddress: '123 Market Street',
    aptSuite: 'Apt 2B',
    city: 'San Francisco',
    stateProvince: 'CA',
    postalCode: '94105',
    country: 'United States',
    sameAsShipping: true,
  };

  it('validates a complete and correct shipping address when sameAsShipping is true', () => {
    const result = addressFormSchema.safeParse(validShippingData);
    expect(result.success).toBe(true);
  });

  it('rejects short fullName (< 2 characters)', () => {
    const result = addressFormSchema.safeParse({
      ...validShippingData,
      fullName: 'J',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('at least 2 characters');
    }
  });

  it('rejects invalid or too short phone numbers', () => {
    const result = addressFormSchema.safeParse({
      ...validShippingData,
      phone: '1234',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('at least 7 digits');
    }
  });

  it('rejects short street address (< 5 characters)', () => {
    const result = addressFormSchema.safeParse({
      ...validShippingData,
      streetAddress: 'St',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('at least 5 characters');
    }
  });

  it('requires dedicated billing fields when sameAsShipping is false', () => {
    const result = addressFormSchema.safeParse({
      ...validShippingData,
      sameAsShipping: false,
      billingFullName: '',
      billingPhone: '',
      billingStreetAddress: '',
      billingCity: '',
      billingStateProvince: '',
      billingPostalCode: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((i) => i.path[0]);
      expect(paths).toContain('billingFullName');
      expect(paths).toContain('billingPhone');
      expect(paths).toContain('billingStreetAddress');
      expect(paths).toContain('billingCity');
      expect(paths).toContain('billingStateProvince');
      expect(paths).toContain('billingPostalCode');
    }
  });

  it('accepts valid distinct billing fields when sameAsShipping is false', () => {
    const result = addressFormSchema.safeParse({
      ...validShippingData,
      sameAsShipping: false,
      billingFullName: 'Acme Corporation',
      billingPhone: '+1 555-987-6543',
      billingStreetAddress: '500 Finance Way',
      billingAptSuite: 'Suite 1000',
      billingCity: 'New York',
      billingStateProvince: 'NY',
      billingPostalCode: '10001',
      billingCountry: 'United States',
    });

    expect(result.success).toBe(true);
  });

  describe('formatAddressToString', () => {
    it('formats all components into a comma-separated address string', () => {
      const formatted = formatAddressToString({
        fullName: 'Jane Doe',
        phone: '+1 555-234-5678',
        streetAddress: '123 Market Street',
        aptSuite: 'Apt 2B',
        city: 'San Francisco',
        stateProvince: 'CA',
        postalCode: '94105',
        country: 'United States',
      });

      expect(formatted).toBe(
        'Jane Doe, +1 555-234-5678, 123 Market Street, Apt 2B, San Francisco, CA 94105, United States'
      );
    });

    it('formats correctly without optional aptSuite', () => {
      const formatted = formatAddressToString({
        fullName: 'John Smith',
        phone: '555-0199',
        streetAddress: '742 Evergreen Terrace',
        city: 'Springfield',
        stateProvince: 'OR',
        postalCode: '97477',
        country: 'United States',
      });

      expect(formatted).toBe(
        'John Smith, 555-0199, 742 Evergreen Terrace, Springfield, OR 97477, United States'
      );
    });

    it('enforces backend @Size(max = 500) limit by truncating overly long inputs', () => {
      const longAddress = {
        fullName: 'A'.repeat(100),
        phone: '1234567890',
        streetAddress: 'B'.repeat(300),
        aptSuite: 'C'.repeat(100),
        city: 'D'.repeat(50),
        stateProvince: 'E'.repeat(50),
        postalCode: '12345',
        country: 'United States',
      };

      const formatted = formatAddressToString(longAddress);
      expect(formatted.length).toBeLessThanOrEqual(500);
    });
  });
});

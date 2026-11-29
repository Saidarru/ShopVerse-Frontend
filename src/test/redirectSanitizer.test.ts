import { describe, expect, it } from 'vitest';
import {
  isSafeInternalRedirect,
  getSafeRedirectDestination,
} from '@/features/auth/utils/redirectSanitizer';

describe('Login Redirect Sanitizer & Security Validator (Item 3)', () => {
  describe('isSafeInternalRedirect', () => {
    it('accepts safe relative internal routes', () => {
      expect(isSafeInternalRedirect('/')).toBe(true);
      expect(isSafeInternalRedirect('/profile')).toBe(true);
      expect(isSafeInternalRedirect('/orders/42')).toBe(true);
      expect(isSafeInternalRedirect('/products?category=smartphones&sort=asc')).toBe(true);
      expect(isSafeInternalRedirect('/checkout#step-2')).toBe(true);
    });

    it('rejects external absolute URLs with http or https', () => {
      expect(isSafeInternalRedirect('https://malicious.com')).toBe(false);
      expect(isSafeInternalRedirect('http://malicious.com')).toBe(false);
      expect(isSafeInternalRedirect('https://evil.com/phish?target=shopverse')).toBe(false);
      expect(isSafeInternalRedirect('ftp://files.example.com')).toBe(false);
    });

    it('rejects protocol-relative URLs', () => {
      expect(isSafeInternalRedirect('//evil.com')).toBe(false);
      expect(isSafeInternalRedirect('//attacker.org/steal')).toBe(false);
    });

    it('rejects backslash bypass attempts', () => {
      expect(isSafeInternalRedirect('/\\evil.com')).toBe(false);
      expect(isSafeInternalRedirect('/\\')).toBe(false);
      expect(isSafeInternalRedirect('/path\\to\\danger')).toBe(false);
    });

    it('rejects unsafe schemes (javascript, data, vbscript)', () => {
      expect(isSafeInternalRedirect('javascript:alert(1)')).toBe(false);
      expect(isSafeInternalRedirect('/javascript:alert(1)')).toBe(false);
      expect(isSafeInternalRedirect('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isSafeInternalRedirect('vbscript:msgbox(1)')).toBe(false);
    });

    it('rejects URL-encoded unsafe scheme payloads', () => {
      expect(isSafeInternalRedirect('%6a%61%76%61%73%63%72%69%70%74%3aalert(1)')).toBe(false);
    });

    it('rejects authentication loop destinations (/login and /register)', () => {
      expect(isSafeInternalRedirect('/login')).toBe(false);
      expect(isSafeInternalRedirect('/register')).toBe(false);
    });

    it('rejects non-string or empty inputs', () => {
      expect(isSafeInternalRedirect('')).toBe(false);
      expect(isSafeInternalRedirect('   ')).toBe(false);
      expect(isSafeInternalRedirect(null)).toBe(false);
      expect(isSafeInternalRedirect(undefined)).toBe(false);
      expect(isSafeInternalRedirect(123)).toBe(false);
    });
  });

  describe('getSafeRedirectDestination', () => {
    it('restores valid location.state.from object with search and hash', () => {
      const location = {
        state: {
          from: {
            pathname: '/orders/101',
            search: '?tab=tracking',
            hash: '#carrier',
          },
        },
      };
      expect(getSafeRedirectDestination(location)).toBe('/orders/101?tab=tracking#carrier');
    });

    it('restores valid location.state.from string', () => {
      const location = {
        state: {
          from: '/profile',
        },
      };
      expect(getSafeRedirectDestination(location)).toBe('/profile');
    });

    it('restores destination from ?redirect= query param when location.state is absent', () => {
      const location = {
        search: '?redirect=/admin/products',
      };
      expect(getSafeRedirectDestination(location)).toBe('/admin/products');
    });

    it('restores destination from ?returnUrl= query param', () => {
      const location = {
        search: '?returnUrl=/cart',
      };
      expect(getSafeRedirectDestination(location)).toBe('/cart');
    });

    it('prioritizes location.state.from over query parameters', () => {
      const location = {
        state: { from: '/checkout' },
        search: '?redirect=/products',
      };
      expect(getSafeRedirectDestination(location)).toBe('/checkout');
    });

    it('rejects malicious external url in query param and falls back to default', () => {
      const location = {
        search: '?redirect=https://evil.attacker.com',
      };
      expect(getSafeRedirectDestination(location, '/')).toBe('/');
    });

    it('rejects protocol-relative url in location.state and falls back to default', () => {
      const location = {
        state: { from: '//phishing.site' },
      };
      expect(getSafeRedirectDestination(location, '/')).toBe('/');
    });

    it('returns provided fallback when no destination is specified', () => {
      expect(getSafeRedirectDestination({}, '/custom-fallback')).toBe('/custom-fallback');
    });
  });
});

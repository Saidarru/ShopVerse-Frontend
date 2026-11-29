import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { useAuth } from '@/hooks/useAuth';

vi.mock('@/hooks/useAuth');

describe('Authentication Split-Screen Layout & Visual Polish', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isAdmin: false,
      status: 'UNAUTHENTICATED',
      login: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });
  });

  describe('Login Page Split-Screen Layout', () => {
    it('renders desktop promotional panel with approved heading, supporting copy, and brand quote', () => {
      render(
        <MemoryRouter>
          <AuthLayout>
            <LoginPage />
          </AuthLayout>
        </MemoryRouter>
      );

      // 1. Promotional Heading & Supporting Copy on desktop panel
      expect(
        screen.getByRole('heading', { name: /your next great find is just a click away\./i })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /discover products, explore collections and enjoy a smoother shopping experience with shopverse\./i
        )
      ).toBeInTheDocument();

      // 2. Required Brand Quote (replacing catalogue product collage)
      expect(
        screen.getByText(/“Great finds\. Better experiences\. Shopping made simple\.”/i)
      ).toBeInTheDocument();

      // 3. Invariant: Zero catalogue products, mock product names, prices, or ratings on auth page
      expect(screen.queryByText(/AetherSound/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/ChronoPulse/i)).not.toBeInTheDocument();
      expect(screen.queryByText('$349.99')).not.toBeInTheDocument();
      expect(screen.queryByText(/in stock/i)).not.toBeInTheDocument();

      // 4. Trust highlights
      expect(screen.getByText('Buyer Protected')).toBeInTheDocument();
      expect(screen.getByText('Tracked Shipping')).toBeInTheDocument();
      expect(screen.getByText('Instant Checkout')).toBeInTheDocument();

      // 5. Right Column: Form Header & Subtitle
      expect(screen.getByRole('heading', { name: /^welcome back$/i })).toBeInTheDocument();
      expect(
        screen.getByText(/sign in to your account to continue shopping with shopverse\./i)
      ).toBeInTheDocument();

      // 6. Invariant: Zero claims about saved items or wishlist
      expect(screen.queryByText(/saved items/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/wishlist/i)).not.toBeInTheDocument();

      // 7. Invariant: Zero fake forgot-password links
      expect(screen.queryByRole('link', { name: /forgot password/i })).not.toBeInTheDocument();

      // 8. Header brand and navigation preserved
      expect(screen.getByLabelText('ShopVerse Home')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /back to store/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument();
    });

    it('enforces responsive classes to hide promotional panel on mobile/tablet viewports', () => {
      render(
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      );

      const promoRegion = screen.getByLabelText('ShopVerse Promotional Highlights');
      // Must contain 'hidden lg:flex' to isolate mobile layout to single-column form
      expect(promoRegion.className).toContain('hidden lg:flex');
    });
  });

  describe('Registration Page Split-Screen Layout', () => {
    it('renders registration-specific promotional panel and preserves form validation fields', () => {
      render(
        <MemoryRouter>
          <AuthLayout>
            <RegisterPage />
          </AuthLayout>
        </MemoryRouter>
      );

      // 1. Registration Promotional Heading & Copy
      expect(
        screen.getByRole('heading', { name: /start your shopverse journey\./i })
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /create your account to manage your shopping cart, place orders and track deliveries in one place\./i
        )
      ).toBeInTheDocument();

      // 2. Required Brand Quote
      expect(
        screen.getByText(/“Great finds\. Better experiences\. Shopping made simple\.”/i)
      ).toBeInTheDocument();

      // 3. Trust highlights
      expect(screen.getByText('Buyer Protected')).toBeInTheDocument();
      expect(screen.getByText('Tracked Shipping')).toBeInTheDocument();
      expect(screen.getByText('Instant Checkout')).toBeInTheDocument();

      // 4. Invariant: Zero catalogue products on registration screen
      expect(screen.queryByText(/AetherSound/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/ChronoPulse/i)).not.toBeInTheDocument();

      // 5. Form Header & Fields
      expect(screen.getByRole('heading', { name: /^create an account$/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/password \(min\. 8 characters\)/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^create account$/i })).toBeInTheDocument();
    });

    it('enforces responsive classes to hide promotional panel on mobile/tablet viewports', () => {
      render(
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      );

      const promoRegion = screen.getByLabelText('ShopVerse Promotional Highlights');
      expect(promoRegion.className).toContain('hidden lg:flex');
    });
  });
});

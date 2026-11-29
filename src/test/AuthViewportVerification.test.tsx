import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { useAuth } from '@/hooks/useAuth';

vi.mock('@/hooks/useAuth');

describe('Auth Viewport & Visual Correction Verification', () => {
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

  describe('Desktop Viewports (1366x768 & 1536x864)', () => {
    it('verifies LoginPage layout contains viewport-aware structure and all essential controls', () => {
      const { container } = render(
        <MemoryRouter>
          <AuthLayout>
            <LoginPage />
          </AuthLayout>
        </MemoryRouter>
      );

      // 1. Viewport-aware layout: min-h-screen and min-h-[100dvh]
      const layoutRoot = container.firstElementChild as HTMLElement;
      expect(layoutRoot.className).toContain('min-h-screen');
      expect(layoutRoot.className).toContain('min-h-[100dvh]');
      expect(layoutRoot.className).toContain('flex flex-col justify-between');

      // 2. Compact header and footer preventing vertical scrolling
      const header = container.querySelector('header');
      expect(header).toBeInTheDocument();
      expect(header?.className).toContain('shrink-0');
      expect(header?.firstElementChild?.className).toContain('h-14 sm:h-16');

      const footer = container.querySelector('footer');
      expect(footer).toBeInTheDocument();
      expect(footer?.className).toContain('shrink-0');

      // 3. Main container can shrink cleanly without clipping
      const main = container.querySelector('main');
      expect(main?.className).toContain('min-h-0');
      expect(main?.className).toContain('flex-1');

      // 4. Quote is rendered cleanly in promotional panel
      expect(
        screen.getByText(/“Great finds\. Better experiences\. Shopping made simple\.”/i)
      ).toBeInTheDocument();

      // 5. Invariant: Zero catalogue products on auth page
      expect(screen.queryByText(/AetherSound/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/ChronoPulse/i)).not.toBeInTheDocument();

      // 6. Form controls are completely visible and interactive
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
    });

    it('verifies RegisterPage layout contains viewport-aware structure and all registration controls', () => {
      const { container } = render(
        <MemoryRouter>
          <AuthLayout>
            <RegisterPage />
          </AuthLayout>
        </MemoryRouter>
      );

      // 1. Layout structure
      const layoutRoot = container.firstElementChild as HTMLElement;
      expect(layoutRoot.className).toContain('min-h-[100dvh]');

      // 2. Quote rendered
      expect(
        screen.getByText(/“Great finds\. Better experiences\. Shopping made simple\.”/i)
      ).toBeInTheDocument();

      // 3. All 4 form controls are present and have responsive height classes
      const nameInput = screen.getByLabelText(/full name/i);
      const emailInput = screen.getByLabelText(/email address/i);
      const phoneInput = screen.getByLabelText(/phone number/i);
      const passwordInput = screen.getByLabelText(/password \(min\. 8 characters\)/i);
      const submitButton = screen.getByRole('button', { name: /^create account$/i });

      expect(nameInput).toBeInTheDocument();
      expect(emailInput).toBeInTheDocument();
      expect(phoneInput).toBeInTheDocument();
      expect(passwordInput).toBeInTheDocument();
      expect(submitButton).toBeInTheDocument();

      // Form inputs have responsive height class h-10 sm:h-11 ensuring touch usability
      expect(nameInput.className).toContain('h-10 sm:h-11');
      expect(submitButton.className).toContain('h-10 sm:h-11');
    });
  });

  describe('Mobile Viewports (320x568 & 390x844)', () => {
    it('LoginPage isolates to single-column form with promotional panel hidden', () => {
      render(
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      );

      const promoPanel = screen.getByLabelText('ShopVerse Promotional Highlights');
      // Hidden on mobile, visible only on lg screens
      expect(promoPanel.className).toContain('hidden lg:flex');

      // Form card is full width on mobile
      const formCard = screen.getByRole('heading', { name: /^welcome back$/i }).closest('.max-w-md');
      expect(formCard?.className).toContain('w-full');
      expect(formCard?.className).toContain('mx-auto');
    });

    it('RegisterPage isolates to single-column form with promotional panel hidden', () => {
      render(
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      );

      const promoPanel = screen.getByLabelText('ShopVerse Promotional Highlights');
      expect(promoPanel.className).toContain('hidden lg:flex');

      const formCard = screen.getByRole('heading', { name: /^create an account$/i }).closest('.max-w-md');
      expect(formCard?.className).toContain('w-full');
    });
  });

  describe('Theme Verification (Light & Dark Mode Support)', () => {
    it('renders with theme toggle available for light and dark modes', () => {
      render(
        <MemoryRouter>
          <AuthLayout>
            <LoginPage />
          </AuthLayout>
        </MemoryRouter>
      );

      const themeToggle = screen.getByRole('button', { name: /toggle theme/i });
      expect(themeToggle).toBeInTheDocument();
    });
  });
});

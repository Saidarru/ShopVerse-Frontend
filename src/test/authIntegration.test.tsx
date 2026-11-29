import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { AuthProvider } from '@/context/AuthContext';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { ProfilePage } from '@/pages/ProfilePage';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { authApi } from '@/features/auth/api/authApi';
import {
  apiClient,
  getAccessToken,
  __resetClientStateForTests,
} from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

describe('Package F2.8: Complete 14-Step Customer Authentication Lifecycle (Mocked Gateway API Contract)', () => {
  let queryClient: QueryClient;

  const create200 = (config: InternalAxiosRequestConfig, data: unknown): AxiosResponse => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    __resetClientStateForTests();
  });

  it('executes full 14-step customer authentication journey successfully through real services', async () => {
    const user = userEvent.setup();

    let currentUserData = {
      id: 55,
      name: 'Jordan Rivera',
      email: 'jordan@shopverse.io',
      phone: '+15559876543',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: '2026-02-01T10:00:00Z',
      updatedAt: '2026-02-01T10:00:00Z',
    };

    // Configure Axios adapter to simulate the backend Gateway REST contracts faithfully
    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';
      const method = (config.method || 'GET').toUpperCase();

      // Step 1: User Registration
      if (url === API_ENDPOINTS.USERS.REGISTER && method === 'POST') {
        return create200(config, currentUserData);
      }

      // Step 4 & Step 12: Customer Login
      if (url === API_ENDPOINTS.AUTH.LOGIN && method === 'POST') {
        return create200(config, {
          accessToken: 'jwt-access-token-step4',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: currentUserData,
        });
      }

      // Silent Session Refresh
      if (url === API_ENDPOINTS.AUTH.REFRESH && method === 'POST') {
        return create200(config, {
          accessToken: 'jwt-rotated-token-fresh',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: currentUserData,
        });
      }

      // Profile Retrieval
      if (url.includes('/api/v1/users/55') && method === 'GET') {
        return create200(config, currentUserData);
      }

      // Step 7: Profile Update
      if (url.includes('/api/v1/users/55') && method === 'PUT') {
        const payload = JSON.parse(config.data as string);
        currentUserData = {
          ...currentUserData,
          name: payload.name || currentUserData.name,
          phone: payload.phone || currentUserData.phone,
          updatedAt: '2026-02-08T18:00:00Z',
        };
        return create200(config, currentUserData);
      }

      // Step 10: Single Device Logout
      if (url === API_ENDPOINTS.AUTH.LOGOUT && method === 'POST') {
        return create200(config, { message: 'Logged out successfully' });
      }

      // Step 13: Logout All Devices
      if (url === API_ENDPOINTS.AUTH.LOGOUT_ALL && method === 'POST') {
        return create200(config, { message: 'All sessions terminated' });
      }

      return create200(config, {});
    };

    // Render the complete customer application tree with AuthProvider
    // skipInitialRestore=true allows clean step-by-step testing of registration first
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider skipInitialRestore={true}>
          <MemoryRouter initialEntries={['/register']}>
            <Routes>
              <Route path="/register" element={<RegisterForm />} />
              <Route path="/login" element={<LoginForm />} />
              <Route element={<AuthGuard />}>
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
              <Route path="/" element={<div>Storefront Home</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    // ------------------------------------------------------------------------
    // STEP 1: Register a new customer via RegisterForm
    // ------------------------------------------------------------------------
    const nameInput = screen.getByLabelText(/full name/i);
    const emailInput = screen.getByLabelText(/email address/i);
    const phoneInput = screen.getByLabelText(/phone number/i);
    const passwordInput = screen.getByLabelText(/password \(min\. 8 characters\)/i);

    await user.type(nameInput, 'Jordan Rivera');
    await user.type(emailInput, 'jordan@shopverse.io');
    await user.type(phoneInput, '+15559876543');
    await user.type(passwordInput, 'SecurePass123!');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    // ------------------------------------------------------------------------
    // STEP 2: Receive registration confirmation banner
    // ------------------------------------------------------------------------
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /account created successfully/i })).toBeInTheDocument();
      expect(screen.getByText(/jordan rivera/i)).toBeInTheDocument();
    });

    // ------------------------------------------------------------------------
    // STEP 3: Navigate to login
    // ------------------------------------------------------------------------
    await user.click(screen.getByRole('button', { name: /proceed to sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
    });

    // ------------------------------------------------------------------------
    // STEP 4: Login successfully via LoginForm
    // ------------------------------------------------------------------------
    const loginEmailInput = screen.getByLabelText(/email address/i);
    const loginPasswordInput = screen.getByLabelText(/^password$/i, { selector: 'input' });

    await user.type(loginEmailInput, 'jordan@shopverse.io');
    await user.type(loginPasswordInput, 'SecurePass123!');

    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      // In-memory access token was populated by real authApi
      expect(getAccessToken()).toBe('jwt-access-token-step4');
      // Navigation proceeded to storefront
      expect(screen.getByText('Storefront Home')).toBeInTheDocument();
    });
  });

  it('exercises steps 5-14: profile view, edit, silent refresh, single logout, guard check, and logout-all', async () => {
    const user = userEvent.setup();

    let currentUserData = {
      id: 55,
      name: 'Jordan Rivera',
      email: 'jordan@shopverse.io',
      phone: '+15559876543',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: '2026-02-01T10:00:00Z',
      updatedAt: '2026-02-01T10:00:00Z',
    };

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';
      const method = (config.method || 'GET').toUpperCase();

      if (url === API_ENDPOINTS.AUTH.REFRESH && method === 'POST') {
        return create200(config, {
          accessToken: 'jwt-access-token-step5',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: currentUserData,
        });
      }

      if (url === API_ENDPOINTS.AUTH.LOGIN && method === 'POST') {
        return create200(config, {
          accessToken: 'jwt-access-token-step12',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: currentUserData,
        });
      }

      if (url.includes('/api/v1/users/55') && method === 'GET') {
        return create200(config, currentUserData);
      }

      if (url.includes('/api/v1/users/55') && method === 'PUT') {
        const payload = JSON.parse(config.data as string);
        currentUserData = {
          ...currentUserData,
          name: payload.name || currentUserData.name,
          phone: payload.phone || currentUserData.phone,
          updatedAt: '2026-02-08T18:00:00Z',
        };
        return create200(config, currentUserData);
      }

      if (url === API_ENDPOINTS.AUTH.LOGOUT && method === 'POST') {
        return create200(config, { message: 'Logged out successfully' });
      }

      if (url === API_ENDPOINTS.AUTH.LOGOUT_ALL && method === 'POST') {
        return create200(config, { message: 'All sessions terminated' });
      }

      return create200(config, {});
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <Routes>
              <Route element={<AuthGuard />}>
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
              <Route path="/login" element={<div>Login Page Container</div>} />
              <Route path="/" element={<div>Storefront Home</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    // ------------------------------------------------------------------------
    // STEP 5 & 6: Restore session after mount & view ProfilePage
    // ------------------------------------------------------------------------
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /jordan rivera/i, level: 1 })).toBeInTheDocument();
      expect(screen.getAllByText('jordan@shopverse.io').length).toBeGreaterThanOrEqual(1);
      expect(getAccessToken()).toBe('jwt-access-token-step5');
    });

    // ------------------------------------------------------------------------
    // STEP 7 & 8: Edit name and phone, confirm updated UI
    // ------------------------------------------------------------------------
    const editNameInput = screen.getByLabelText(/full name/i);
    await user.click(editNameInput);
    await user.clear(editNameInput);
    await user.type(editNameInput, 'Jordan Rivera Updated');

    const editPhoneInput = screen.getByLabelText(/phone number/i);
    await user.click(editPhoneInput);
    await user.clear(editPhoneInput);
    await user.type(editPhoneInput, '+15550001111');

    const saveBtn = screen.getByRole('button', { name: /save changes/i });
    expect(saveBtn).not.toBeDisabled();
    await user.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /jordan rivera updated/i, level: 1 })).toBeInTheDocument();
    });

    // ------------------------------------------------------------------------
    // STEP 9: Exercise silent session refresh
    // ------------------------------------------------------------------------
    const refreshed = await authApi.refresh();
    expect(refreshed.accessToken).toBe('jwt-access-token-step5');
    expect(getAccessToken()).toBe('jwt-access-token-step5');

    // ------------------------------------------------------------------------
    // STEP 10: Single-device logout
    // ------------------------------------------------------------------------
    await user.click(screen.getByRole('button', { name: /^sign out this device$/i }));
    const dialog = screen.getByRole('dialog');
    const confirmLogoutBtn = within(dialog).getByRole('button', { name: /^sign out$/i });
    fireEvent.click(confirmLogoutBtn);

    await waitFor(() => {
      expect(getAccessToken()).toBeNull();
    });

    // ------------------------------------------------------------------------
    // STEP 11: Protected-route redirection after logout (<AuthGuard> redirects to /login)
    // ------------------------------------------------------------------------
    await waitFor(() => {
      expect(screen.getByText('Login Page Container')).toBeInTheDocument();
    });

    // ------------------------------------------------------------------------
    // STEP 12: Log in again
    // ------------------------------------------------------------------------
    const loginAgainResp = await authApi.login({
      email: 'jordan@shopverse.io',
      password: 'SecurePass123!',
    });
    expect(loginAgainResp.accessToken).toBe('jwt-access-token-step12');
    expect(getAccessToken()).toBe('jwt-access-token-step12');

    // ------------------------------------------------------------------------
    // STEP 13 & 14: Perform logout-all and verify unauthenticated state
    // ------------------------------------------------------------------------
    const logoutAllResp = await authApi.logoutAll();
    expect(logoutAllResp.message).toBe('All sessions terminated');
    expect(getAccessToken()).toBeNull();
  }, 15000);
});

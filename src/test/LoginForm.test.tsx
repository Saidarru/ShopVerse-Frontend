import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { useAuth } from '@/hooks/useAuth';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

// Mock useAuth hook
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockCustomerUser: AuthenticatedUser = {
  id: 10,
  name: 'Sam Customer',
  email: 'sam@example.com',
  phone: '+15551234567',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: false,
};

describe('LoginForm Component (Package F2.4)', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isAdmin: false,
      status: 'UNAUTHENTICATED',
      login: mockLogin,
      logout: vi.fn(),
      logoutAll: vi.fn(),
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });
  });

  const renderLoginForm = (initialEntries: any[] = ['/login'], onSuccess?: () => void) => {
    return render(
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/login" element={<LoginForm onSuccess={onSuccess} />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('renders all form fields, labels, placeholders, and buttons', () => {
    renderLoginForm();

    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('name@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register'
    );
  });

  it('toggles password visibility when the show/hide button is clicked', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    const passwordInput = screen.getByPlaceholderText('••••••••');
    const toggleButton = screen.getByLabelText('Show password');

    expect(passwordInput).toHaveAttribute('type', 'password');

    // Click to show password
    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Hide password')).toBeInTheDocument();

    // Click to hide password
    await user.click(screen.getByLabelText('Hide password'));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('displays client-side validation errors when submitted empty', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });

    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('displays validation error for malformed email address', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'not-an-email');
    await user.type(passwordInput, 'validpass123');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    });

    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('submits valid credentials to useAuth().login and navigates to default destination', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm(['/login']);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'sam@example.com',
        password: 'Secret123!',
      });
      // Navigates to home ("/") by default
      expect(screen.getByText('Home Page')).toBeInTheDocument();
    });
  });

  it('restores location.state.from as destination upon successful login', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm([{ pathname: '/login', state: { from: '/dashboard' } }]);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      // Navigates to protected origin (/dashboard)
      expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
    });
  });

  it('restores destination from ?redirect= query parameter when location.state is absent', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm(['/login?redirect=/dashboard']);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
    });
  });

  it('rejects unsafe external redirect in location.state.from and defaults to home', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm([{ pathname: '/login', state: { from: 'https://malicious-attacker.com/steal' } }]);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Home Page')).toBeInTheDocument();
    });
  });

  it('rejects unsafe protocol-relative redirect in ?redirect= query parameter and defaults to home', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm(['/login?redirect=//evil-phishing.com']);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Home Page')).toBeInTheDocument();
    });
  });

  it('calls onSuccess callback instead of router navigation when prop is supplied', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mockLogin.mockResolvedValueOnce(mockCustomerUser);

    renderLoginForm(['/login'], onSuccess);

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'sam@example.com');
    await user.type(passwordInput, 'Secret123!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('displays user-friendly backend authentication error on 401', async () => {
    const user = userEvent.setup();
    const axiosError: any = new Error('Request failed with status code 401');
    axiosError.isAxiosError = true;
    axiosError.response = {
      status: 401,
      data: { message: 'Bad credentials' },
    };
    mockLogin.mockRejectedValueOnce(axiosError);

    renderLoginForm();

    const emailInput = screen.getByPlaceholderText('name@example.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^sign in$/i });

    await user.type(emailInput, 'wrong@example.com');
    await user.type(passwordInput, 'WrongPassword!');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent(/bad credentials/i);
    });
  });
});

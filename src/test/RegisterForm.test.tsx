import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { authApi } from '@/features/auth/api/authApi';
import type { UserResponse } from '@/features/auth/types/authTypes';

// Mock authApi
vi.mock('@/features/auth/api/authApi', () => ({
  authApi: {
    register: vi.fn(),
  },
}));

const mockCreatedUser: UserResponse = {
  id: 88,
  name: 'Jordan Rivera',
  email: 'jordan@example.com',
  phone: '+15554321098',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-02-01T12:00:00Z',
  updatedAt: '2026-02-01T12:00:00Z',
};

describe('RegisterForm Component (Package F2.4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderRegisterForm = (initialEntries = ['/register'], onSuccess?: () => void) => {
    return render(
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/register" element={<RegisterForm onSuccess={onSuccess} />} />
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it('renders all registration fields, placeholders, labels, and links', () => {
    renderRegisterForm();

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('name@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('+1 555 123 4567')).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^create account$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });

  it('toggles password visibility between text and password types', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    const passwordInput = screen.getByPlaceholderText('••••••••');
    const toggleButton = screen.getByLabelText('Show password');

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Hide password')).toBeInTheDocument();

    await user.click(screen.getByLabelText('Hide password'));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('displays client-side validation errors when submitted with empty fields', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    const submitBtn = screen.getByRole('button', { name: /^create account$/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    });

    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('displays validation errors for invalid phone format and short password', async () => {
    const user = userEvent.setup();
    renderRegisterForm();

    const nameInput = screen.getByPlaceholderText('Jane Doe');
    const emailInput = screen.getByPlaceholderText('name@example.com');
    const phoneInput = screen.getByPlaceholderText('+1 555 123 4567');
    const passwordInput = screen.getByPlaceholderText('••••••••');
    const submitBtn = screen.getByRole('button', { name: /^create account$/i });

    await user.type(nameInput, 'Alex');
    await user.type(emailInput, 'alex@example.com');
    await user.type(phoneInput, '123'); // Invalid phone (less than 7 digits)
    await user.type(passwordInput, 'short'); // Invalid password (< 8 chars)
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/phone number must be a valid international format/i)).toBeInTheDocument();
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    });

    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('successfully registers and shows confirmation without assuming automatic login', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValueOnce(mockCreatedUser);

    renderRegisterForm();

    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Jordan Rivera');
    await user.type(screen.getByPlaceholderText('name@example.com'), 'jordan@example.com');
    await user.type(screen.getByPlaceholderText('+1 555 123 4567'), '+15554321098');
    await user.type(screen.getByPlaceholderText('••••••••'), 'StrongPassword123!');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledTimes(1);
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Jordan Rivera',
        email: 'jordan@example.com',
        phone: '+15554321098',
        password: 'StrongPassword123!',
      });
      // Shows success message and action button to sign in
      expect(screen.getByText(/account created successfully!/i)).toBeInTheDocument();
      expect(screen.getByText('Jordan Rivera')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /proceed to sign in/i })).toBeInTheDocument();
    });

    // Clicking "Proceed to Sign In" navigates to /login
    await user.click(screen.getByRole('button', { name: /proceed to sign in/i }));
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('calls onSuccess callback upon successful registration when provided', async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    vi.mocked(authApi.register).mockResolvedValueOnce(mockCreatedUser);

    renderRegisterForm(['/register'], onSuccess);

    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Jordan Rivera');
    await user.type(screen.getByPlaceholderText('name@example.com'), 'jordan@example.com');
    await user.type(screen.getByPlaceholderText('+1 555 123 4567'), '+15554321098');
    await user.type(screen.getByPlaceholderText('••••••••'), 'StrongPassword123!');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledTimes(1);
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('displays error alert on 409 conflict when email is already registered', async () => {
    const user = userEvent.setup();
    const conflictError: any = new Error('Request failed with status code 409');
    conflictError.isAxiosError = true;
    conflictError.response = {
      status: 409,
      data: {
        detail: 'User with email already exists: jordan@example.com',
      },
    };
    vi.mocked(authApi.register).mockRejectedValueOnce(conflictError);

    renderRegisterForm();

    await user.type(screen.getByPlaceholderText('Jane Doe'), 'Jordan Rivera');
    await user.type(screen.getByPlaceholderText('name@example.com'), 'jordan@example.com');
    await user.type(screen.getByPlaceholderText('+1 555 123 4567'), '+15554321098');
    await user.type(screen.getByPlaceholderText('••••••••'), 'StrongPassword123!');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledTimes(1);
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent(/user with email already exists/i);
    });
  });
});

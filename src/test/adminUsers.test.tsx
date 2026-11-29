import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminUserDetailPage } from '@/pages/admin/AdminUserDetailPage';
import { adminUsersApi } from '@/features/admin/api/adminUsersApi';
import { useAuth } from '@/hooks/useAuth';
import type { AuthenticatedUser, UserResponse } from '@/features/auth/types/authTypes';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/features/admin/api/adminUsersApi', () => ({
  adminUsersApi: {
    getUsers: vi.fn(),
    getUserById: vi.fn(),
    getMetrics: vi.fn(),
    createUser: vi.fn(),
    updateProfile: vi.fn(),
    updateStatus: vi.fn(),
    revokeSessions: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

const currentAdmin: AuthenticatedUser = {
  id: 1,
  name: 'Elena Admin',
  email: 'elena.admin@shopverse.com',
  phone: '+15550101010',
  role: 'ADMIN',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: true,
};

const aliceCustomer: UserResponse = {
  id: 24,
  name: 'Alice Shopper',
  email: 'alice@shopverse.com',
  phone: '+15550102020',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-06-10T10:00:00Z',
  updatedAt: '2026-06-11T10:00:00Z',
};

function createTestClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function makeAxiosConflict(detail: string): AxiosError {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: detail,
    toJSON: () => ({}),
    config: {} as any,
    response: {
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config: {} as any,
      data: { status: 409, title: 'Conflict', detail },
    },
  } as AxiosError;
}

describe('Package F8.4 — Admin User Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useAuth).mockReturnValue({
      user: currentAdmin,
      isAuthenticated: true,
      isAdmin: true,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    vi.mocked(adminUsersApi.getMetrics).mockResolvedValue({
      totalUsers: 45,
      activeUsers: 40,
      inactiveUsers: 2,
      suspendedUsers: 2,
      deactivatedUsers: 1,
      deletedUsers: 0,
      adminUsers: 2,
      customerUsers: 43,
    });

    vi.mocked(adminUsersApi.getUsers).mockResolvedValue({
      content: [currentAdmin, aliceCustomer],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminUsersApi.getAuditLogs).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
      empty: true,
    });
  });

  it('loads user directory, applies server filters, and shows self-account guard on own row', async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/users']}>
          <Routes>
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Alice Shopper')).toBeInTheDocument();
    });

    // Current admin row displays "You" badge and omits self-suspend button
    expect(screen.getByText('You')).toBeInTheDocument();
    const suspendButtons = screen.getAllByRole('button', { name: /suspend/i });
    expect(suspendButtons).toHaveLength(1);

    await user.selectOptions(screen.getByLabelText('Role'), 'USER');
    await user.selectOptions(screen.getByLabelText('Status'), 'SUSPENDED');
    await user.type(screen.getByLabelText('Search Users'), 'alice');

    await waitFor(() => {
      expect(adminUsersApi.getUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({
          q: 'alice',
          role: 'USER',
          status: 'SUSPENDED',
          page: 0,
        })
      );
    });
  });

  it('creates customer accounts with USER policy notice and surfaces 409 conflicts without role selection', async () => {
    const user = userEvent.setup();
    vi.mocked(adminUsersApi.createUser).mockRejectedValueOnce(
      makeAxiosConflict("Email 'dup@shopverse.com' is already registered")
    );
    vi.mocked(adminUsersApi.createUser).mockResolvedValueOnce({
      ...aliceCustomer,
      id: 99,
      name: 'Sam New',
      email: 'sam.new@shopverse.com',
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/users']}>
          <Routes>
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/users/:id" element={<div>Created Detail Page</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: /create customer/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/role escalation is disabled/i)).toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/full name/i), 'Sam New');
    await user.type(within(dialog).getByLabelText(/email address/i), 'dup@shopverse.com');
    await user.type(within(dialog).getByLabelText(/phone number/i), '+15551234567');
    await user.type(within(dialog).getByLabelText(/initial password/i), 'StrongPass123!');
    await user.click(within(dialog).getByRole('button', { name: /create customer account/i }));

    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toHaveTextContent(
        "Email 'dup@shopverse.com' is already registered"
      );
    });

    const emailInput = within(dialog).getByLabelText(/email address/i);
    await user.clear(emailInput);
    await user.type(emailInput, 'sam.new@shopverse.com');
    await user.click(within(dialog).getByRole('button', { name: /create customer account/i }));

    await waitFor(() => {
      expect(screen.getByText('Created Detail Page')).toBeInTheDocument();
    });
  });

  it('enforces self-protection on user detail, handles 409 last-admin guard, revokes sessions, and edits profile without role', async () => {
    const user = userEvent.setup();

    // 1) Self profile prevents non-ACTIVE transitions
    vi.mocked(adminUsersApi.getUserById).mockResolvedValueOnce(currentAdmin);
    const selfRender = render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/users/1']}>
          <Routes>
            <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('User Dossier: Elena Admin')).toBeInTheDocument();
    });
    expect(screen.getByText(/self-protection active/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /blocked \(self-account\)/i }).length).toBeGreaterThanOrEqual(3);
    selfRender.unmount();

    // 2) Target user detail: profile edit + 409 guard + revoke sessions
    vi.mocked(adminUsersApi.getUserById).mockResolvedValue({
      ...aliceCustomer,
      role: 'ADMIN',
    });
    vi.mocked(adminUsersApi.updateProfile).mockResolvedValue({
      ...aliceCustomer,
      role: 'ADMIN',
      name: 'Alice Updated',
    });
    vi.mocked(adminUsersApi.updateStatus).mockRejectedValueOnce(
      makeAxiosConflict('Cannot suspend or deactivate the last remaining active administrator')
    );
    vi.mocked(adminUsersApi.revokeSessions).mockResolvedValueOnce({
      userId: 24,
      revokedTokenCount: 3,
      message: 'Sessions invalidated',
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/users/24']}>
          <Routes>
            <Route path="/admin/users/:id" element={<AdminUserDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('User Dossier: Alice Shopper')).toBeInTheDocument();
    });

    const nameField = screen.getByLabelText(/full name/i);
    await user.clear(nameField);
    await user.type(nameField, 'Alice Updated');
    await user.click(screen.getByRole('button', { name: /save profile changes/i }));

    await waitFor(() => {
      expect(adminUsersApi.updateProfile).toHaveBeenCalledWith('24', {
        name: 'Alice Updated',
        phone: '+15550102020',
      });
    });

    // Trigger 409 last-admin conflict
    await user.click(screen.getByRole('button', { name: 'Set SUSPENDED' }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.type(within(confirmDialog).getByLabelText(/audit reason/i), 'Policy audit');
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm suspended/i }));

    await waitFor(() => {
      expect(within(confirmDialog).getByRole('alert')).toHaveTextContent(
        'Cannot suspend or deactivate the last remaining active administrator'
      );
    });
    await user.click(within(confirmDialog).getByRole('button', { name: /^cancel$/i }));

    // Force revoke sessions
    await user.click(screen.getByRole('button', { name: /revoke active sessions/i }));
    const revokeDialog = await screen.findByRole('dialog');
    await user.type(within(revokeDialog).getByLabelText(/revocation reason/i), 'Lost device');
    await user.click(within(revokeDialog).getByRole('button', { name: /^revoke sessions$/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('3 tokens invalidated for User #24');
    });
  });
});

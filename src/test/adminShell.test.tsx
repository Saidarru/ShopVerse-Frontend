import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  MemoryRouter,
  Route,
  Routes,
  RouterProvider,
  createMemoryRouter,
} from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminLayout } from '@/layouts/AdminLayout';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { AdminDashboardOverview } from '@/features/admin/components/AdminDashboardOverview';
import { adminOverviewApi } from '@/features/admin/api/adminOverviewApi';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/features/cart/hooks/useCart';
import { router } from '@/app/router';
import { adminProductsApi } from '@/features/admin/api/adminProductsApi';
import { adminOrdersApi } from '@/features/admin/api/adminOrdersApi';
import { adminPaymentsApi } from '@/features/admin/api/adminPaymentsApi';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

vi.mock('@/features/admin/api/adminProductsApi', () => ({
  adminProductsApi: {
    getProducts: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
      empty: true,
    }),
    getMetrics: vi.fn().mockResolvedValue({
      totalProducts: 0,
      activeProducts: 0,
      inactiveProducts: 0,
      outOfStockProducts: 0,
      lowStockProducts: 0,
      lowStockThreshold: 10,
      totalUnitsInStock: 0,
      distinctCategories: 0,
      activeReservedUnits: 0,
    }),
    getCategories: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('@/features/admin/api/adminOrdersApi', () => ({
  adminOrdersApi: {
    getOrderDetail: vi.fn().mockResolvedValue({
      order: {
        id: 100,
        orderNumber: 'ORD-100',
        userId: 42,
        customerEmail: 'sam@shopverse.com',
        status: 'CONFIRMED',
        totalAmount: 99.99,
        currency: 'USD',
        shippingAddress: '742 Evergreen Terrace',
        billingAddress: '742 Evergreen Terrace',
        createdAt: '2026-11-11T10:00:00Z',
        updatedAt: '2026-11-11T10:00:00Z',
        items: [],
      },
      saga: null,
      shipment: null,
      refundOutbox: [],
    }),
    getAuditLogs: vi.fn().mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
      empty: true,
    }),
  },
}));

vi.mock('@/features/admin/api/adminPaymentsApi', () => ({
  adminPaymentsApi: {
    getPaymentByOrderNumber: vi.fn().mockResolvedValue(null),
  },
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/features/cart/hooks/useCart', () => ({
  useCart: vi.fn(),
}));

vi.mock('@/features/admin/api/adminOverviewApi', () => ({
  adminOverviewApi: {
    getUserMetrics: vi.fn(),
    getProductMetrics: vi.fn(),
    getOrderMetrics: vi.fn(),
    getShipmentMetrics: vi.fn(),
    getPaymentMetrics: vi.fn(),
    getPlatformHealth: vi.fn(),
  },
}));

const adminUser: AuthenticatedUser = {
  id: 1,
  name: 'Elena Vance',
  email: 'elena.admin@shopverse.com',
  phone: '+15550101010',
  role: 'ADMIN',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: true,
};

const customerUser: AuthenticatedUser = {
  id: 42,
  name: 'Sam Shopper',
  email: 'sam@shopverse.com',
  phone: '+15550202020',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: false,
};

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
}

function mockHealthyOverviewApis() {
  vi.mocked(adminOverviewApi.getPlatformHealth).mockResolvedValue({
    overallStatus: 'UP',
    checkedAt: '2026-11-11T10:00:00Z',
    totalServices: 2,
    upCount: 2,
    downCount: 0,
    services: [
      {
        service: 'api-gateway',
        status: 'UP',
        latencyMs: 3,
        checkedAt: '2026-11-11T10:00:00Z',
        detail: 'Gateway healthy',
      },
      {
        service: 'order-service',
        status: 'UP',
        latencyMs: 14,
        checkedAt: '2026-11-11T10:00:00Z',
        detail: 'UP',
      },
    ],
  });

  vi.mocked(adminOverviewApi.getUserMetrics).mockResolvedValue({
    totalUsers: 120,
    activeUsers: 112,
    inactiveUsers: 3,
    suspendedUsers: 4,
    deactivatedUsers: 1,
    deletedUsers: 0,
    adminUsers: 2,
    customerUsers: 118,
  });

  vi.mocked(adminOverviewApi.getProductMetrics).mockResolvedValue({
    totalProducts: 48,
    activeProducts: 44,
    inactiveProducts: 4,
    outOfStockProducts: 2,
    lowStockProducts: 5,
    lowStockThreshold: 10,
    totalUnitsInStock: 890,
    distinctCategories: 6,
    activeReservedUnits: 12,
  });

  vi.mocked(adminOverviewApi.getOrderMetrics).mockResolvedValue({
    totalOrders: 310,
    pendingPaymentOrders: 7,
    confirmedOrders: 180,
    shippedOrders: 60,
    deliveredOrders: 52,
    cancelledOrders: 8,
    failedOrders: 3,
    stuckSagaCount: 1,
    failedRefundCount: 2,
    revenueByCurrency: [
      { currency: 'USD', orderCount: 200, grossVolume: 24500.5, refundedVolume: 300 },
      { currency: 'INR', orderCount: 110, grossVolume: 485000, refundedVolume: 12500 },
    ],
  });

  vi.mocked(adminOverviewApi.getShipmentMetrics).mockResolvedValue({
    totalShipments: 215,
    createdShipments: 12,
    inTransitShipments: 40,
    outForDeliveryShipments: 18,
    deliveredShipments: 140,
    failedDeliveryShipments: 3,
    cancelledShipments: 2,
    countByCarrier: { FEDEX: 120, UPS: 95 },
  });

  vi.mocked(adminOverviewApi.getPaymentMetrics).mockResolvedValue({
    totalPayments: 305,
    successPayments: 280,
    pendingPayments: 9,
    declinedPayments: 10,
    refundPendingPayments: 2,
    refundFailedPayments: 1,
    refundedPayments: 3,
    totalsByCurrency: [
      { currency: 'USD', paymentCount: 195, capturedVolume: 24100, refundedVolume: 300 },
      { currency: 'INR', paymentCount: 110, capturedVolume: 482000, refundedVolume: 12500 },
    ],
  });
}

describe('Package F8.3 — Admin Design System & Shell', () => {
  const mockLogout = vi.fn();
  const mockLogoutAll = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockLogout.mockResolvedValue(undefined);
    mockLogoutAll.mockResolvedValue(undefined);

    vi.mocked(useAuth).mockReturnValue({
      user: adminUser,
      isAuthenticated: true,
      isAdmin: true,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    vi.mocked(useCart).mockReturnValue({
      totalItems: 2,
      cart: undefined,
      items: [],
      subtotal: 0,
      hasUnavailableItems: false,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    mockHealthyOverviewApis();
  });

  it('scopes .admin-theme strictly to AdminLayout and omits it from CustomerLayout', () => {
    const queryClient = createTestQueryClient();
    const { container: adminContainer } = render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminLayout>
          <div>Admin Body</div>
        </AdminLayout>
      </MemoryRouter>
    );

    const adminRoot = within(adminContainer).getByTestId('admin-layout-root');
    expect(adminRoot).toHaveClass('admin-theme');
    expect(within(adminContainer).getByText('Skip to admin workspace')).toBeInTheDocument();

    const { container: storefrontContainer } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/']}>
          <CustomerLayout>
            <div>Storefront Body</div>
          </CustomerLayout>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(storefrontContainer.querySelector('.admin-theme')).toBeNull();
  });

  it('renders 4 sidebar sections, active route indicator, desktop collapse toggle, and mobile drawer controls', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin/orders/ORD-123']}>
        <Routes>
          <Route path="/admin/orders/:orderNumber" element={<AdminLayout><div>Order View</div></AdminLayout>} />
        </Routes>
      </MemoryRouter>
    );

    const desktopSidebar = screen.getByTestId('admin-sidebar-desktop');
    expect(within(desktopSidebar).getByText('Overview')).toBeInTheDocument();
    expect(within(desktopSidebar).getByText('Operations')).toBeInTheDocument();
    expect(within(desktopSidebar).getByText('Catalog & Users')).toBeInTheDocument();
    expect(within(desktopSidebar).getByText('System')).toBeInTheDocument();

    const ordersLink = within(desktopSidebar).getByRole('link', { name: /^orders$/i });
    expect(ordersLink).toHaveAttribute('aria-current', 'page');

    // Collapse desktop sidebar
    await user.click(within(desktopSidebar).getByRole('button', { name: 'Collapse sidebar' }));
    expect(within(desktopSidebar).queryByText('Operations')).not.toBeInTheDocument();
    expect(within(desktopSidebar).getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();

    // Expand back
    await user.click(within(desktopSidebar).getByRole('button', { name: 'Expand sidebar' }));
    expect(within(desktopSidebar).getByText('Operations')).toBeInTheDocument();

    // Open mobile drawer and close with Escape
    expect(screen.queryByTestId('admin-sidebar-mobile')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open admin navigation' }));
    expect(screen.getByTestId('admin-sidebar-mobile')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('admin-sidebar-mobile')).not.toBeInTheDocument();

    // Open mobile drawer again and close with Close button
    await user.click(screen.getByRole('button', { name: 'Open admin navigation' }));
    const mobileDrawer = screen.getByTestId('admin-sidebar-mobile');
    await user.click(within(mobileDrawer).getByRole('button', { name: 'Close admin navigation' }));
    expect(screen.queryByTestId('admin-sidebar-mobile')).not.toBeInTheDocument();
  });

  it('renders dynamic breadcrumbs and executes confirmed Sign Out and Sign Out All Devices actions', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/admin/orders/ORD-123']}>
        <AdminLayout>
          <div>Order Content</div>
        </AdminLayout>
      </MemoryRouter>
    );

    const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(breadcrumbNav).getByRole('link', { name: 'Admin Console' })).toBeInTheDocument();
    expect(within(breadcrumbNav).getByRole('link', { name: 'Orders' })).toHaveAttribute(
      'href',
      '/admin/orders'
    );
    const currentCrumb = within(breadcrumbNav).getByText('ORD-123');
    expect(currentCrumb).toHaveAttribute('aria-current', 'page');

    // Single-session Sign Out
    await user.click(screen.getByRole('button', { name: 'Operator account menu' }));
    const signOutItem = await screen.findByRole('menuitem', { name: /^sign out$/i });
    await user.click(signOutItem);
    const confirmSignOut = await screen.findByRole('button', { name: /^sign out$/i });
    await user.click(confirmSignOut);
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));

    // All-device Sign Out
    await user.click(screen.getByRole('button', { name: 'Operator account menu' }));
    const signOutAllItem = await screen.findByRole('menuitem', { name: /^sign out all devices$/i });
    await user.click(signOutAllItem);
    const confirmSignOutAll = await screen.findByRole('button', { name: /^sign out all devices$/i });
    await user.click(confirmSignOutAll);
    await waitFor(() => expect(mockLogoutAll).toHaveBeenCalledTimes(1));
  });

  it('renders real F8.2 platform health, currency-separated totals, and supports Refresh Telemetry', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminDashboardOverview />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('UP (2/2 UP)')).toBeInTheDocument();
    });

    expect(screen.getByText('api-gateway')).toBeInTheDocument();
    expect(screen.getByText('order-service')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('48')).toBeInTheDocument();
    expect(screen.getByText('310')).toBeInTheDocument();
    expect(screen.getByText('215')).toBeInTheDocument();
    expect(screen.getByText('305')).toBeInTheDocument();

    // USD and INR totals remain separated
    expect(screen.getAllByText('USD').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('INR').length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole('button', { name: /refresh telemetry/i }));
    await waitFor(() => {
      expect(adminOverviewApi.getPlatformHealth).toHaveBeenCalledTimes(2);
      expect(adminOverviewApi.getOrderMetrics).toHaveBeenCalledTimes(2);
    });
  });

  it('shows honest unavailable states without fabricated KPI fallbacks when backend telemetry fails', async () => {
    const queryClient = createTestQueryClient();
    vi.mocked(adminOverviewApi.getPlatformHealth).mockRejectedValue(new Error('503'));
    vi.mocked(adminOverviewApi.getUserMetrics).mockRejectedValue(new Error('503'));
    vi.mocked(adminOverviewApi.getProductMetrics).mockRejectedValue(new Error('503'));
    vi.mocked(adminOverviewApi.getOrderMetrics).mockRejectedValue(new Error('503'));
    vi.mocked(adminOverviewApi.getShipmentMetrics).mockRejectedValue(new Error('503'));
    vi.mocked(adminOverviewApi.getPaymentMetrics).mockRejectedValue(new Error('503'));

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminDashboardOverview />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Service health telemetry is currently unavailable.')).toBeInTheDocument();
    });

    expect(screen.getByText('User metrics unavailable')).toBeInTheDocument();
    expect(screen.getByText('Catalog metrics unavailable')).toBeInTheDocument();
    expect(screen.getByText('Order metrics unavailable')).toBeInTheDocument();
    expect(screen.getByText('Shipment metrics unavailable')).toBeInTheDocument();
    expect(screen.getByText('Payment metrics unavailable')).toBeInTheDocument();
    expect(screen.getByText('Order financial breakdown unavailable.')).toBeInTheDocument();
    expect(screen.getByText('Payment financial breakdown unavailable.')).toBeInTheDocument();
  });

  describe('Admin Router Guards & Redirects', () => {
    function renderAppRoute(initialPath: string) {
      const queryClient = createTestQueryClient();
      const testRouter = createMemoryRouter(router.routes, {
        initialEntries: [initialPath],
      });
      return {
        testRouter,
        ...render(
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={testRouter} />
          </QueryClientProvider>
        ),
      };
    }

    it('redirects unauthenticated visitors from /admin/dashboard to /login', async () => {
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

      const { testRouter } = renderAppRoute('/admin/dashboard');

      await waitFor(() => {
        expect(testRouter.state.location.pathname).toBe('/login');
      });
      expect(screen.queryByTestId('admin-layout-root')).not.toBeInTheDocument();
    });

    it('renders 403 UnauthorizedPage when non-admin customer visits /admin/users', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: customerUser,
        isAuthenticated: true,
        isAdmin: false,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      renderAppRoute('/admin/users');

      await waitFor(() => {
        expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
      });
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.queryByTestId('admin-layout-root')).not.toBeInTheDocument();
    });

    it('allows ADMIN into dashboard, order detail, and product creation routes', async () => {
      const first = renderAppRoute('/admin/dashboard');
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Operations Dashboard' })).toBeInTheDocument();
      });
      expect(screen.getByTestId('admin-layout-root')).toHaveClass('admin-theme');
      first.unmount();

      const second = renderAppRoute('/admin/orders/ORD-100');
      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: 'Order, Saga & Fulfillment Dossier: ORD-100' })
        ).toBeInTheDocument();
      });
      expect(adminOrdersApi.getOrderDetail).toHaveBeenCalledWith('ORD-100');
      expect(adminPaymentsApi.getPaymentByOrderNumber).toHaveBeenCalledWith('ORD-100');
      second.unmount();

      const third = renderAppRoute('/admin/audit');
      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: 'Cross-Service Admin Audit Log' })
        ).toBeInTheDocument();
      });
      expect(screen.getByTestId('admin-audit-page')).toBeInTheDocument();
      third.unmount();

      renderAppRoute('/admin/products/new');
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Create Catalog Product' })).toBeInTheDocument();
      });
      expect(adminProductsApi.getCategories).toHaveBeenCalled();
      const breadcrumbNav = screen.getByRole('navigation', { name: 'Breadcrumb' });
      expect(within(breadcrumbNav).getByText('Create Product')).toBeInTheDocument();
    });

    it('redirects /admin, /admin/catalog, and /admin/observability to canonical destinations', async () => {
      const rootRun = renderAppRoute('/admin');
      await waitFor(() => {
        expect(rootRun.testRouter.state.location.pathname).toBe('/admin/dashboard');
      });
      expect(screen.getByRole('heading', { name: 'Operations Dashboard' })).toBeInTheDocument();
      rootRun.unmount();

      const catalogRun = renderAppRoute('/admin/catalog');
      await waitFor(() => {
        expect(catalogRun.testRouter.state.location.pathname).toBe('/admin/products');
      });
      expect(
        screen.getByRole('heading', { name: 'Catalog & Inventory Management' })
      ).toBeInTheDocument();
      catalogRun.unmount();

      const healthRun = renderAppRoute('/admin/observability');
      await waitFor(() => {
        expect(healthRun.testRouter.state.location.pathname).toBe('/admin/health');
      });
      expect(screen.getByRole('heading', { name: 'Platform Service Health' })).toBeInTheDocument();
    });
  });

  describe('Storefront Mobile Navigation Admin Visibility', () => {
    it('shows Admin Console in CustomerLayout mobile menu only for ADMIN users', async () => {
      const user = userEvent.setup();
      const queryClient = createTestQueryClient();

      // Admin sees link in mobile drawer
      const { unmount } = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <CustomerLayout>
              <div>Body</div>
            </CustomerLayout>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await user.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));
      const adminLink = screen.getByRole('link', { name: /admin console/i });
      expect(adminLink).toHaveAttribute('href', '/admin/dashboard');
      unmount();

      // Customer does NOT see link in mobile drawer
      vi.mocked(useAuth).mockReturnValue({
        user: customerUser,
        isAuthenticated: true,
        isAdmin: false,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <CustomerLayout>
              <div>Body</div>
            </CustomerLayout>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await user.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));
      expect(screen.queryByRole('link', { name: /admin console/i })).not.toBeInTheDocument();
    });
  });
});

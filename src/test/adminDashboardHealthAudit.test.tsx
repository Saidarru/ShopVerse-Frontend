import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminHealthPage } from '@/pages/admin/AdminHealthPage';
import { AdminAuditPage } from '@/pages/admin/AdminAuditPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminShipmentsPage } from '@/pages/admin/AdminShipmentsPage';
import { adminOverviewApi } from '@/features/admin/api/adminOverviewApi';
import { adminOrdersApi } from '@/features/admin/api/adminOrdersApi';
import { adminPaymentsApi } from '@/features/admin/api/adminPaymentsApi';
import { adminProductsApi } from '@/features/admin/api/adminProductsApi';
import { adminUsersApi } from '@/features/admin/api/adminUsersApi';
import { adminShipmentsApi } from '@/features/admin/api/adminShipmentsApi';
import { useAuth } from '@/hooks/useAuth';
import type {
  AdminAggregatedAuditLogResponse,
  AdminHealthSummaryResponse,
} from '@/features/admin/types/adminTypes';

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/features/admin/api/adminOverviewApi', () => ({
  adminOverviewApi: {
    getPlatformHealth: vi.fn(),
    getUserMetrics: vi.fn(),
    getProductMetrics: vi.fn(),
    getOrderMetrics: vi.fn(),
    getShipmentMetrics: vi.fn(),
    getPaymentMetrics: vi.fn(),
    getAggregatedAuditLogs: vi.fn(),
  },
}));

vi.mock('@/features/admin/api/adminOrdersApi', () => ({
  adminOrdersApi: {
    getOrders: vi.fn(),
    getOrderDetail: vi.fn(),
    getMetrics: vi.fn(),
    getStuckSagas: vi.fn(),
    getFailedRefunds: vi.fn(),
    retryFailedRefund: vi.fn(),
    cancelOrder: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

vi.mock('@/features/admin/api/adminPaymentsApi', () => ({
  adminPaymentsApi: {
    getPayments: vi.fn(),
    getPendingRefunds: vi.fn(),
    getMetrics: vi.fn(),
    getPaymentByOrderNumber: vi.fn(),
    refundPayment: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

vi.mock('@/features/admin/api/adminProductsApi', () => ({
  adminProductsApi: {
    getProducts: vi.fn(),
    getProductById: vi.fn(),
    getMetrics: vi.fn(),
    getCategories: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    updateProductStatus: vi.fn(),
    adjustStock: vi.fn(),
    getAuditLogs: vi.fn(),
  },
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

vi.mock('@/features/admin/api/adminShipmentsApi', () => ({
  adminShipmentsApi: {
    getShipments: vi.fn(),
    getMetrics: vi.fn(),
    getTrackingHistory: vi.fn(),
    getShipmentByOrderNumber: vi.fn(),
    createShipment: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function emptyPage<T>(size = 20) {
  return {
    content: [] as T[],
    page: 0,
    size,
    totalElements: 0,
    totalPages: 0,
    first: true,
    last: true,
    empty: true,
  };
}

const fullEightServiceHealth: AdminHealthSummaryResponse = {
  overallStatus: 'DEGRADED',
  checkedAt: '2026-11-12T04:00:00Z',
  totalServices: 8,
  upCount: 6,
  downCount: 2,
  services: [
    {
      service: 'api-gateway',
      status: 'UP',
      latencyMs: 2,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'Gateway healthy',
    },
    {
      service: 'discovery-server',
      status: 'UP',
      latencyMs: 9,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'UP',
    },
    {
      service: 'user-service',
      status: 'UP',
      latencyMs: 14,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'UP',
    },
    {
      service: 'product-service',
      status: 'UP',
      latencyMs: 18,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'UP',
    },
    {
      service: 'notification-service',
      status: 'UNKNOWN',
      latencyMs: 22,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'Actuator health returned UNKNOWN',
    },
    {
      service: 'order-service',
      status: 'DEGRADED',
      latencyMs: 41,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'Circuit open on mail relay',
    },
    {
      service: 'cart-service',
      status: 'UP',
      latencyMs: 11,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'UP',
    },
    {
      service: 'payment-service',
      status: 'UP',
      latencyMs: 16,
      checkedAt: '2026-11-12T04:00:00Z',
      detail: 'UP',
    },
  ],
};

const sampleAuditPage: AdminAggregatedAuditLogResponse = {
  content: [
    {
      domain: 'PAYMENT',
      id: 901,
      actorUserId: 1,
      actorEmail: 'admin@shopverse.com',
      actionType: 'PAYMENT_REFUNDED',
      resourceType: 'PAYMENT',
      resourceId: 'PAY-9001',
      beforeState: '{"status":"SUCCESS"}',
      afterState: '{"status":"REFUNDED"}',
      reason: 'Customer return approved',
      correlationId: 'corr-pay-901',
      createdAt: '2026-11-12T03:55:00Z',
    },
    {
      domain: 'ORDER',
      id: 702,
      actorUserId: 1,
      actorEmail: 'ops@shopverse.com',
      actionType: 'ORDER_CANCELLED',
      resourceType: 'ORDER',
      resourceId: 'ORD-20261112-100',
      beforeState: 'CONFIRMED',
      afterState: 'CANCELLED',
      reason: 'Out of stock escalation',
      correlationId: 'corr-ord-702',
      createdAt: '2026-11-12T03:45:00Z',
    },
  ],
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
  first: true,
  last: true,
  partialFailures: [],
};

function setupHealthyDashboardMocks() {
  vi.mocked(adminOverviewApi.getPlatformHealth).mockResolvedValue(fullEightServiceHealth);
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

  vi.mocked(adminOrdersApi.getStuckSagas).mockResolvedValue({
    ...emptyPage(5),
    totalElements: 1,
    totalPages: 1,
    empty: false,
    content: [
      {
        sagaId: 'saga-1',
        orderNumber: 'ORD-STUCK-1',
        userId: 24,
        state: 'FAILED_COMPENSATING',
        paymentId: 'PAY-1',
        paymentDeadline: null,
        retryCount: 4,
        lastError: 'Inventory release timeout',
        updatedAt: '2026-11-12T03:30:00Z',
      },
    ],
  });
  vi.mocked(adminOrdersApi.getFailedRefunds).mockResolvedValue({
    ...emptyPage(5),
    totalElements: 1,
    totalPages: 1,
    empty: false,
    content: [
      {
        id: 88,
        orderNumber: 'ORD-FAIL-REFUND-2',
        paymentId: 'PAY-88',
        amount: 99.5,
        currency: 'USD',
        status: 'FAILED',
        retryCount: 3,
        lastError: 'Gateway 503',
        refundIdempotencyKey: 'refund-88',
        nextRetryAt: null,
        processedAt: null,
        createdAt: '2026-11-12T03:20:00Z',
      },
    ],
  });
  vi.mocked(adminPaymentsApi.getPendingRefunds).mockResolvedValue({
    ...emptyPage(5),
    totalElements: 1,
    totalPages: 1,
    empty: false,
    content: [
      {
        paymentId: 'PAY-PENDING-9',
        orderNumber: 'ORD-9901',
        userId: 24,
        amount: 149.0,
        currency: 'USD',
        status: 'REFUND_PENDING',
        paymentMethod: 'RAZORPAY',
        providerTransactionId: 'pay_RZP_99',
        failureReason: null,
        createdAt: '2026-11-12T03:15:00Z',
        gatewayOrderId: 'order_RZP_99',
        gatewayPaymentId: 'pay_RZP_99',
        paymentDeadline: null,
      },
    ],
  });
  vi.mocked(adminOverviewApi.getAggregatedAuditLogs).mockResolvedValue(sampleAuditPage);
}

describe('Package F8.6 — Dashboard Drill-Downs, Service Health Matrix & Cross-Service Audit Explorer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 1,
        name: 'Elena Admin',
        email: 'admin@shopverse.com',
        phone: '+15550101010',
        role: 'ADMIN',
        status: 'ACTIVE',
        modifiedBy: 'SYSTEM',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-11-12T00:00:00Z',
        isAdmin: true,
      },
      isAuthenticated: true,
      isAdmin: true,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });
  });

  describe('AdminDashboardOverview & Drill-Down Queues', () => {
    it('renders 8-service health strip, currency-separated volumes, operational queues, audit preview, and deep-link targets', async () => {
      setupHealthyDashboardMocks();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <AdminDashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('DEGRADED (6/8 UP)')).toBeInTheDocument();
      });

      // Health strip shows all 8 services
      const healthStrip = screen.getByTestId('admin-health-strip');
      expect(within(healthStrip).getByText('discovery-server')).toBeInTheDocument();
      expect(within(healthStrip).getByText('notification-service')).toBeInTheDocument();
      expect(within(healthStrip).getByText('UNKNOWN')).toBeInTheDocument();

      // Currency-separated volumes (never summed across currencies)
      expect(screen.getByText('$24,500.50 gross')).toBeInTheDocument();
      expect(screen.getByText(/485,000\.00 gross/)).toBeInTheDocument();
      expect(screen.getByText('$24,100.00 captured')).toBeInTheDocument();

      // Actionable drill-down links with query params
      expect(
        screen.getByRole('link', { name: 'Review 4 suspended accounts' })
      ).toHaveAttribute('href', '/admin/users?status=SUSPENDED');
      expect(screen.getByRole('link', { name: 'Low stock (5)' })).toHaveAttribute(
        'href',
        '/admin/products?stockState=LOW_STOCK'
      );
      expect(screen.getByRole('link', { name: 'Out (2)' })).toHaveAttribute(
        'href',
        '/admin/products?stockState=OUT_OF_STOCK'
      );
      expect(screen.getByRole('link', { name: 'Inactive (4)' })).toHaveAttribute(
        'href',
        '/admin/products?status=INACTIVE'
      );
      expect(screen.getByRole('link', { name: 'Sagas (1)' })).toHaveAttribute(
        'href',
        '/admin/orders?tab=sagas'
      );
      expect(screen.getByRole('link', { name: 'Outbox (2)' })).toHaveAttribute(
        'href',
        '/admin/orders?tab=refunds'
      );
      expect(screen.getByRole('link', { name: 'Failed deliveries (3)' })).toHaveAttribute(
        'href',
        '/admin/shipments?status=DELIVERY_FAILED'
      );
      expect(
        screen.getByRole('link', { name: 'Open refund attention queue' })
      ).toHaveAttribute('href', '/admin/payments?tab=refundQueue');

      // Exception queues + audit stream render real backend records
      const drilldowns = screen.getByTestId('admin-dashboard-drilldowns');
      expect(within(drilldowns).getByText('ORD-STUCK-1')).toBeInTheDocument();
      expect(
        within(drilldowns).getByRole('link', { name: /ORD-STUCK-1/i })
      ).toHaveAttribute('href', '/admin/orders/ORD-STUCK-1');
      expect(
        within(drilldowns).getByRole('link', { name: /ORD-FAIL-REFUND-2/i })
      ).toHaveAttribute('href', '/admin/orders/ORD-FAIL-REFUND-2');
      expect(
        within(drilldowns).getByRole('link', { name: /PAY-PENDING-9/i })
      ).toHaveAttribute('href', '/admin/payments?tab=refundQueue');

      expect(within(drilldowns).getByText('PAYMENT_REFUNDED')).toBeInTheDocument();
      expect(within(drilldowns).getByText('by admin@shopverse.com')).toBeInTheDocument();
      expect(
        within(drilldowns).getByRole('link', { name: /Explore Full Audit Log/i })
      ).toHaveAttribute('href', '/admin/audit');
    });

    it('isolates failed metrics without fabricating numbers and supports inline Retry recovery', async () => {
      setupHealthyDashboardMocks();
      vi.mocked(adminOverviewApi.getUserMetrics)
        .mockRejectedValueOnce(new Error('user-service down'))
        .mockResolvedValueOnce({
          totalUsers: 120,
          activeUsers: 112,
          inactiveUsers: 3,
          suspendedUsers: 4,
          deactivatedUsers: 1,
          deletedUsers: 0,
          adminUsers: 2,
          customerUsers: 118,
        });
      vi.mocked(adminOrdersApi.getStuckSagas).mockRejectedValue(new Error('order-service down'));

      const user = userEvent.setup();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <AdminDashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('User metrics unavailable')).toBeInTheDocument();
      });
      expect(screen.getByText('Stuck saga queue unavailable.')).toBeInTheDocument();
      // Healthy sibling cards still display real data
      expect(screen.getByText('48')).toBeInTheDocument();

      const retryButton = screen.getByText('User metrics unavailable').closest('div')!;
      await user.click(within(retryButton).getByRole('button', { name: 'Retry' }));

      await waitFor(() => {
        expect(screen.getByText('120')).toBeInTheDocument();
      });
    });

    it('keeps notification-service visible in the dashboard health strip for both UP and DOWN states', async () => {
      setupHealthyDashboardMocks();
      vi.mocked(adminOverviewApi.getPlatformHealth).mockResolvedValue({
        ...fullEightServiceHealth,
        overallStatus: 'UP',
        upCount: 8,
        downCount: 0,
        services: fullEightServiceHealth.services.map((svc) => ({
          ...svc,
          status: 'UP',
          detail: 'UP',
        })),
      });

      const queryClient = createTestClient();
      const { unmount } = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <AdminDashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('UP (8/8 UP)')).toBeInTheDocument();
      });
      const stripUp = screen.getByTestId('admin-health-strip');
      expect(within(stripUp).getByText('notification-service')).toBeInTheDocument();
      expect(within(stripUp).getAllByText('UP').length).toBeGreaterThanOrEqual(8);
      unmount();

      vi.mocked(adminOverviewApi.getPlatformHealth).mockResolvedValue({
        ...fullEightServiceHealth,
        overallStatus: 'DEGRADED',
        upCount: 7,
        downCount: 1,
        services: fullEightServiceHealth.services.map((svc) =>
          svc.service === 'notification-service'
            ? { ...svc, status: 'DOWN', detail: 'Connection refused' }
            : { ...svc, status: 'UP', detail: 'UP' }
        ),
      });

      const downQueryClient = createTestClient();
      render(
        <QueryClientProvider client={downQueryClient}>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <AdminDashboardPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('DEGRADED (7/8 UP)')).toBeInTheDocument();
      });
      const stripDown = screen.getByTestId('admin-health-strip');
      expect(within(stripDown).getByText('notification-service')).toBeInTheDocument();
      expect(within(stripDown).getByText('DOWN')).toBeInTheDocument();
    });
  });

  describe('AdminHealthPage — 8-Service Matrix & External Links', () => {
    it('renders all 8 microservices, UNKNOWN/DEGRADED/UP states, alert banner, external Prometheus/Grafana links, and Refresh Health', async () => {
      vi.mocked(adminOverviewApi.getPlatformHealth).mockResolvedValue(fullEightServiceHealth);
      const user = userEvent.setup();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/health']}>
            <AdminHealthPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('6 / 8')).toBeInTheDocument();
      });

      for (const svc of [
        'api-gateway',
        'discovery-server',
        'user-service',
        'product-service',
        'notification-service',
        'order-service',
        'cart-service',
        'payment-service',
      ]) {
        expect(screen.getByTestId(`health-card-${svc}`)).toBeInTheDocument();
      }

      const notificationCard = screen.getByTestId('health-card-notification-service');
      expect(within(notificationCard).getByText('UNKNOWN')).toBeInTheDocument();
      expect(
        within(notificationCard).getByText('Actuator health returned UNKNOWN')
      ).toBeInTheDocument();

      expect(screen.getByText('Partial service unavailability detected')).toBeInTheDocument();

      const prometheusLink = screen.getByRole('link', {
        name: /Prometheus Scrape Targets/i,
      });
      expect(prometheusLink).toHaveAttribute('href', 'http://localhost:9090/targets');
      expect(prometheusLink).toHaveAttribute('target', '_blank');

      const grafanaLink = screen.getByRole('link', {
        name: /Grafana Monitoring Dashboard/i,
      });
      expect(grafanaLink).toHaveAttribute(
        'href',
        'http://localhost:3000/d/shopverse-microservices-monitoring/shopverse-microservices-monitoring'
      );

      await user.click(screen.getByRole('button', { name: /Refresh Health/i }));
      expect(adminOverviewApi.getPlatformHealth).toHaveBeenCalledTimes(2);
    });

    it('renders notification-service card accurately in both UP and DOWN states on AdminHealthPage', async () => {
      vi.mocked(adminOverviewApi.getPlatformHealth)
        .mockResolvedValueOnce({
          ...fullEightServiceHealth,
          overallStatus: 'UP',
          upCount: 8,
          downCount: 0,
          services: fullEightServiceHealth.services.map((svc) => ({
            ...svc,
            status: 'UP',
            detail: 'Actuator health OK',
          })),
        })
        .mockResolvedValueOnce({
          ...fullEightServiceHealth,
          overallStatus: 'DEGRADED',
          upCount: 7,
          downCount: 1,
          services: fullEightServiceHealth.services.map((svc) =>
            svc.service === 'notification-service'
              ? { ...svc, status: 'DOWN', detail: 'Health endpoint returned HTTP 503' }
              : { ...svc, status: 'UP', detail: 'Actuator health OK' }
          ),
        });

      const user = userEvent.setup();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/health']}>
            <AdminHealthPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('8 / 8')).toBeInTheDocument();
      });
      const upCard = screen.getByTestId('health-card-notification-service');
      expect(within(upCard).getByText('UP')).toBeInTheDocument();
      expect(within(upCard).getByText('Actuator health OK')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Refresh Health/i }));

      await waitFor(() => {
        expect(screen.getByText('7 / 8')).toBeInTheDocument();
      });
      const downCard = screen.getByTestId('health-card-notification-service');
      expect(within(downCard).getByText('DOWN')).toBeInTheDocument();
      expect(within(downCard).getByText('Health endpoint returned HTTP 503')).toBeInTheDocument();
    });

    it('renders explicit error banner and Retry Probe when Gateway health aggregator fails', async () => {
      vi.mocked(adminOverviewApi.getPlatformHealth).mockRejectedValue(
        new Error('Gateway 503')
      );
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/health']}>
            <AdminHealthPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(
          screen.getByText(/Unable to retrieve service health matrix from Gateway/i)
        ).toBeInTheDocument();
      });
      expect(screen.getByRole('button', { name: 'Retry Probe' })).toBeInTheDocument();
      expect(screen.queryByTestId('health-card-api-gateway')).not.toBeInTheDocument();
    });
  });

  describe('AdminAuditPage — Cross-Service Read-Only Explorer', () => {
    it('supports domain/action/actor filtering, displays partialFailures alert safely, opens Before/After drawer, and stays strictly read-only', async () => {
      vi.mocked(adminOverviewApi.getAggregatedAuditLogs)
        .mockResolvedValueOnce({
          ...sampleAuditPage,
          partialFailures: [
            {
              domain: 'SHIPMENT',
              service: 'order-service',
              error: 'Shipment audit store timeout',
            },
          ],
        })
        .mockResolvedValueOnce({
          ...sampleAuditPage,
          content: [sampleAuditPage.content[1]],
          totalElements: 1,
          partialFailures: [],
        });

      const user = userEvent.setup();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/audit']}>
            <AdminAuditPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('PAYMENT_REFUNDED')).toBeInTheDocument();
      });

      // Partial failure alert shown alongside healthy audit entries
      const partialAlert = screen.getByTestId('audit-partial-failures-alert');
      expect(
        within(partialAlert).getByText(/SHIPMENT \(order-service: Shipment audit store timeout\)/i)
      ).toBeInTheDocument();

      // Strict read-only invariant: no edit/delete mutation controls exist
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^edit$/i })).not.toBeInTheDocument();

      // Open detail drawer and inspect Before / After + deep-link
      const orderRow = screen.getByText('ORDER_CANCELLED').closest('tr')!;
      await user.click(within(orderRow).getByRole('button', { name: /Inspect/i }));

      await waitFor(() => {
        expect(screen.getByText('corrId: corr-ord-702')).toBeInTheDocument();
      });
      expect(screen.getByText('CONFIRMED')).toBeInTheDocument();
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Open Target Record in Admin Console' })
      ).toHaveAttribute('href', '/admin/orders/ORD-20261112-100');

      await user.click(screen.getByRole('button', { name: /close/i }));

      // Apply Domain + Action Type filter
      await user.selectOptions(screen.getByLabelText('Domain'), 'ORDER');
      await user.type(screen.getByLabelText('Action Type'), 'ORDER_CANCELLED');

      await waitFor(() => {
        expect(adminOverviewApi.getAggregatedAuditLogs).toHaveBeenLastCalledWith(
          expect.objectContaining({
            domain: 'ORDER',
            actionType: 'ORDER_CANCELLED',
            page: 0,
            size: 20,
          })
        );
      });
    });

    it('distinguishes filtered empty state with Clear filters from hard error state', async () => {
      vi.mocked(adminOverviewApi.getAggregatedAuditLogs)
        .mockResolvedValueOnce(sampleAuditPage)
        .mockResolvedValue({
          ...emptyPage(),
          content: [],
          partialFailures: [],
        });

      const user = userEvent.setup();
      const queryClient = createTestClient();

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/audit']}>
            <AdminAuditPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('PAYMENT_REFUNDED')).toBeInTheDocument();
      });

      await user.selectOptions(screen.getByLabelText('Domain'), 'SHIPMENT');
      await waitFor(() => {
        expect(screen.getByText('No audit entries match these filters')).toBeInTheDocument();
      });
      expect(
        screen.getAllByRole('button', { name: 'Clear filters' }).length
      ).toBeGreaterThanOrEqual(1);

      vi.mocked(adminOverviewApi.getAggregatedAuditLogs).mockRejectedValueOnce(
        new Error('Audit aggregator unavailable')
      );
      await user.click(screen.getByRole('button', { name: /Refresh/i }));

      await waitFor(() => {
        expect(screen.getByText('Audit aggregator unavailable')).toBeInTheDocument();
      });
    });
  });

  describe('URL Search Parameter Drill-Down Initialization Across Admin Pages', () => {
    it('initializes AdminProductsPage filter from ?stockState=LOW_STOCK', async () => {
      vi.mocked(adminProductsApi.getMetrics).mockResolvedValue({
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
      vi.mocked(adminProductsApi.getCategories).mockResolvedValue([
        { category: 'Audio', totalCount: 1, activeCount: 1, outOfStockCount: 0 },
      ]);
      vi.mocked(adminProductsApi.getProducts).mockResolvedValue(emptyPage());

      const queryClient = createTestClient();
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/products?stockState=LOW_STOCK']}>
            <AdminProductsPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(adminProductsApi.getProducts).toHaveBeenCalledWith(
          expect.objectContaining({ stockState: 'LOW_STOCK' })
        );
      });
    });

    it('initializes AdminOrdersPage tab from ?tab=sagas', async () => {
      vi.mocked(adminOrdersApi.getMetrics).mockResolvedValue({
        totalOrders: 10,
        pendingPaymentOrders: 1,
        confirmedOrders: 6,
        shippedOrders: 2,
        deliveredOrders: 1,
        cancelledOrders: 0,
        failedOrders: 0,
        stuckSagaCount: 1,
        failedRefundCount: 0,
        revenueByCurrency: [],
      });
      vi.mocked(adminOrdersApi.getOrders).mockResolvedValue(emptyPage());
      vi.mocked(adminOrdersApi.getStuckSagas).mockResolvedValue(emptyPage());
      vi.mocked(adminOrdersApi.getFailedRefunds).mockResolvedValue(emptyPage());

      const queryClient = createTestClient();
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/orders?tab=sagas']}>
            <AdminOrdersPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(adminOrdersApi.getStuckSagas).toHaveBeenCalled();
      });
    });

    it('initializes AdminUsersPage, AdminShipmentsPage, and AdminPaymentsPage from query params', async () => {
      vi.mocked(adminUsersApi.getMetrics).mockResolvedValue({
        totalUsers: 120,
        activeUsers: 112,
        inactiveUsers: 3,
        suspendedUsers: 4,
        deactivatedUsers: 1,
        deletedUsers: 0,
        adminUsers: 2,
        customerUsers: 118,
      });
      vi.mocked(adminUsersApi.getUsers).mockResolvedValue(emptyPage());
      vi.mocked(adminShipmentsApi.getMetrics).mockResolvedValue({
        totalShipments: 215,
        createdShipments: 12,
        inTransitShipments: 40,
        outForDeliveryShipments: 18,
        deliveredShipments: 140,
        failedDeliveryShipments: 3,
        cancelledShipments: 2,
        countByCarrier: {},
      });
      vi.mocked(adminShipmentsApi.getShipments).mockResolvedValue(emptyPage());
      vi.mocked(adminPaymentsApi.getMetrics).mockResolvedValue({
        totalPayments: 305,
        successPayments: 280,
        pendingPayments: 9,
        declinedPayments: 10,
        refundPendingPayments: 2,
        refundFailedPayments: 1,
        refundedPayments: 3,
        totalsByCurrency: [],
      });
      vi.mocked(adminPaymentsApi.getPayments).mockResolvedValue(emptyPage());
      vi.mocked(adminPaymentsApi.getPendingRefunds).mockResolvedValue(emptyPage());

      const queryClient = createTestClient();
      const first = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/users?status=SUSPENDED']}>
            <AdminUsersPage />
          </MemoryRouter>
        </QueryClientProvider>
      );
      await waitFor(() => {
        expect(adminUsersApi.getUsers).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'SUSPENDED' })
        );
      });
      first.unmount();

      const second = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/shipments?status=DELIVERY_FAILED']}>
            <AdminShipmentsPage />
          </MemoryRouter>
        </QueryClientProvider>
      );
      await waitFor(() => {
        expect(adminShipmentsApi.getShipments).toHaveBeenCalledWith(
          expect.objectContaining({ status: 'DELIVERY_FAILED' })
        );
      });
      second.unmount();

      const third = render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/admin/payments?tab=refundQueue']}>
            <AdminPaymentsPage />
          </MemoryRouter>
        </QueryClientProvider>
      );
      await waitFor(() => {
        expect(adminPaymentsApi.getPendingRefunds).toHaveBeenCalled();
      });
      third.unmount();
    });
  });
});

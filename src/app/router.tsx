import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { CatalogPage } from '@/pages/CatalogPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';
import { OrderHistoryPage } from '@/pages/OrderHistoryPage';
import { OrderDetailsPage } from '@/pages/OrderDetailsPage';
import { AddressesPage } from '@/pages/AddressesPage';
import { ShipmentTrackingPage } from '@/pages/ShipmentTrackingPage';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminUserDetailPage } from '@/pages/admin/AdminUserDetailPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminProductNewPage } from '@/pages/admin/AdminProductNewPage';
import { AdminProductDetailPage } from '@/pages/admin/AdminProductDetailPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from '@/pages/admin/AdminOrderDetailPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminShipmentsPage } from '@/pages/admin/AdminShipmentsPage';
import { AdminHealthPage } from '@/pages/admin/AdminHealthPage';
import { AdminAuditPage } from '@/pages/admin/AdminAuditPage';
import { AdminAiOperationsPage } from '@/pages/admin/AdminAiOperationsPage';
import { AdminAiKnowledgeBasePage } from '@/pages/admin/AdminAiKnowledgeBasePage';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { AdminGuard } from '@/features/auth/components/AdminGuard';
import { ROUTES } from '@/routes';

function LandingPageContainer() {
  return (
    <CustomerLayout>
      <LandingPage />
    </CustomerLayout>
  );
}

function LoginPageContainer() {
  return (
    <AuthLayout>
      <LoginPage />
    </AuthLayout>
  );
}

function RegisterPageContainer() {
  return (
    <AuthLayout>
      <RegisterPage />
    </AuthLayout>
  );
}

function ProfilePageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <ProfilePage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function UnauthorizedPageContainer() {
  return (
    <CustomerLayout>
      <UnauthorizedPage />
    </CustomerLayout>
  );
}

function NotFoundContainer() {
  return (
    <CustomerLayout>
      <NotFoundPage />
    </CustomerLayout>
  );
}

function CartPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <CartPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function CheckoutPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <CheckoutPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function CheckoutConfirmationPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <CheckoutConfirmationPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function OrdersPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <OrderHistoryPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function OrderDetailsPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <OrderDetailsPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function AddressesPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <AddressesPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function ShipmentTrackingPageContainer() {
  return (
    <AuthGuard>
      <CustomerLayout>
        <ShipmentTrackingPage />
      </CustomerLayout>
    </AuthGuard>
  );
}

function PublicCatalogContainer() {
  return (
    <CustomerLayout>
      <CatalogPage />
    </CustomerLayout>
  );
}

function PublicProductDetailContainer() {
  return (
    <CustomerLayout>
      <ProductDetailPage />
    </CustomerLayout>
  );
}

export const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <LandingPageContainer />,
  },
  {
    path: ROUTES.CATALOG.ROOT,
    element: <PublicCatalogContainer />,
  },
  {
    path: ROUTES.CATALOG.PRODUCT_DETAIL,
    element: <PublicProductDetailContainer />,
  },
  {
    path: ROUTES.CATALOG.PRODUCT_DETAIL_SKU,
    element: <PublicProductDetailContainer />,
  },
  {
    path: ROUTES.CATALOG.CATEGORY,
    element: <PublicCatalogContainer />,
  },
  {
    path: ROUTES.AUTH.LOGIN,
    element: <LoginPageContainer />,
  },
  {
    path: ROUTES.AUTH.REGISTER,
    element: <RegisterPageContainer />,
  },
  {
    path: ROUTES.AUTH.PROFILE,
    element: <ProfilePageContainer />,
  },
  {
    path: ROUTES.CART,
    element: <CartPageContainer />,
  },
  {
    path: ROUTES.CHECKOUT.ROOT,
    element: <CheckoutPageContainer />,
  },
  {
    path: ROUTES.CHECKOUT.CONFIRMATION,
    element: <CheckoutConfirmationPageContainer />,
  },
  {
    path: ROUTES.ORDERS.LIST,
    element: <OrdersPageContainer />,
  },
  {
    path: ROUTES.ORDERS.DETAILS,
    element: <OrderDetailsPageContainer />,
  },
  {
    path: ROUTES.ACCOUNT.ADDRESSES,
    element: <AddressesPageContainer />,
  },
  {
    path: ROUTES.SHIPMENTS.TRACKING,
    element: <ShipmentTrackingPageContainer />,
  },
  {
    path: ROUTES.ADMIN.ROOT,
    element: (
      <AdminGuard>
        <AdminLayout />
      </AdminGuard>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />,
      },
      {
        path: 'dashboard',
        element: <AdminDashboardPage />,
      },
      {
        path: 'users',
        element: <AdminUsersPage />,
      },
      {
        path: 'users/:id',
        element: <AdminUserDetailPage />,
      },
      {
        path: 'products',
        element: <AdminProductsPage />,
      },
      {
        path: 'products/new',
        element: <AdminProductNewPage />,
      },
      {
        path: 'products/:id',
        element: <AdminProductDetailPage />,
      },
      {
        path: 'orders',
        element: <AdminOrdersPage />,
      },
      {
        path: 'orders/:orderNumber',
        element: <AdminOrderDetailPage />,
      },
      {
        path: 'payments',
        element: <AdminPaymentsPage />,
      },
      {
        path: 'shipments',
        element: <AdminShipmentsPage />,
      },
      {
        path: 'health',
        element: <AdminHealthPage />,
      },
      {
        path: 'audit',
        element: <AdminAuditPage />,
      },
      {
        path: 'ai-ops',
        element: <AdminAiOperationsPage />,
      },
      {
        path: 'ai-knowledge',
        element: <AdminAiKnowledgeBasePage />,
      },
      {
        path: 'catalog',
        element: <Navigate to={ROUTES.ADMIN.PRODUCTS} replace />,
      },
      {
        path: 'observability',
        element: <Navigate to={ROUTES.ADMIN.HEALTH} replace />,
      },
    ],
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedPageContainer />,
  },
  {
    path: ROUTES.NOT_FOUND,
    element: <NotFoundContainer />,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}

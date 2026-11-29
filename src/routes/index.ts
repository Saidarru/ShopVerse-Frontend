/**
 * Canonical Admin Console Routes (Milestone F8)
 */
export const ADMIN_ROUTES = {
  ROOT: '/admin',
  DASHBOARD: '/admin/dashboard',
  USERS: '/admin/users',
  USER_DETAIL: '/admin/users/:id',
  PRODUCTS: '/admin/products',
  PRODUCT_NEW: '/admin/products/new',
  PRODUCT_DETAIL: '/admin/products/:id',
  ORDERS: '/admin/orders',
  ORDER_DETAIL: '/admin/orders/:orderNumber',
  PAYMENTS: '/admin/payments',
  SHIPMENTS: '/admin/shipments',
  HEALTH: '/admin/health',
  AUDIT: '/admin/audit',
  AI_OPS: '/admin/ai-ops',
  AI_KNOWLEDGE: '/admin/ai-knowledge',
  // Legacy alias targets redirected in router
  CATALOG_ALIAS: '/admin/catalog',
  OBSERVABILITY_ALIAS: '/admin/observability',
} as const;

export const ADMIN_ROUTE_BUILDERS = {
  userDetail: (id: string | number) => `/admin/users/${id}`,
  productDetail: (id: string | number) => `/admin/products/${id}`,
  orderDetail: (orderNumber: string) => `/admin/orders/${encodeURIComponent(orderNumber)}`,
} as const;

/**
 * ShopVerse Canonical Route Constants
 * Aligned with packages F1 through F8.
 */
export const ROUTES = {
  // Public Storefront Routes
  HOME: '/',
  NOT_FOUND: '*',

  // Customer Auth, Catalog, Cart, Checkout, Order & Tracking Routes
  AUTH: {
    LOGIN: '/login',
    REGISTER: '/register',
    FORGOT_PASSWORD: '/forgot-password',
    RESET_PASSWORD: '/reset-password',
    PROFILE: '/profile',
  },
  CATALOG: {
    ROOT: '/catalog',
    PRODUCT_DETAIL: '/products/:id',
    PRODUCT_DETAIL_SKU: '/products/sku/:sku',
    CATEGORY: '/category/:slug',
  },
  CART: '/cart',
  CHECKOUT: {
    ROOT: '/checkout',
    CONFIRMATION: '/checkout/confirmation',
  },
  ORDERS: {
    LIST: '/orders',
    DETAILS: '/orders/:orderId',
  },
  ACCOUNT: {
    ADDRESSES: '/account/addresses',
  },
  SHIPMENTS: {
    TRACKING: '/shipments/:trackingNumber',
  },
  // Admin Console Routes (Milestone F8)
  ADMIN: ADMIN_ROUTES,
} as const;

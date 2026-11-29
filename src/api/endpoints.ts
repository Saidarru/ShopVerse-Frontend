/**
 * Canonical Gateway API Endpoints
 * All endpoints target Spring Cloud Gateway at http://localhost:8080
 */
export const API_ENDPOINTS = {
  // Auth & User Service
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REFRESH: '/api/v1/auth/refresh',
    LOGOUT: '/api/v1/auth/logout',
    LOGOUT_ALL: '/api/v1/auth/logout-all',
  },
  USERS: {
    REGISTER: '/api/v1/users',
    BY_ID: (id: string | number) => `/api/v1/users/${id}`,
    ADDRESSES: {
      LIST: '/api/v1/users/me/addresses',
      CREATE: '/api/v1/users/me/addresses',
      BY_ID: (addressId: string | number) => `/api/v1/users/me/addresses/${addressId}`,
      UPDATE: (addressId: string | number) => `/api/v1/users/me/addresses/${addressId}`,
      SET_DEFAULT_SHIPPING: (addressId: string | number) =>
        `/api/v1/users/me/addresses/${addressId}/default-shipping`,
      SET_DEFAULT_BILLING: (addressId: string | number) =>
        `/api/v1/users/me/addresses/${addressId}/default-billing`,
      DELETE: (addressId: string | number) => `/api/v1/users/me/addresses/${addressId}`,
    },
  },

  // Product Catalog
  PRODUCTS: {
    LIST: '/api/v1/products',
    BY_ID: (id: string | number) => `/api/v1/products/${id}`,
    STATUS: (id: string | number) => `/api/v1/products/${id}/status`,
    BY_SKU: (sku: string) => `/api/v1/products/sku/${sku}`,
    BATCH: '/api/v1/products/batch',
  },

  // Shopping Cart
  CART: {
    GET: '/api/v1/cart',
    ADD_ITEM: '/api/v1/cart/items',
    UPDATE_ITEM: (productId: string | number) => `/api/v1/cart/items/${productId}`,
    REMOVE_ITEM: (productId: string | number) => `/api/v1/cart/items/${productId}`,
    CLEAR: '/api/v1/cart',
    CHECKOUT: '/api/v1/cart/checkout',
  },

  // Orders
  ORDERS: {
    CREATE: '/api/v1/orders',
    BY_ID: (id: string | number) => `/api/v1/orders/${id}`,
    LIST: '/api/v1/orders',
    CANCEL: (id: string | number) => `/api/v1/orders/${id}/cancel`,
    SHIPMENT: (orderNumber: string) => `/api/v1/orders/${orderNumber}/shipment`,
  },

  // Payments
  PAYMENTS: {
    CREATE: '/api/v1/payments',
    VERIFY: '/api/v1/payments/verify',
    BY_ORDER: (orderNumber: string) => `/api/v1/payments/order/${orderNumber}`,
    BY_ID: (paymentId: string | number) => `/api/v1/payments/${paymentId}`,
  },

  // Logistics & Shipments
  SHIPMENTS: {
    BY_TRACKING: (trackingNumber: string) => `/api/v1/shipments/${trackingNumber}`,
    TRACKING_EVENTS: (trackingNumber: string) => `/api/v1/shipments/${trackingNumber}/tracking`,
    DISPATCH: '/api/v1/shipments',
    INGEST_EVENT: (trackingNumber: string) => `/api/v1/shipments/${trackingNumber}/events`,
  },

  // Admin Operations Portal (Milestone F8, ADMIN role strictly required)
  ADMIN: {
    USERS: {
      LIST: '/api/v1/admin/users',
      METRICS: '/api/v1/admin/users/metrics',
      BY_ID: (id: string | number) => `/api/v1/admin/users/${id}`,
      CREATE: '/api/v1/admin/users',
      UPDATE_STATUS: (id: string | number) => `/api/v1/admin/users/${id}/status`,
      REVOKE_SESSIONS: (id: string | number) => `/api/v1/admin/users/${id}/revoke-sessions`,
      AUDIT_LOGS: '/api/v1/admin/users/audit-logs',
    },
    PRODUCTS: {
      LIST: '/api/v1/admin/products',
      METRICS: '/api/v1/admin/products/metrics',
      CATEGORIES: '/api/v1/admin/products/categories',
      ADJUST_STOCK: (id: string | number) => `/api/v1/admin/products/${id}/stock`,
      AUDIT_LOGS: '/api/v1/admin/products/audit-logs',
    },
    ORDERS: {
      LIST: '/api/v1/admin/orders',
      BY_NUMBER: (orderNumber: string) => `/api/v1/admin/orders/${orderNumber}`,
      METRICS: '/api/v1/admin/orders/metrics',
      STUCK_SAGAS: '/api/v1/admin/orders/sagas/stuck',
      FAILED_REFUNDS: '/api/v1/admin/orders/refunds/failed',
      RETRY_REFUND: (outboxId: string | number) => `/api/v1/admin/orders/refunds/${outboxId}/retry`,
      AUDIT_LOGS: '/api/v1/admin/orders/audit-logs',
    },
    SHIPMENTS: {
      LIST: '/api/v1/admin/shipments',
      METRICS: '/api/v1/admin/shipments/metrics',
      INGEST_EVENT: (trackingNumber: string) => `/api/v1/admin/shipments/${trackingNumber}/events`,
      AUDIT_LOGS: '/api/v1/admin/shipments/audit-logs',
    },
    PAYMENTS: {
      LIST: '/api/v1/admin/payments',
      PENDING_REFUNDS: '/api/v1/admin/payments/refunds/pending',
      METRICS: '/api/v1/admin/payments/metrics',
      AUDIT_LOGS: '/api/v1/admin/payments/audit-logs',
      REFUND: (paymentId: string) => `/api/v1/payments/${paymentId}/refund`,
    },
    PLATFORM: {
      HEALTH: '/api/v1/admin/health',
      AUDIT_LOGS: '/api/v1/admin/audit-logs',
    },
  },

  // Actuator Health
  ACTUATOR: {
    HEALTH: '/actuator/health',
  },

  // AI Operations & Dual-Agent Platform (Phase 5)
  AI: {
    CHAT: '/api/v1/ai/chat',
    CONVERSATIONS: {
      LIST: '/api/v1/ai/conversations',
      ACTIVE: '/api/v1/ai/conversations/active',
      BY_ID: (id: string | number) => `/api/v1/ai/conversations/${id}`,
      CREATE: '/api/v1/ai/conversations',
      RENAME: (id: string | number) => `/api/v1/ai/conversations/${id}/title`,
      DELETE: (id: string | number) => `/api/v1/ai/conversations/${id}`,
    },
    ADMIN: {
      CHAT: '/api/v1/ai/admin/agent/chat',
      REPORTS: {
        LATEST: '/api/v1/ai/admin/reports/latest',
        LIST: '/api/v1/ai/admin/reports',
        BY_ID: (id: string) => `/api/v1/ai/admin/reports/${id}`,
        GENERATE: '/api/v1/ai/admin/reports/generate',
        SCHEDULE: '/api/v1/ai/admin/reports/schedule',
      },
      DOCUMENTS: {
        LIST: '/api/v1/ai/admin/documents',
        UPLOAD: '/api/v1/ai/admin/documents',
        BY_ID: (id: string) => `/api/v1/ai/admin/documents/${id}`,
        REINGEST: (id: string) => `/api/v1/ai/admin/documents/${id}/reingest`,
        DELETE: (id: string) => `/api/v1/ai/admin/documents/${id}`,
        TEST_RETRIEVAL: '/api/v1/ai/admin/documents/test-retrieval',
      },
    },
  },
} as const;

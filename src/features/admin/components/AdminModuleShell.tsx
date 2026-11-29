import React from 'react';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ADMIN_ROUTES } from '@/routes';
import { AdminPageHeader } from './AdminPageHeader';
import { AdminPlaceholderState, type AdminPlaceholderStateProps } from './AdminPlaceholderState';

export type AdminModuleKey =
  | 'users'
  | 'userDetail'
  | 'products'
  | 'productNew'
  | 'productDetail'
  | 'orders'
  | 'orderDetail'
  | 'payments'
  | 'shipments'
  | 'health'
  | 'audit';

interface AdminModuleConfig extends AdminPlaceholderStateProps {
  headerTitle: string;
  headerDescription: string;
  badgeText: string;
}

const MODULE_CONFIGS: Record<AdminModuleKey, AdminModuleConfig> = {
  users: {
    headerTitle: 'User Directory & Governance',
    headerDescription: 'Search customer and admin accounts, inspect status, create customer accounts, and manage session revocations.',
    badgeText: 'Package F8.4',
    moduleTitle: 'Users',
    targetMilestone: 'F8.4',
    summary: 'F8.2 User Service admin APIs and self/last-admin guards are live. Full searchable tables and lifecycle action drawers deliver in F8.4.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.USERS.LIST}`,
      `GET ${API_ENDPOINTS.ADMIN.USERS.METRICS}`,
      `POST ${API_ENDPOINTS.ADMIN.USERS.CREATE}`,
      `PATCH ${API_ENDPOINTS.ADMIN.USERS.UPDATE_STATUS(':id')}`,
      `POST ${API_ENDPOINTS.ADMIN.USERS.REVOKE_SESSIONS(':id')}`,
    ],
    plannedCapabilities: [
      'Search directory by name/email with role and status filtering',
      'Create USER-role customer accounts (ADMIN escalation blocked)',
      'Suspend/deactivate users with reason capture and automatic token revocation',
      'Inspect per-user audit events and force-revoke refresh tokens',
    ],
  },
  userDetail: {
    headerTitle: 'User Account Dossier',
    headerDescription: 'Inspect account lifecycle state, active session revocation history, and audit trail for a specific account.',
    badgeText: 'Package F8.4',
    moduleTitle: 'User Detail',
    targetMilestone: 'F8.4',
    summary: 'Routed user inspection frame wired under F8.3. Interactive lifecycle transitions and session revocation actions deliver in F8.4.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.USERS.BY_ID(':id')}`,
      `PATCH ${API_ENDPOINTS.ADMIN.USERS.UPDATE_STATUS(':id')}`,
      `POST ${API_ENDPOINTS.ADMIN.USERS.REVOKE_SESSIONS(':id')}`,
    ],
    plannedCapabilities: [
      'Detailed identity metadata, timestamps, and modifiedBy attribution',
      'Reason-audited status transition dialog with self/last-admin protection',
      'One-click all-device refresh session revocation',
    ],
    primaryLink: { label: 'All Users', to: ADMIN_ROUTES.USERS },
  },
  products: {
    headerTitle: 'Catalog & Inventory Management',
    headerDescription: 'Manage product listings, categories, stock thresholds, and atomic inventory adjustments.',
    badgeText: 'Package F8.4',
    moduleTitle: 'Products & Inventory',
    targetMilestone: 'F8.4',
    summary: 'F8.2 Product Service admin APIs and atomic stock adjustment locks are verified. Full catalog table and stock drawers deliver in F8.4.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.PRODUCTS.LIST}`,
      `GET ${API_ENDPOINTS.ADMIN.PRODUCTS.METRICS}`,
      `GET ${API_ENDPOINTS.ADMIN.PRODUCTS.CATEGORIES}`,
      `PATCH ${API_ENDPOINTS.ADMIN.PRODUCTS.ADJUST_STOCK(':id')}`,
    ],
    plannedCapabilities: [
      'Filter catalog by category, product status, and stockState (LOW_STOCK, OUT_OF_STOCK)',
      'Atomic stock quantity delta adjustments with negative-stock conflict guards',
      'Quick navigation to create and edit product views',
    ],
    primaryLink: { label: 'New Product Route', to: ADMIN_ROUTES.PRODUCT_NEW },
  },
  productNew: {
    headerTitle: 'Create Catalog Product',
    headerDescription: 'Publish a new SKU into the ShopVerse product catalog with initial pricing and stock count.',
    badgeText: 'Package F8.4',
    moduleTitle: 'New Product',
    targetMilestone: 'F8.4',
    summary: 'Dedicated creation route protected under AdminGuard and AdminLayout. Form schema and submission land in F8.4.',
    availableEndpoints: ['POST /api/v1/products', `GET ${API_ENDPOINTS.ADMIN.PRODUCTS.CATEGORIES}`],
    plannedCapabilities: [
      'Validated SKU, title, description, price, category, and stock inputs',
      'Category quick-select sourced live from existing catalog categories',
    ],
    primaryLink: { label: 'Catalog List', to: ADMIN_ROUTES.PRODUCTS },
  },
  productDetail: {
    headerTitle: 'Product Editor & Stock Control',
    headerDescription: 'Edit product metadata, activate or deactivate listings, and execute audited stock adjustments.',
    badgeText: 'Package F8.4',
    moduleTitle: 'Product Detail',
    targetMilestone: 'F8.4',
    summary: 'Protected product editor route ready for F8.4 catalog mutation workflows.',
    availableEndpoints: [
      'GET /api/v1/products/:id',
      'PUT /api/v1/products/:id',
      'PATCH /api/v1/products/:id/status',
      `PATCH ${API_ENDPOINTS.ADMIN.PRODUCTS.ADJUST_STOCK(':id')}`,
    ],
    plannedCapabilities: [
      'Update pricing, description, and product lifecycle status',
      'Execute positive or negative stock delta adjustments with reason logging',
    ],
    primaryLink: { label: 'Catalog List', to: ADMIN_ROUTES.PRODUCTS },
  },
  orders: {
    headerTitle: 'Orders & Distributed Saga Console',
    headerDescription: 'Inspect all platform orders, triage stuck distributed sagas, and manage failed refund outbox retries.',
    badgeText: 'Package F8.5',
    moduleTitle: 'Orders',
    targetMilestone: 'F8.5',
    summary: 'F8.2 order search, stuck-saga queries, and atomic refund-outbox retries are live. Full operational UI arrives in F8.5.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.ORDERS.LIST}`,
      `GET ${API_ENDPOINTS.ADMIN.ORDERS.METRICS}`,
      `GET ${API_ENDPOINTS.ADMIN.ORDERS.STUCK_SAGAS}`,
      `GET ${API_ENDPOINTS.ADMIN.ORDERS.FAILED_REFUNDS}`,
      `POST ${API_ENDPOINTS.ADMIN.ORDERS.RETRY_REFUND(':outboxId')}`,
    ],
    plannedCapabilities: [
      'Multi-filter order search by orderNumber, status, userId, and date range',
      'Dedicated stuck saga and failed refund outbox recovery queues',
      'Idempotent refund outbox manual retry with reason capture',
    ],
  },
  orderDetail: {
    headerTitle: 'Order, Saga & Fulfillment Dossier',
    headerDescription: 'Inspect full order snapshot, saga step progression, shipment state, and refund outbox entries.',
    badgeText: 'Package F8.5',
    moduleTitle: 'Order Detail',
    targetMilestone: 'F8.5',
    summary: 'Order dossier route mounted under AdminLayout; complete timeline and operational actions deliver in F8.5.',
    availableEndpoints: [`GET ${API_ENDPOINTS.ADMIN.ORDERS.BY_NUMBER(':orderNumber')}`],
    plannedCapabilities: [
      'Immutable shipping/billing address snapshots and line-item ledger',
      'Saga state timeline and compensating action inspection',
      'Direct links into shipment tracking and payment refund workflows',
    ],
    primaryLink: { label: 'All Orders', to: ADMIN_ROUTES.ORDERS },
  },
  payments: {
    headerTitle: 'Payments & Idempotent Refunds',
    headerDescription: 'Monitor payment ledger outcomes, reconcile ambiguous refunds, and execute idempotent refunds safely.',
    badgeText: 'Package F8.5',
    moduleTitle: 'Payments & Refunds',
    targetMilestone: 'F8.5',
    summary: 'F8.2 idempotent refund enforcement and REFUND_PENDING/REFUND_FAILED triage queues are verified. Interactive controls deliver in F8.5.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.PAYMENTS.LIST}`,
      `GET ${API_ENDPOINTS.ADMIN.PAYMENTS.PENDING_REFUNDS}`,
      `GET ${API_ENDPOINTS.ADMIN.PAYMENTS.METRICS}`,
      `POST ${API_ENDPOINTS.ADMIN.PAYMENTS.REFUND(':paymentId')}`,
    ],
    plannedCapabilities: [
      'Currency-separated payment volume breakdown and ledger filtering',
      'Dedicated REFUND_PENDING / REFUND_FAILED reconciliation view',
      'Idempotency-Key-protected manual refund modal preventing double charges',
    ],
  },
  shipments: {
    headerTitle: 'Shipments & Fulfillment Operations',
    headerDescription: 'Oversee carrier assignments, shipment lifecycle states, and manual carrier tracking event ingestion.',
    badgeText: 'Package F8.5',
    moduleTitle: 'Shipments',
    targetMilestone: 'F8.5',
    summary: 'F8.2 admin-only tracking ingestion and carrier metrics APIs are live. Interactive shipment workbench delivers in F8.5.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.SHIPMENTS.LIST}`,
      `GET ${API_ENDPOINTS.ADMIN.SHIPMENTS.METRICS}`,
      `POST ${API_ENDPOINTS.ADMIN.SHIPMENTS.INGEST_EVENT(':trackingNumber')}`,
    ],
    plannedCapabilities: [
      'Search shipments by tracking number, orderNumber, carrier, and status',
      'Dispatch shipments and ingest verified carrier tracking events with audit trail',
    ],
  },
  health: {
    headerTitle: 'Platform Service Health',
    headerDescription: 'Monitor Gateway-aggregated actuator probes and bounded latency across all ShopVerse microservices.',
    badgeText: 'Package F8.6',
    moduleTitle: 'Platform Health',
    targetMilestone: 'F8.6',
    summary: 'Gateway `/api/v1/admin/health` endpoint is active and already feeds the Dashboard strip. Full diagnostic tables arrive in F8.6.',
    availableEndpoints: [`GET ${API_ENDPOINTS.ADMIN.PLATFORM.HEALTH}`],
    plannedCapabilities: [
      'Auto-refresh controls, latency comparison, and sanitized probe detail history',
      'Quick correlation links to service audit trails',
    ],
  },
  audit: {
    headerTitle: 'Cross-Service Admin Audit Log',
    headerDescription: 'Query immutable administrative audit trails aggregated concurrently across User, Product, Order, Shipment, and Payment domains.',
    badgeText: 'Package F8.6',
    moduleTitle: 'Audit Log',
    targetMilestone: 'F8.6',
    summary: 'Gateway `/api/v1/admin/audit-logs` concurrent aggregator with partialFailures reporting is live. Filterable explorer delivers in F8.6.',
    availableEndpoints: [
      `GET ${API_ENDPOINTS.ADMIN.PLATFORM.AUDIT_LOGS}`,
      `GET ${API_ENDPOINTS.ADMIN.USERS.AUDIT_LOGS}`,
      `GET ${API_ENDPOINTS.ADMIN.PRODUCTS.AUDIT_LOGS}`,
      `GET ${API_ENDPOINTS.ADMIN.ORDERS.AUDIT_LOGS}`,
      `GET ${API_ENDPOINTS.ADMIN.PAYMENTS.AUDIT_LOGS}`,
    ],
    plannedCapabilities: [
      'Domain, actionType, actorEmail, date range, and free-text query filtering',
      'Before/after state inspection and correlationId cross-referencing',
      'Explicit partialFailures warning banner if any upstream service is offline',
    ],
  },
};

export interface AdminModuleShellProps {
  moduleKey: AdminModuleKey;
  resourceIdentifier?: string;
}

export const AdminModuleShell: React.FC<AdminModuleShellProps> = ({
  moduleKey,
  resourceIdentifier,
}) => {
  const cfg = MODULE_CONFIGS[moduleKey];
  const title = resourceIdentifier
    ? `${cfg.headerTitle}: ${resourceIdentifier}`
    : cfg.headerTitle;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={title}
        description={cfg.headerDescription}
        badgeText={cfg.badgeText}
        badgeVariant="outline"
      />
      <AdminPlaceholderState
        moduleTitle={cfg.moduleTitle}
        targetMilestone={cfg.targetMilestone}
        summary={cfg.summary}
        availableEndpoints={cfg.availableEndpoints}
        plannedCapabilities={cfg.plannedCapabilities}
        primaryLink={cfg.primaryLink}
      />
    </div>
  );
};

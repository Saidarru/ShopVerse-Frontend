import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BookOpen,
  Bot,
  CreditCard,
  FileSearch,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Truck,
  Users,
} from 'lucide-react';
import { ADMIN_ROUTES } from '@/routes';

export interface AdminNavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  matchPrefixes: string[];
  badge?: string;
}

export interface AdminNavSection {
  id: string;
  label: string;
  items: AdminNavItem[];
}

/**
 * Canonical 4-section Admin Sidebar navigation grouped by operator workflow.
 */
export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        to: ADMIN_ROUTES.DASHBOARD,
        icon: LayoutDashboard,
        matchPrefixes: [ADMIN_ROUTES.DASHBOARD, ADMIN_ROUTES.ROOT],
      },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    items: [
      {
        id: 'orders',
        label: 'Orders',
        to: ADMIN_ROUTES.ORDERS,
        icon: ShoppingBag,
        matchPrefixes: [ADMIN_ROUTES.ORDERS],
      },
      {
        id: 'shipments',
        label: 'Shipments',
        to: ADMIN_ROUTES.SHIPMENTS,
        icon: Truck,
        matchPrefixes: [ADMIN_ROUTES.SHIPMENTS],
      },
      {
        id: 'payments',
        label: 'Payments & Refunds',
        to: ADMIN_ROUTES.PAYMENTS,
        icon: CreditCard,
        matchPrefixes: [ADMIN_ROUTES.PAYMENTS],
      },
    ],
  },
  {
    id: 'catalog-users',
    label: 'Catalog & Users',
    items: [
      {
        id: 'products',
        label: 'Products',
        to: ADMIN_ROUTES.PRODUCTS,
        icon: Package,
        matchPrefixes: [ADMIN_ROUTES.PRODUCTS],
      },
      {
        id: 'users',
        label: 'Users',
        to: ADMIN_ROUTES.USERS,
        icon: Users,
        matchPrefixes: [ADMIN_ROUTES.USERS],
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [
      {
        id: 'health',
        label: 'Platform Health',
        to: ADMIN_ROUTES.HEALTH,
        icon: Activity,
        matchPrefixes: [ADMIN_ROUTES.HEALTH],
      },
      {
        id: 'audit',
        label: 'Audit Log',
        to: ADMIN_ROUTES.AUDIT,
        icon: FileSearch,
        matchPrefixes: [ADMIN_ROUTES.AUDIT],
      },
      {
        id: 'ai-ops',
        label: 'AI Operations',
        to: ADMIN_ROUTES.AI_OPS,
        icon: Bot,
        matchPrefixes: [ADMIN_ROUTES.AI_OPS],
      },
      {
        id: 'ai-knowledge',
        label: 'AI Knowledge Base',
        to: ADMIN_ROUTES.AI_KNOWLEDGE,
        icon: BookOpen,
        matchPrefixes: [ADMIN_ROUTES.AI_KNOWLEDGE],
      },
    ],
  },
];

export interface AdminBreadcrumb {
  label: string;
  to?: string;
}

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  users: 'Users',
  products: 'Products',
  orders: 'Orders',
  payments: 'Payments & Refunds',
  shipments: 'Shipments',
  health: 'Platform Health',
  audit: 'Audit Log',
  'ai-ops': 'AI Operations',
  'ai-knowledge': 'AI Knowledge Base',
  new: 'Create Product',
};

export function buildAdminBreadcrumbs(pathname: string): AdminBreadcrumb[] {
  const clean = pathname.replace(/\/+$/, '');
  const crumbs: AdminBreadcrumb[] = [
    { label: 'Admin Console', to: ADMIN_ROUTES.DASHBOARD },
  ];

  if (!clean.startsWith('/admin') || clean === '/admin' || clean === '/admin/dashboard') {
    crumbs.push({ label: 'Dashboard' });
    return crumbs;
  }

  const segments = clean.slice('/admin/'.length).split('/').filter(Boolean);
  let cumulativePath = '/admin';

  segments.forEach((segment, index) => {
    cumulativePath += `/${segment}`;
    const isLast = index === segments.length - 1;
    const mapped = SEGMENT_LABELS[segment];
    const label = mapped ?? decodeURIComponent(segment);

    crumbs.push(isLast ? { label } : { label, to: cumulativePath });
  });

  return crumbs;
}

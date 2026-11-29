export interface AdminUserMetricsResponse {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  suspendedUsers: number;
  deactivatedUsers: number;
  deletedUsers: number;
  adminUsers: number;
  customerUsers: number;
}

export interface AdminProductMetricsResponse {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  outOfStockProducts: number;
  lowStockProducts: number;
  lowStockThreshold: number;
  totalUnitsInStock: number;
  distinctCategories: number;
  activeReservedUnits: number;
}

export interface AdminCurrencyRevenueDto {
  currency: string;
  orderCount: number;
  grossVolume: number;
  refundedVolume: number;
}

export interface AdminOrderMetricsResponse {
  totalOrders: number;
  pendingPaymentOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  failedOrders: number;
  stuckSagaCount: number;
  failedRefundCount: number;
  revenueByCurrency: AdminCurrencyRevenueDto[];
}

export interface AdminShipmentMetricsResponse {
  totalShipments: number;
  createdShipments: number;
  inTransitShipments: number;
  outForDeliveryShipments: number;
  deliveredShipments: number;
  failedDeliveryShipments: number;
  cancelledShipments: number;
  countByCarrier: Record<string, number>;
}

export interface AdminCurrencyPaymentMetricsDto {
  currency: string;
  paymentCount: number;
  capturedVolume: number;
  refundedVolume: number;
}

export interface AdminPaymentMetricsResponse {
  totalPayments: number;
  successPayments: number;
  pendingPayments: number;
  declinedPayments: number;
  refundPendingPayments: number;
  refundFailedPayments: number;
  refundedPayments: number;
  totalsByCurrency: AdminCurrencyPaymentMetricsDto[];
}

export type ServiceHealthState = 'UP' | 'DEGRADED' | 'DOWN' | 'UNKNOWN';

export interface AdminServiceHealthDto {
  service: string;
  status: ServiceHealthState;
  latencyMs: number;
  checkedAt: string;
  detail: string;
}

export interface AdminHealthSummaryResponse {
  overallStatus: ServiceHealthState;
  checkedAt: string;
  totalServices: number;
  upCount: number;
  downCount: number;
  services: AdminServiceHealthDto[];
}

export type AdminAuditDomain = 'USER' | 'PRODUCT' | 'ORDER' | 'SHIPMENT' | 'PAYMENT';

export interface AdminAggregatedAuditLogItem {
  domain: AdminAuditDomain | string;
  id: number | null;
  actorUserId: number | null;
  actorEmail: string | null;
  actionType: string | null;
  resourceType: string | null;
  resourceId: string | null;
  beforeState: string | null;
  afterState: string | null;
  reason: string | null;
  correlationId: string | null;
  createdAt: string | null;
}

export interface AdminAuditPartialFailureDto {
  domain: string;
  service: string;
  error: string;
}

export interface AdminAggregatedAuditLogResponse {
  content: AdminAggregatedAuditLogItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  partialFailures: AdminAuditPartialFailureDto[];
}

export interface AdminAggregatedAuditQueryParams {
  domain?: AdminAuditDomain | '';
  actionType?: string;
  actorEmail?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

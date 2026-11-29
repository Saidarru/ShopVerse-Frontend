import type { PagedResponse } from '@/features/orders/types/orderTypes';

export type AdminPagedResponse<T> = PagedResponse<T>;

export interface AdminAuditLogResponse {
  auditId: string;
  actorUserId: number | null;
  actorEmail: string;
  actionType: string;
  domain: string;
  resourceType: string;
  resourceId: string;
  beforeState: string | null;
  afterState: string | null;
  reason: string | null;
  correlationId: string | null;
  createdAt: string;
}

export interface AdminAuditLogQueryParams {
  actionType?: string;
  actorEmail?: string;
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

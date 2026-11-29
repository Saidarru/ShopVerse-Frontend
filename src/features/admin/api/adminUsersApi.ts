import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { UserResponse } from '@/features/auth/types/authTypes';
import type { AdminUserMetricsResponse } from '../types/adminTypes';
import type { AdminAuditLogQueryParams, AdminAuditLogResponse, AdminPagedResponse } from '../types/adminOperationsTypes';
import type {
  AdminCreateUserRequest,
  AdminRevokeSessionsRequest,
  AdminUpdateUserProfileRequest,
  AdminUpdateUserStatusRequest,
  AdminUsersPageResponse,
  AdminUsersQueryParams,
  UserSessionRevocationResponse,
} from '../types/adminUserTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

export const adminUsersApi = {
  async getUsers(params: AdminUsersQueryParams = {}): Promise<AdminUsersPageResponse> {
    const response = await apiClient.get<AdminUsersPageResponse>(API_ENDPOINTS.ADMIN.USERS.LIST, {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'createdAt,desc',
        q: normalizeQueryParam(params.q),
        role: normalizeQueryParam(params.role),
        status: normalizeQueryParam(params.status),
      },
    });
    return response.data;
  },

  async getUserById(id: string | number): Promise<UserResponse> {
    const response = await apiClient.get<UserResponse>(API_ENDPOINTS.ADMIN.USERS.BY_ID(id));
    return response.data;
  },

  async getMetrics(): Promise<AdminUserMetricsResponse> {
    const response = await apiClient.get<AdminUserMetricsResponse>(API_ENDPOINTS.ADMIN.USERS.METRICS);
    return response.data;
  },

  async createUser(payload: AdminCreateUserRequest): Promise<UserResponse> {
    const response = await apiClient.post<UserResponse>(API_ENDPOINTS.ADMIN.USERS.CREATE, payload);
    return response.data;
  },

  async updateProfile(
    id: string | number,
    payload: AdminUpdateUserProfileRequest
  ): Promise<UserResponse> {
    const response = await apiClient.patch<UserResponse>(API_ENDPOINTS.USERS.BY_ID(id), payload);
    return response.data;
  },

  async updateStatus(
    id: string | number,
    payload: AdminUpdateUserStatusRequest
  ): Promise<UserResponse> {
    const response = await apiClient.patch<UserResponse>(
      API_ENDPOINTS.ADMIN.USERS.UPDATE_STATUS(id),
      payload
    );
    return response.data;
  },

  async revokeSessions(
    id: string | number,
    payload: AdminRevokeSessionsRequest = {}
  ): Promise<UserSessionRevocationResponse> {
    const response = await apiClient.post<UserSessionRevocationResponse>(
      API_ENDPOINTS.ADMIN.USERS.REVOKE_SESSIONS(id),
      payload
    );
    return response.data;
  },

  async getAuditLogs(
    params: AdminAuditLogQueryParams = {}
  ): Promise<AdminPagedResponse<AdminAuditLogResponse>> {
    const response = await apiClient.get<AdminPagedResponse<AdminAuditLogResponse>>(
      API_ENDPOINTS.ADMIN.USERS.AUDIT_LOGS,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 10,
          actionType: normalizeQueryParam(params.actionType),
          actorEmail: normalizeQueryParam(params.actorEmail),
          q: normalizeQueryParam(params.q),
          from: normalizeQueryParam(params.from),
          to: normalizeQueryParam(params.to),
        },
      }
    );
    return response.data;
  },
};

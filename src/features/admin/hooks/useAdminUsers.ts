import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminUsersApi } from '../api/adminUsersApi';
import { adminOverviewKeys } from './useAdminOverview';
import type { AdminAuditLogQueryParams } from '../types/adminOperationsTypes';
import type {
  AdminCreateUserRequest,
  AdminRevokeSessionsRequest,
  AdminUpdateUserProfileRequest,
  AdminUpdateUserStatusRequest,
  AdminUsersQueryParams,
} from '../types/adminUserTypes';

export const adminUsersKeys = {
  all: ['admin', 'users'] as const,
  lists: () => [...adminUsersKeys.all, 'list'] as const,
  list: (params: AdminUsersQueryParams) => [...adminUsersKeys.lists(), params] as const,
  metrics: () => [...adminUsersKeys.all, 'metrics'] as const,
  details: () => [...adminUsersKeys.all, 'detail'] as const,
  detail: (id: string | number) => [...adminUsersKeys.details(), String(id)] as const,
  auditLogs: (params: AdminAuditLogQueryParams) => [...adminUsersKeys.all, 'audit', params] as const,
};

export function useAdminUsersList(params: AdminUsersQueryParams) {
  return useQuery({
    queryKey: adminUsersKeys.list(params),
    queryFn: () => adminUsersApi.getUsers(params),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    retry: false,
  });
}

export function useAdminUserMetrics() {
  return useQuery({
    queryKey: adminUsersKeys.metrics(),
    queryFn: () => adminUsersApi.getMetrics(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminUserDetail(id?: string | number) {
  return useQuery({
    queryKey: adminUsersKeys.detail(id ?? ''),
    queryFn: () => adminUsersApi.getUserById(id!),
    enabled: id !== undefined && String(id).trim().length > 0,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminUserAuditLogs(params: AdminAuditLogQueryParams, enabled = true) {
  return useQuery({
    queryKey: adminUsersKeys.auditLogs(params),
    queryFn: () => adminUsersApi.getAuditLogs(params),
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminCreateUserRequest) => adminUsersApi.createUser(payload),
    onSuccess: (created) => {
      toast.success(`Customer account created for ${created.email}.`);
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.userMetrics });
    },
  });
}

export function useAdminUpdateUserProfile(userId: string | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminUpdateUserProfileRequest) =>
      adminUsersApi.updateProfile(userId, payload),
    onSuccess: () => {
      toast.success('User profile details updated.');
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.detail(userId) });
    },
  });
}

export function useAdminUpdateUserStatus(userId: string | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminUpdateUserStatusRequest) =>
      adminUsersApi.updateStatus(userId, payload),
    onSuccess: (updated) => {
      const revokedMsg =
        updated.status !== 'ACTIVE' ? ' Active refresh sessions were revoked.' : '';
      toast.success(`Account status set to ${updated.status}.${revokedMsg}`);
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.detail(userId) });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.userMetrics });
    },
  });
}

export function useAdminRevokeUserSessions(userId: string | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminRevokeSessionsRequest) =>
      adminUsersApi.revokeSessions(userId, payload),
    onSuccess: (res) => {
      toast.success(
        `${res.revokedTokenCount} active session token${res.revokedTokenCount === 1 ? '' : 's'} revoked.`
      );
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.detail(userId) });
      queryClient.invalidateQueries({ queryKey: adminUsersKeys.all });
    },
  });
}

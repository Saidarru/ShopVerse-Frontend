import type { UserResponse, UserRole, UserStatus } from '@/features/auth/types/authTypes';
import type { AdminPagedResponse } from './adminOperationsTypes';

export type AdminUserSortField =
  | 'id'
  | 'name'
  | 'email'
  | 'role'
  | 'status'
  | 'createdAt'
  | 'updatedAt';

export interface AdminUsersQueryParams {
  q?: string;
  role?: UserRole | '';
  status?: UserStatus | '';
  page?: number;
  size?: number;
  sort?: string;
}

export interface AdminCreateUserRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface AdminUpdateUserProfileRequest {
  name: string;
  phone: string;
}

export interface AdminUpdateUserStatusRequest {
  status: UserStatus;
  reason?: string;
}

export interface AdminRevokeSessionsRequest {
  reason?: string;
}

export interface UserSessionRevocationResponse {
  userId: number;
  revokedTokenCount: number;
  message: string;
}

export type AdminUsersPageResponse = AdminPagedResponse<UserResponse>;

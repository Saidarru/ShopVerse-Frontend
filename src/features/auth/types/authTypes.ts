/**
 * ShopVerse User Role enumeration
 */
export type UserRole = 'USER' | 'ADMIN' | 'ROLE_USER' | 'ROLE_ADMIN' | 'CUSTOMER';

/**
 * ShopVerse User Account Lifecycle Status
 */
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'DELETED';

/**
 * Public User Registration Request payload matching backend UserRegistrationRequest
 */
export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export type UserRegistrationRequest = RegisterRequest;

/**
 * Customer & Admin Login Request payload matching backend LoginRequest
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * User Profile representation matching backend UserResponse
 */
export interface UserResponse {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  modifiedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Authentication Response payload matching backend AuthResponse
 *
 * CRITICAL SECURITY INVARIANT:
 * This interface strictly does NOT contain a refreshToken property.
 * The access token is returned in JSON for in-memory storage only.
 * The refresh token is exclusively managed by the browser via HttpOnly cookies.
 */
export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

/**
 * Customer Self-Service Profile Update Request payload.
 * Strictly limited to personal profile fields.
 * Ordinary customers cannot modify role or account status.
 */
export interface ProfileUpdateRequest {
  name?: string;
  phone?: string;
}

/**
 * Administrative User Management Update Request payload.
 * Segregated for admin console operations modifying roles or statuses.
 */
export interface AdminUserUpdateRequest {
  name?: string;
  phone?: string;
  role?: UserRole;
  status?: UserStatus;
}

export type UserProfileUpdateRequest = ProfileUpdateRequest;

/**
 * Authenticated User representation in frontend state
 */
export interface AuthenticatedUser extends UserResponse {
  isAdmin: boolean;
}

/**
 * Standard confirmation message returned by backend for session termination
 */
export interface MessageResponse {
  message: string;
}

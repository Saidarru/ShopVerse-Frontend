import { apiClient, setAccessToken } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AuthResponse,
  LoginRequest,
  MessageResponse,
  ProfileUpdateRequest,
  RegisterRequest,
  UserResponse,
} from '../types/authTypes';

/**
 * ShopVerse Authentication API Service
 * Centralizes all authentication, session lifecycle, and user profile operations.
 * Interacts exclusively through Spring Cloud Gateway at http://localhost:8080.
 *
 * SECURITY INVARIANTS:
 * - Refresh tokens are transmitted exclusively via backend-managed HttpOnly cookies.
 * - No refresh token is ever accepted from or provided to client application state.
 * - Access tokens are stored exclusively in memory via setAccessToken().
 */
export const authApi = {
  /**
   * Authenticate customer or administrator credentials.
   * On success, sets in-memory access token; backend sets HttpOnly refresh cookie.
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      credentials
    );
    if (response.data?.accessToken) {
      setAccessToken(response.data.accessToken);
    }
    return response.data;
  },

  /**
   * Renew session and rotate access token.
   * Transmits HttpOnly cookie automatically (withCredentials: true).
   * Request body is strictly empty.
   */
  async refresh(): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      API_ENDPOINTS.AUTH.REFRESH,
      {}
    );
    if (response.data?.accessToken) {
      setAccessToken(response.data.accessToken);
    }
    return response.data;
  },

  /**
   * Terminate current browser session.
   * Informs backend to revoke refresh token and clear HttpOnly cookie (Max-Age=0).
   * Clears local in-memory access token.
   */
  async logout(): Promise<MessageResponse> {
    try {
      const response = await apiClient.post<MessageResponse>(
        API_ENDPOINTS.AUTH.LOGOUT,
        {}
      );
      return response.data;
    } finally {
      setAccessToken(null);
    }
  },

  /**
   * Globally terminate all active sessions for the current user across all devices.
   * Requires authenticated Bearer token.
   * Clears local in-memory access token and cookie.
   */
  async logoutAll(): Promise<MessageResponse> {
    try {
      const response = await apiClient.post<MessageResponse>(
        API_ENDPOINTS.AUTH.LOGOUT_ALL,
        {}
      );
      return response.data;
    } finally {
      setAccessToken(null);
    }
  },

  /**
   * Register a new customer account.
   * Public onboarding endpoint.
   */
  async register(userData: RegisterRequest): Promise<UserResponse> {
    const response = await apiClient.post<UserResponse>(
      API_ENDPOINTS.USERS.REGISTER,
      userData
    );
    return response.data;
  },

  /**
   * Retrieve user profile by ID.
   * Requires authenticated Bearer token.
   */
  async getProfile(userId: number | string): Promise<UserResponse> {
    const response = await apiClient.get<UserResponse>(
      API_ENDPOINTS.USERS.BY_ID(userId)
    );
    return response.data;
  },

  /**
   * Update user profile fields (name, phone).
   * Requires authenticated Bearer token.
   */
  async updateProfile(
    userId: number | string,
    updateData: ProfileUpdateRequest
  ): Promise<UserResponse> {
    const response = await apiClient.put<UserResponse>(
      API_ENDPOINTS.USERS.BY_ID(userId),
      updateData
    );
    return response.data;
  },
};

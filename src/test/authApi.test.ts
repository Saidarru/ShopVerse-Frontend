import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, getAccessToken, setAccessToken } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { authApi } from '@/features/auth/api/authApi';
import type { AuthResponse, UserResponse } from '@/features/auth/types/authTypes';

describe('authApi — Authentication Service Foundation', () => {
  const mockUser: UserResponse = {
    id: 42,
    name: 'Sarah Jane Smith',
    email: 'sarah.jane@shopverse.com',
    phone: '+1-555-0142',
    role: 'USER',
    status: 'ACTIVE',
    modifiedBy: 'system',
    createdAt: '2026-11-01T10:00:00',
    updatedAt: '2026-11-01T10:00:00',
  };

  const mockAuthResponse: AuthResponse = {
    accessToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.mockTokenPayload.signature',
    tokenType: 'Bearer',
    expiresIn: 900,
    user: mockUser,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    setAccessToken(null);
    localStorage.clear();
    sessionStorage.clear();
  });

  it('configures apiClient with withCredentials: true for HttpOnly cookie exchange', () => {
    expect(apiClient.defaults.withCredentials).toBe(true);
    expect(apiClient.defaults.baseURL).toBe('http://localhost:8080');
  });

  describe('login', () => {
    it('sends POST /api/v1/auth/login with credentials and stores accessToken in memory', async () => {
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: mockAuthResponse,
      });

      const credentials = {
        email: 'sarah.jane@shopverse.com',
        password: 'Password@123',
      };

      const result = await authApi.login(credentials);

      expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.LOGIN, credentials);
      expect(result).toEqual(mockAuthResponse);
      expect(getAccessToken()).toBe(mockAuthResponse.accessToken);

      // Security Invariants: No refreshToken in AuthResponse object
      expect('refreshToken' in result).toBe(false);
      // Security Invariants: Token is in-memory only, never in browser storage
      expect(localStorage.getItem('accessToken')).toBeNull();
      expect(sessionStorage.getItem('accessToken')).toBeNull();
      expect(localStorage.getItem('refreshToken')).toBeNull();
      expect(sessionStorage.getItem('refreshToken')).toBeNull();
    });
  });

  describe('refresh', () => {
    it('sends POST /api/v1/auth/refresh with empty body and updates in-memory accessToken', async () => {
      setAccessToken('old-expired-token');

      const rotatedResponse: AuthResponse = {
        ...mockAuthResponse,
        accessToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.newRotatedToken.signature',
      };

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: rotatedResponse,
      });

      const result = await authApi.refresh();

      // Body is strictly empty; refresh token is transmitted via HttpOnly cookie
      expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.REFRESH, {});
      expect(result).toEqual(rotatedResponse);
      expect(getAccessToken()).toBe(rotatedResponse.accessToken);
      expect('refreshToken' in result).toBe(false);
    });
  });

  describe('logout', () => {
    it('sends POST /api/v1/auth/logout with empty body and clears in-memory accessToken', async () => {
      setAccessToken('active-token-to-clear');

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: { message: 'Logged out successfully' },
      });

      const result = await authApi.logout();

      expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.LOGOUT, {});
      expect(result.message).toBe('Logged out successfully');
      expect(getAccessToken()).toBeNull();
    });

    it('clears in-memory accessToken even if backend logout network call fails', async () => {
      setAccessToken('active-token-to-clear');

      vi.spyOn(apiClient, 'post').mockRejectedValueOnce(new Error('Network error'));

      await expect(authApi.logout()).rejects.toThrow('Network error');
      expect(getAccessToken()).toBeNull();
    });
  });

  describe('logoutAll', () => {
    it('sends POST /api/v1/auth/logout-all with empty body and clears in-memory accessToken', async () => {
      setAccessToken('active-token-all');

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: { message: 'Logged out from all devices successfully' },
      });

      const result = await authApi.logoutAll();

      expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.AUTH.LOGOUT_ALL, {});
      expect(result.message).toBe('Logged out from all devices successfully');
      expect(getAccessToken()).toBeNull();
    });
  });

  describe('register', () => {
    it('sends POST /api/v1/users with customer registration payload', async () => {
      const registerData = {
        name: 'Sarah Jane Smith',
        email: 'sarah.jane@shopverse.com',
        phone: '+1-555-0142',
        password: 'Password@123',
      };

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: mockUser,
      });

      const result = await authApi.register(registerData);

      expect(postSpy).toHaveBeenCalledWith(API_ENDPOINTS.USERS.REGISTER, registerData);
      expect(result).toEqual(mockUser);
    });
  });

  describe('getProfile', () => {
    it('sends GET /api/v1/users/:id and returns UserResponse', async () => {
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: mockUser,
      });

      const result = await authApi.getProfile(42);

      expect(getSpy).toHaveBeenCalledWith('/api/v1/users/42');
      expect(result).toEqual(mockUser);
    });
  });

  describe('updateProfile', () => {
    it('sends PUT /api/v1/users/:id with update payload and returns updated UserResponse', async () => {
      const updateData = {
        name: 'Sarah Jane Smith-Noble',
        phone: '+1-555-9999',
      };

      const updatedUser: UserResponse = {
        ...mockUser,
        ...updateData,
      };

      const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
        data: updatedUser,
      });

      const result = await authApi.updateProfile(42, updateData);

      expect(putSpy).toHaveBeenCalledWith('/api/v1/users/42', updateData);
      expect(result).toEqual(updatedUser);
    });
  });
});

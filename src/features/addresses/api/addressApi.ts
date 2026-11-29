import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { UserAddressRequest, UserAddressResponse } from '../types/addressTypes';

/**
 * Customer Address Book API Service (Package F7)
 * Strictly communicates via Spring Cloud Gateway (:8080) using JWT identity (/me).
 */
export const addressApi = {
  async listAddresses(): Promise<UserAddressResponse[]> {
    const response = await apiClient.get<UserAddressResponse[]>(
      API_ENDPOINTS.USERS.ADDRESSES.LIST
    );
    return response.data;
  },

  async getAddress(addressId: number): Promise<UserAddressResponse> {
    const response = await apiClient.get<UserAddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES.BY_ID(addressId)
    );
    return response.data;
  },

  async createAddress(request: UserAddressRequest): Promise<UserAddressResponse> {
    const response = await apiClient.post<UserAddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES.CREATE,
      request
    );
    return response.data;
  },

  async updateAddress(
    addressId: number,
    request: UserAddressRequest
  ): Promise<UserAddressResponse> {
    const response = await apiClient.put<UserAddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES.UPDATE(addressId),
      request
    );
    return response.data;
  },

  async setDefaultShipping(addressId: number): Promise<UserAddressResponse> {
    const response = await apiClient.patch<UserAddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES.SET_DEFAULT_SHIPPING(addressId)
    );
    return response.data;
  },

  async setDefaultBilling(addressId: number): Promise<UserAddressResponse> {
    const response = await apiClient.patch<UserAddressResponse>(
      API_ENDPOINTS.USERS.ADDRESSES.SET_DEFAULT_BILLING(addressId)
    );
    return response.data;
  },

  async deleteAddress(addressId: number): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.USERS.ADDRESSES.DELETE(addressId));
  },
};

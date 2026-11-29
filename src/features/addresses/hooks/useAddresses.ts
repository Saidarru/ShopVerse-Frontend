import { useQuery } from '@tanstack/react-query';
import { addressApi } from '../api/addressApi';
import { addressKeys } from '../api/addressKeys';
import type { UserAddressResponse } from '../types/addressTypes';

export interface UseAddressesOptions {
  enabled?: boolean;
}

/**
 * Fetches all saved shipping/billing addresses belonging to the authenticated customer.
 */
export function useAddresses(options?: UseAddressesOptions) {
  return useQuery<UserAddressResponse[], Error>({
    queryKey: addressKeys.list(),
    queryFn: () => addressApi.listAddresses(),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}

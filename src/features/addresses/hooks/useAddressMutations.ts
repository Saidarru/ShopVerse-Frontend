import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addressApi } from '../api/addressApi';
import { addressKeys } from '../api/addressKeys';
import type { UserAddressRequest, UserAddressResponse } from '../types/addressTypes';

export interface UpdateAddressVariables {
  addressId: number;
  request: UserAddressRequest;
}

/**
 * Address Book mutation hooks with authoritative cache invalidation.
 * Backend clears previous default flags atomically when defaultShipping/defaultBilling are set,
 * and does not auto-promote upon deletion — refetching ensures exact server state synchronization.
 */
export function useCreateAddress() {
  const queryClient = useQueryClient();

  return useMutation<UserAddressResponse, Error, UserAddressRequest>({
    mutationFn: (request) => addressApi.createAddress(request),
    onSuccess: (created) => {
      queryClient.setQueryData(addressKeys.detail(created.id), created);
      queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
    },
  });
}

export function useUpdateAddress() {
  const queryClient = useQueryClient();

  return useMutation<UserAddressResponse, Error, UpdateAddressVariables>({
    mutationFn: ({ addressId, request }) =>
      addressApi.updateAddress(addressId, request),
    onSuccess: (updated) => {
      queryClient.setQueryData(addressKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
    },
  });
}

export function useSetDefaultShipping() {
  const queryClient = useQueryClient();

  return useMutation<UserAddressResponse, Error, number>({
    mutationFn: (addressId) => addressApi.setDefaultShipping(addressId),
    onSuccess: (updated) => {
      queryClient.setQueryData(addressKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
    },
  });
}

export function useSetDefaultBilling() {
  const queryClient = useQueryClient();

  return useMutation<UserAddressResponse, Error, number>({
    mutationFn: (addressId) => addressApi.setDefaultBilling(addressId),
    onSuccess: (updated) => {
      queryClient.setQueryData(addressKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
    },
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: (addressId) => addressApi.deleteAddress(addressId),
    onSuccess: (_void, addressId) => {
      queryClient.removeQueries({ queryKey: addressKeys.detail(addressId) });
      queryClient.invalidateQueries({ queryKey: addressKeys.lists() });
    },
  });
}

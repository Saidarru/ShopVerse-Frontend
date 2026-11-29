/**
 * TanStack Query Key Factory for Customer Address Book (Package F7)
 */
export const addressKeys = {
  all: ['addresses'] as const,
  lists: () => [...addressKeys.all, 'list'] as const,
  list: () => [...addressKeys.lists()] as const,
  details: () => [...addressKeys.all, 'detail'] as const,
  detail: (addressId: number) => [...addressKeys.details(), addressId] as const,
};

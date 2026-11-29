/**
 * ShopVerse Customer Saved Address Book Types (Package F7)
 * Exact mirror of backend User Service DTOs: UserAddressRequest & UserAddressResponse.
 * Note: Backend schema supports line1 & line2 (no separate landmark field).
 */

export type AddressLabel = 'HOME' | 'WORK' | 'OTHER';

export interface UserAddressResponse {
  id: number;
  userId: number;
  label: AddressLabel;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  defaultShipping: boolean;
  defaultBilling: boolean;
  formattedAddress: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAddressRequest {
  label?: AddressLabel;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  defaultShipping?: boolean;
  defaultBilling?: boolean;
}

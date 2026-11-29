import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/api/client';
import {
  addressApi,
  userAddressFormSchema,
  type UserAddressResponse,
} from '@/features/addresses';
import { AddressesPage } from '@/pages/AddressesPage';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

const sampleAddresses: UserAddressResponse[] = [
  {
    id: 101,
    userId: 42,
    label: 'HOME',
    recipientName: 'Jane Doe',
    phone: '+1-555-010-2000',
    line1: '742 Evergreen Terrace',
    line2: 'Apt 4B',
    city: 'Springfield',
    state: 'OR',
    postalCode: '97477',
    countryCode: 'US',
    defaultShipping: true,
    defaultBilling: false,
    formattedAddress: 'Jane Doe, 742 Evergreen Terrace, Apt 4B, Springfield, OR 97477, US (+1-555-010-2000)',
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
  },
  {
    id: 102,
    userId: 42,
    label: 'WORK',
    recipientName: 'Jane Doe (Office)',
    phone: '+1-555-010-9999',
    line1: '100 Market Street',
    line2: null,
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94105',
    countryCode: 'US',
    defaultShipping: false,
    defaultBilling: true,
    formattedAddress: 'Jane Doe (Office), 100 Market Street, San Francisco, CA 94105, US (+1-555-010-9999)',
    createdAt: '2026-11-02T10:00:00Z',
    updatedAt: '2026-11-02T10:00:00Z',
  },
];

describe('Package F7: Customer Saved Address Book', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.restoreAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  describe('userAddressFormSchema validation', () => {
    it('enforces backend field constraints and normalizes ISO-2 country code', () => {
      const valid = userAddressFormSchema.safeParse({
        label: 'WORK',
        recipientName: 'Jane Doe',
        phone: '+1-555-010-2000',
        line1: '742 Evergreen Terrace',
        line2: '',
        city: 'Springfield',
        state: 'OR',
        postalCode: '97477',
        countryCode: 'in',
        defaultShipping: true,
        defaultBilling: false,
      });

      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.countryCode).toBe('IN');
      }

      const invalid = userAddressFormSchema.safeParse({
        label: 'HOME',
        recipientName: '',
        phone: '123',
        line1: '',
        city: '',
        state: '',
        postalCode: '',
        countryCode: 'USA',
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('addressApi gateway contract calls', () => {
    it('calls list, create, update, default-shipping, default-billing, and delete endpoints', async () => {
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: sampleAddresses });
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: sampleAddresses[0] });
      const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValue({ data: sampleAddresses[0] });
      const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: sampleAddresses[1] });
      const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue({});

      await addressApi.listAddresses();
      expect(getSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses');

      await addressApi.createAddress({
        label: 'HOME',
        recipientName: 'Jane Doe',
        phone: '+1-555-010-2000',
        line1: '742 Evergreen Terrace',
        city: 'Springfield',
        state: 'OR',
        postalCode: '97477',
        countryCode: 'US',
      });
      expect(postSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses', expect.any(Object));

      await addressApi.updateAddress(101, {
        label: 'HOME',
        recipientName: 'Jane Doe',
        phone: '+1-555-010-2000',
        line1: '742 Evergreen Terrace',
        city: 'Springfield',
        state: 'OR',
        postalCode: '97477',
        countryCode: 'US',
      });
      expect(putSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses/101', expect.any(Object));

      await addressApi.setDefaultShipping(102);
      expect(patchSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses/102/default-shipping');

      await addressApi.setDefaultBilling(101);
      expect(patchSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses/101/default-billing');

      await addressApi.deleteAddress(102);
      expect(deleteSpy).toHaveBeenCalledWith('/api/v1/users/me/addresses/102');
    });
  });

  describe('AddressesPage workflows', () => {
    const renderPage = () =>
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <AddressesPage />
          </MemoryRouter>
        </QueryClientProvider>
      );

    it('renders loading skeleton, error + retry, and empty states accurately', async () => {
      const user = userEvent.setup();
      const listSpy = vi
        .spyOn(addressApi, 'listAddresses')
        .mockRejectedValueOnce(new Error('Service temporarily unavailable'))
        .mockResolvedValueOnce([]);

      renderPage();

      await waitFor(() => {
        expect(screen.getByTestId('addresses-error-state')).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('retry-addresses-button'));

      await waitFor(() => {
        expect(screen.getByTestId('addresses-empty-state')).toBeInTheDocument();
      });
      expect(listSpy).toHaveBeenCalledTimes(2);
    });

    it('renders populated addresses with accurate single default badges and supports default switching + deletion without fabricating promotion', async () => {
      const user = userEvent.setup();
      let serverAddresses = [...sampleAddresses];

      vi.spyOn(addressApi, 'listAddresses').mockImplementation(async () => [...serverAddresses]);
      vi.spyOn(addressApi, 'setDefaultShipping').mockImplementation(async (id) => {
        serverAddresses = serverAddresses.map((a) => ({
          ...a,
          defaultShipping: a.id === id,
        }));
        return serverAddresses.find((a) => a.id === id)!;
      });
      vi.spyOn(addressApi, 'deleteAddress').mockImplementation(async (id) => {
        // Backend deletes cleanly WITHOUT silently promoting another default
        serverAddresses = serverAddresses.filter((a) => a.id !== id);
      });

      renderPage();

      await waitFor(() => {
        expect(screen.getByTestId('address-card-101')).toBeInTheDocument();
        expect(screen.getByTestId('address-card-102')).toBeInTheDocument();
      });

      // Switch default shipping to 102
      await user.click(screen.getByTestId('set-default-shipping-102'));
      await waitFor(() => {
        expect(screen.getByTestId('default-shipping-badge-102')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('default-shipping-badge-101')).not.toBeInTheDocument();

      // Delete address 102 (which holds both defaults now) -> must leave zero default badges and show notice
      await user.click(screen.getByTestId('delete-address-102'));
      expect(screen.getByTestId('delete-address-dialog')).toBeInTheDocument();
      await user.click(screen.getByTestId('confirm-delete-address'));

      await waitFor(() => {
        expect(screen.queryByTestId('address-card-102')).not.toBeInTheDocument();
      });
      expect(screen.queryByTestId('default-shipping-badge-101')).not.toBeInTheDocument();
      expect(screen.queryByTestId('default-billing-badge-101')).not.toBeInTheDocument();
      expect(screen.getByTestId('missing-default-notice')).toBeInTheDocument();
    });

    it('validates and creates a new saved address via modal dialog', async () => {
      const user = userEvent.setup();
      let serverAddresses: UserAddressResponse[] = [];
      vi.spyOn(addressApi, 'listAddresses').mockImplementation(async () => [...serverAddresses]);
      const createSpy = vi.spyOn(addressApi, 'createAddress').mockImplementation(async (req) => {
        const created: UserAddressResponse = {
          id: 201,
          userId: 42,
          label: req.label ?? 'HOME',
          recipientName: req.recipientName,
          phone: req.phone,
          line1: req.line1,
          line2: req.line2 ?? null,
          city: req.city,
          state: req.state,
          postalCode: req.postalCode,
          countryCode: req.countryCode,
          defaultShipping: Boolean(req.defaultShipping),
          defaultBilling: Boolean(req.defaultBilling),
          formattedAddress: `${req.recipientName}, ${req.line1}, ${req.city}, ${req.state} ${req.postalCode}, ${req.countryCode}`,
          createdAt: '2026-11-10T10:00:00Z',
          updatedAt: '2026-11-10T10:00:00Z',
        };
        serverAddresses = [created];
        return created;
      });

      renderPage();

      await waitFor(() => {
        expect(screen.getByTestId('addresses-empty-state')).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('empty-add-address-button'));

      const form = screen.getByTestId('saved-address-form');
      await user.click(within(form).getByTestId('address-label-WORK'));
      await user.type(within(form).getByLabelText(/recipient name/i), 'Jordan Lee');
      await user.type(within(form).getByLabelText(/phone number/i), '+1-555-222-3333');
      await user.type(within(form).getByLabelText(/address line 1/i), '500 Howard St');
      await user.type(within(form).getByLabelText(/city/i), 'San Francisco');
      await user.type(within(form).getByLabelText(/state \/ province/i), 'CA');
      await user.type(within(form).getByLabelText(/postal \/ zip code/i), '94105');

      await user.click(within(form).getByTestId('save-address-submit'));

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('address-card-201')).toBeInTheDocument();
      });
    });
  });
});

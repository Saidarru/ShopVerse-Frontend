import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '@/pages/LandingPage';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useCart } from '@/features/cart/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import type { PagedResponse, ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/catalog/hooks/useProducts');
vi.mock('@/features/cart/hooks/useAddToCart');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/hooks/useAuth');

const mockProducts: ProductResponse[] = [
  {
    id: 101,
    name: 'Studio Wireless Headphones',
    description: 'Active noise-cancelling reference headphones.',
    sku: 'AUD-101',
    price: 299.0,
    stockQuantity: 14,
    category: 'Audio',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 102,
    name: 'Pro Smartphone X',
    description: 'OLED flagship handset.',
    sku: 'PHN-102',
    price: 999.0,
    stockQuantity: 6,
    category: 'Smartphones',
    status: 'ACTIVE',
    createdAt: '2026-01-02T00:00:00Z',
    updatedAt: '2026-01-02T00:00:00Z',
  },
  {
    id: 103,
    name: 'Mechanical Keyboard 75',
    description: 'Tactile aluminum chassis keyboard.',
    sku: 'KEY-103',
    price: 179.0,
    stockQuantity: 9,
    category: 'Accessories',
    status: 'ACTIVE',
    createdAt: '2026-01-03T00:00:00Z',
    updatedAt: '2026-01-03T00:00:00Z',
  },
  {
    id: 104,
    name: 'Fitness Watch Series 3',
    description: 'AMOLED sports smartwatch.',
    sku: 'WRB-104',
    price: 249.0,
    stockQuantity: 5,
    category: 'Wearables',
    status: 'ACTIVE',
    createdAt: '2026-01-04T00:00:00Z',
    updatedAt: '2026-01-04T00:00:00Z',
  },
  {
    id: 105,
    name: '4K Creator Display',
    description: '27-inch IPS monitor.',
    sku: 'DSP-105',
    price: 549.0,
    stockQuantity: 4,
    category: 'Displays',
    status: 'ACTIVE',
    createdAt: '2026-01-05T00:00:00Z',
    updatedAt: '2026-01-05T00:00:00Z',
  },
];

const mockPageResponse: PagedResponse<ProductResponse> = {
  content: mockProducts,
  page: 0,
  size: 12,
  totalElements: mockProducts.length,
  totalPages: 1,
  first: true,
  last: true,
  empty: false,
};

describe('LandingPage Storefront (F7.1 Dynamic Backend Integration)', () => {
  const mutateAddToCart = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useProducts).mockReturnValue({
      data: mockPageResponse,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useAddToCart).mockReturnValue({
      mutate: mutateAddToCart,
      isPending: false,
    } as any);

    vi.mocked(useCart).mockReturnValue({
      totalItems: 3,
      cart: undefined,
      items: [],
      subtotal: 0,
      hasUnavailableItems: false,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      user: { id: 7, name: 'Test Shopper', email: 'shopper@shopverse.com', role: 'CUSTOMER' },
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    } as any);
  });

  const renderLandingPage = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CustomerLayout>
            <LandingPage />
          </CustomerLayout>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('renders live catalog products, extracted categories, real cart badge count, and eliminates fake widgets', () => {
    renderLandingPage();

    expect(screen.getAllByLabelText('ShopVerse Home').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Studio Wireless Headphones').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('4K Creator Display')).toBeInTheDocument();

    // Real cart badge reflects useCart().totalItems
    expect(screen.getByTestId('cart-badge-count')).toHaveTextContent('3');

    // Dynamic category links (no hardcoded counts)
    expect(screen.getByRole('link', { name: /Smartphones/i })).toHaveAttribute(
      'href',
      '/catalog?category=Smartphones'
    );

    // Unsupported/hardcoded items must be completely absent
    expect(screen.queryByRole('button', { name: /Customer Wishlist/i })).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Enter your email/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Phase F1/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/30% OFF/i)).not.toBeInTheDocument();
  });

  it('dispatches real add-to-cart mutation for authenticated shoppers', async () => {
    const user = userEvent.setup();
    renderLandingPage();

    const addButtons = screen.getAllByRole('button', { name: /Add to Cart/i });
    await user.click(addButtons[0]);

    expect(mutateAddToCart).toHaveBeenCalledTimes(1);
    expect(mutateAddToCart).toHaveBeenCalledWith(
      { productId: 101, quantity: 1 },
      expect.any(Object)
    );
  });

  it('renders error retry state without falling back to fake mock products when catalog fetch fails', () => {
    const refetch = vi.fn();
    vi.mocked(useProducts).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('Gateway unavailable'),
      refetch,
    } as any);

    renderLandingPage();

    expect(screen.getByText(/Unable to load live catalog products/i)).toBeInTheDocument();
    expect(screen.queryByText(/Studio Wireless Headphones/i)).not.toBeInTheDocument();
  });
});

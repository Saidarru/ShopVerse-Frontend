import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CatalogPage } from '@/pages/CatalogPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { SearchModal } from '@/components/common/SearchModal';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import type { PagedResponse, ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/catalog/hooks/useProducts');
vi.mock('@/features/catalog/hooks/useProduct');
vi.mock('@/features/cart/hooks/useAddToCart');

const mockProductsList: ProductResponse[] = [
  {
    id: 1,
    name: 'Flagship Smartphone Pro',
    description: 'Titanium chassis with ultra high resolution OLED screen',
    sku: 'PHONE-PRO-01',
    price: 999.99,
    stockQuantity: 10,
    category: 'Smartphones',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
  {
    id: 2,
    name: 'Studio Wireless Headphones',
    description: 'Spatial audio with crystal clarity and deep bass',
    sku: 'AUDIO-STUDIO-02',
    price: 249.00,
    stockQuantity: 3,
    category: 'Audio',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
  {
    id: 3,
    name: 'Discontinued Vintage Camera',
    description: 'Analog film camera, collector edition',
    sku: 'CAM-VINT-03',
    price: 499.00,
    stockQuantity: 0,
    category: 'Photography',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
];

const mockPagedResponse: PagedResponse<ProductResponse> = {
  content: mockProductsList,
  page: 0,
  size: 20,
  totalElements: 3,
  totalPages: 1,
  first: true,
  last: true,
  empty: false,
};

// Location tracker helper to assert on current URL
function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location-display">{location.pathname}{location.search}</div>;
}

function renderCatalogApp(initialEntries = ['/catalog']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <LocationDisplay />
      <Routes>
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/category/:slug" element={<CatalogPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/products/sku/:sku" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Package F3.4: Catalog End-to-End Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAddToCart).mockReturnValue({
      mutate: vi.fn((_vars, options) => {
        options?.onSuccess?.();
      }),
      isPending: false,
    } as any);

    // Default mock implementation
    vi.mocked(useProducts).mockReturnValue({
      data: mockPagedResponse,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useProduct).mockImplementation(((id: any) => {
      const numericId = Number(id);
      const found = mockProductsList.find((p) => p.id === numericId);
      return {
        data: found,
        isLoading: false,
        isError: !found,
        error: found ? null : { message: 'Not found' },
        refetch: vi.fn(),
      } as any;
    }) as any);

    vi.mocked(useProductBySku).mockImplementation(((sku: string) => {
      const found = mockProductsList.find((p) => p.sku === sku);
      return {
        data: found,
        isLoading: false,
        isError: !found,
        error: found ? null : { message: 'Not found' },
        refetch: vi.fn(),
      } as any;
    }) as any);
  });

  it('Journey 1: Public browsing, category pill selection, sorting, client search notice, and PDP drill-down', async () => {
    const user = userEvent.setup();
    renderCatalogApp(['/catalog']);

    // 1. Initial catalog view
    expect(screen.getByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();
    expect(screen.getByText('Flagship Smartphone Pro')).toBeInTheDocument();
    expect(screen.getByText('Studio Wireless Headphones')).toBeInTheDocument();

    // 2. Select category pill ('Smartphones')
    const smartphoneBtn = screen.getByRole('button', { name: 'Smartphones' });
    await user.click(smartphoneBtn);

    // Verify URL updated with category query param
    expect(screen.getByTestId('location-display')).toHaveTextContent('/catalog?category=Smartphones&page=0');

    // 3. Change sort order to 'price,asc'
    const sortSelect = screen.getByLabelText(/sort products/i);
    await user.selectOptions(sortSelect, 'price,asc');

    // Verify URL contains sort query param
    expect(screen.getByTestId('location-display')).toHaveTextContent('sort=price%2Casc');

    // 4. Test client-side search scope banner and filtering
    const searchInput = screen.getByPlaceholderText(/search loaded results/i);
    await user.type(searchInput, 'Titanium{Enter}');

    // Scope advisory banner must be visible
    const scopeNotice = screen.getByTestId('search-scope-notice');
    expect(scopeNotice).toBeInTheDocument();
    expect(scopeNotice).toHaveTextContent(/filtering loaded results on this page/i);

    // Filtered item is shown, others are hidden from the current view
    expect(screen.getByText('Flagship Smartphone Pro')).toBeInTheDocument();
    expect(screen.queryByText('Studio Wireless Headphones')).not.toBeInTheDocument();

    // 5. Click on the product link to navigate to PDP
    const productLink = screen.getByRole('link', { name: 'Flagship Smartphone Pro' });
    await user.click(productLink);

    // Verify URL transitioned to /products/1
    expect(screen.getByTestId('location-display')).toHaveTextContent('/products/1');

    // Verify PDP contents
    expect(screen.getByRole('heading', { name: 'Flagship Smartphone Pro' })).toBeInTheDocument();
    expect(screen.getByText('$999.99')).toBeInTheDocument();
    expect(screen.getAllByText(/PHONE-PRO-01/).length).toBeGreaterThanOrEqual(1);

    // Click Add to Cart to reveal informational F4 cart notice
    const addToCartBtn = screen.getByRole('button', { name: /add flagship smartphone pro to cart/i });
    await user.click(addToCartBtn);
    expect(screen.getByTestId('f4-cart-notice')).toBeInTheDocument();
    expect(screen.getByText(/added to your active shopping cart/i)).toBeInTheDocument();

    // 6. Navigate back via breadcrumb
    const catalogBreadcrumb = screen.getByRole('link', { name: 'Catalog' });
    await user.click(catalogBreadcrumb);

    expect(screen.getByTestId('location-display')).toHaveTextContent('/catalog');
  });

  it('Journey 2: Deep linking by SKU (/products/sku/:sku)', async () => {
    renderCatalogApp(['/products/sku/AUDIO-STUDIO-02']);

    expect(useProductBySku).toHaveBeenCalledWith('AUDIO-STUDIO-02', expect.any(Object));
    expect(await screen.findByRole('heading', { name: 'Studio Wireless Headphones' })).toBeInTheDocument();
    expect(screen.getByText('$249.00')).toBeInTheDocument();
    expect(screen.getAllByText(/AUDIO-STUDIO-02/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });

  it('Journey 3: Quantity limits and out-of-stock boundary behavior', async () => {
    const user = userEvent.setup();

    // Test out-of-stock product
    const { unmount } = renderCatalogApp(['/products/3']);

    expect(await screen.findByRole('heading', { name: 'Discontinued Vintage Camera' })).toBeInTheDocument();
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();

    // Add to Cart button must be disabled and indicate Sold Out
    const addToCartBtn = screen.getByRole('button', { name: /add.*to cart/i });
    expect(addToCartBtn).toBeDisabled();
    expect(addToCartBtn).toHaveTextContent('Sold Out');

    // Quantity selector buttons must be disabled
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();

    unmount();

    // Test in-stock product with stockQuantity: 3
    renderCatalogApp(['/products/2']);

    expect(await screen.findByRole('heading', { name: 'Studio Wireless Headphones' })).toBeInTheDocument();

    const decBtn = screen.getByRole('button', { name: 'Decrease quantity' });
    const incBtn = screen.getByRole('button', { name: 'Increase quantity' });
    const qtyDisplay = screen.getByLabelText(/current quantity/i);

    expect(qtyDisplay).toHaveTextContent('1');
    expect(decBtn).toBeDisabled(); // at min bound 1

    // Increment to 2
    await user.click(incBtn);
    expect(screen.getByLabelText(/current quantity/i)).toHaveTextContent('2');
    expect(decBtn).not.toBeDisabled();
    expect(incBtn).not.toBeDisabled();

    // Increment to 3 (max stockQuantity)
    await user.click(incBtn);
    expect(screen.getByLabelText(/current quantity/i)).toHaveTextContent('3');
    expect(incBtn).toBeDisabled(); // at max bound 3
  });

  it('Journey 4: Global SearchModal navigates with query to /catalog?q=...', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/']}>
        <LocationDisplay />
        <SearchModal isOpen={true} onClose={handleClose} />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search products by title/i);
    await user.type(searchInput, 'Headphones{Enter}');

    expect(screen.getByTestId('location-display')).toHaveTextContent('/catalog?q=Headphones');
    expect(handleClose).toHaveBeenCalled();
  });

  it('Journey 5: Error handling and resilient retry trigger in catalog and PDP', async () => {
    const user = userEvent.setup();
    const mockRefetch = vi.fn();

    vi.mocked(useProducts).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { message: 'Gateway timeout' },
      refetch: mockRefetch,
    } as any);

    renderCatalogApp(['/catalog']);

    // Check error banner in Catalog
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Gateway timeout')).toBeInTheDocument();

    // Click retry
    const retryBtn = screen.getByRole('button', { name: /try again/i });
    await user.click(retryBtn);
    expect(mockRefetch).toHaveBeenCalled();
  });
});

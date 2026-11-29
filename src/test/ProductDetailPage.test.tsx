import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/catalog/hooks/useProduct');
vi.mock('@/features/cart/hooks/useAddToCart');

const sampleProduct: ProductResponse = {
  id: 101,
  name: 'Ultra Precision Mechanical Keyboard',
  description: 'Custom tactile switches with sound dampening foam and RGB backlighting.',
  sku: 'KEY-ULTRA-101',
  price: 179.99,
  stockQuantity: 15,
  category: 'Accessories',
  status: 'ACTIVE',
  createdAt: '2026-10-20T10:00:00',
  updatedAt: '2026-10-22T14:30:00',
};

function renderPDP(route = '/products/101') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/products/sku/:sku" element={<ProductDetailPage />} />
        <Route path="/catalog" element={<div>Catalog Page Mock</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Package F3.3: ProductDetailPage & Product Details Experience', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAddToCart).mockReturnValue({
      mutate: vi.fn((_vars, options) => {
        options?.onSuccess?.();
      }),
      isPending: false,
    } as any);
  });

  it('renders loading skeleton while query is in-flight', () => {
    vi.mocked(useProduct).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useProductBySku).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/101');

    expect(screen.getByTestId('product-detail-skeleton')).toBeInTheDocument();
  });

  it('renders authoritative product details by ID: name, category, SKU, USD price, stock count, and description', () => {
    vi.mocked(useProduct).mockReturnValue({
      data: sampleProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useProductBySku).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/101');

    // 1. Identity & Classification
    expect(screen.getByRole('heading', { name: 'Ultra Precision Mechanical Keyboard' })).toBeInTheDocument();
    expect(screen.getByText('SKU: KEY-ULTRA-101')).toBeInTheDocument();
    expect(screen.getAllByText('Accessories').length).toBeGreaterThanOrEqual(1);

    // 2. Authoritative Price & In-Stock Badge
    expect(screen.getByText('$179.99')).toBeInTheDocument();
    expect(screen.getByText('In Stock (15 available)')).toBeInTheDocument();

    // 3. Description
    expect(screen.getByText(/Custom tactile switches with sound dampening foam/i)).toBeInTheDocument();

    // 4. Invariant: useProduct called with ID
    expect(useProduct).toHaveBeenCalledWith('101', { enabled: true });
  });

  it('renders product details looked up by SKU via /products/sku/:sku', () => {
    vi.mocked(useProduct).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useProductBySku).mockReturnValue({
      data: sampleProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/sku/KEY-ULTRA-101');

    expect(useProductBySku).toHaveBeenCalledWith('KEY-ULTRA-101', { enabled: true });
    expect(screen.getByRole('heading', { name: 'Ultra Precision Mechanical Keyboard' })).toBeInTheDocument();
  });

  it('displays amber "Only X left" badge when inventory is low (1 to 5 units)', () => {
    const lowStockProduct: ProductResponse = {
      ...sampleProduct,
      stockQuantity: 3,
    };

    vi.mocked(useProduct).mockReturnValue({
      data: lowStockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/101');

    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.queryByText(/In Stock \(15 available\)/i)).not.toBeInTheDocument();
  });

  it('displays red "Out of Stock" badge and disables quantity and purchase buttons when inventory is 0', () => {
    const outOfStockProduct: ProductResponse = {
      ...sampleProduct,
      stockQuantity: 0,
    };

    vi.mocked(useProduct).mockReturnValue({
      data: outOfStockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/101');

    expect(screen.getByText('Out of Stock')).toBeInTheDocument();

    const addToCartBtn = screen.getByRole('button', { name: /add ultra precision mechanical keyboard to cart/i });
    expect(addToCartBtn).toBeDisabled();
    expect(addToCartBtn).toHaveTextContent('Sold Out');

    const incrementBtn = screen.getByRole('button', { name: /increase quantity/i });
    expect(incrementBtn).toBeDisabled();
  });

  it('displays archived / inactive badge when product status is INACTIVE and disables action button', () => {
    const inactiveProduct: ProductResponse = {
      ...sampleProduct,
      status: 'INACTIVE',
    };

    vi.mocked(useProduct).mockReturnValue({
      data: inactiveProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    renderPDP('/products/101');

    expect(screen.getByText('Archived / Inactive')).toBeInTheDocument();
    const addToCartBtn = screen.getByRole('button', { name: /add ultra precision mechanical keyboard to cart/i });
    expect(addToCartBtn).toBeDisabled();
  });

  it('respects quantity selector boundaries and prevents exceeding available stock', async () => {
    const limitedStockProduct: ProductResponse = {
      ...sampleProduct,
      stockQuantity: 2,
    };

    vi.mocked(useProduct).mockReturnValue({
      data: limitedStockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    const user = userEvent.setup();
    renderPDP('/products/101');

    const decrementBtn = screen.getByRole('button', { name: /decrease quantity/i });
    const incrementBtn = screen.getByRole('button', { name: /increase quantity/i });

    // Initial quantity is 1; decrement should be disabled
    expect(decrementBtn).toBeDisabled();
    expect(screen.getByText('1')).toBeInTheDocument();

    // Increment to 2 (max stock)
    await user.click(incrementBtn);
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(incrementBtn).toBeDisabled(); // Reached stock limit of 2!
  });

  it('displays active shopping cart notice when Add to Cart mutation succeeds', async () => {
    vi.mocked(useProduct).mockReturnValue({
      data: sampleProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    const user = userEvent.setup();
    renderPDP('/products/101');

    const addToCartBtn = screen.getByRole('button', { name: /add ultra precision mechanical keyboard to cart/i });
    await user.click(addToCartBtn);

    // Verify informational banner
    const notice = screen.getByTestId('f4-cart-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveTextContent(/Item Selected \(1 unit\)/i);
    expect(notice).toHaveTextContent(/Added to your active shopping cart/i);
  });

  it('renders genuine 404 Not Found state with Back to Catalog button when product ID does not exist', async () => {
    vi.mocked(useProduct).mockReturnValue({
      data: null,
      isLoading: false,
      isError: true,
      error: { message: 'Product with ID 999 not found', response: { status: 404 } } as any,
      refetch: vi.fn(),
    } as any);

    const user = userEvent.setup();
    renderPDP('/products/999');

    expect(screen.getByRole('heading', { name: 'Product Not Found' })).toBeInTheDocument();
    expect(screen.getByText(/We couldn't find a product matching ID "999"/i)).toBeInTheDocument();

    const backBtn = screen.getByRole('button', { name: /back to catalog/i });
    await user.click(backBtn);

    expect(screen.getByText('Catalog Page Mock')).toBeInTheDocument();
  });
});

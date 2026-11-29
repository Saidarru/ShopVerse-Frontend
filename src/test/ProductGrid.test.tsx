import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductGrid } from '@/features/catalog/components/ProductGrid';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

const mockProducts: ProductResponse[] = [
  {
    id: 1,
    name: 'Pro Wireless Headphones',
    description: 'Active noise cancelling studio sound',
    sku: 'AUDIO-PRO-01',
    price: 199.99,
    stockQuantity: 12, // In Stock
    category: 'Audio',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
  {
    id: 2,
    name: 'Smart Fitness Band',
    description: 'Heart rate and sleep tracking',
    sku: 'BAND-FIT-02',
    price: 49.50,
    stockQuantity: 3, // Only 3 left
    category: 'Wearables',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
  {
    id: 3,
    name: 'Vintage Camera Lens',
    description: '50mm prime f/1.8 lens',
    sku: 'LENS-50-03',
    price: '299.00',
    stockQuantity: 0, // Out of Stock
    category: 'Electronics',
    status: 'ACTIVE',
    createdAt: '2026-10-20T10:00:00',
    updatedAt: '2026-10-20T10:00:00',
  },
];

describe('Package F3.2: ProductGrid & CatalogProductCard Components', () => {
  it('renders loading skeletons when isLoading is true', () => {
    render(
      <MemoryRouter>
        <ProductGrid isLoading skeletonCount={4} />
      </MemoryRouter>
    );

    const skeletons = screen.getAllByTestId('product-card-skeleton');
    expect(skeletons).toHaveLength(4);
  });

  it('renders error state with retry action when isError is true', async () => {
    const handleRetry = vi.fn();
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProductGrid
          isError
          errorMessage="Database connection timeout"
          onRetry={handleRetry}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Unable to Load Products')).toBeInTheDocument();
    expect(screen.getByText('Database connection timeout')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /try again/i });
    await user.click(retryBtn);

    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when products array is empty and triggers reset callback', async () => {
    const handleReset = vi.fn();
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProductGrid products={[]} onResetFilters={handleReset} />
      </MemoryRouter>
    );

    expect(screen.getByText('No Products Found')).toBeInTheDocument();
    const resetBtn = screen.getByRole('button', { name: /reset filters/i });
    await user.click(resetBtn);

    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  it('renders product cards with authoritative prices, SKU, and correct stock status badges', () => {
    render(
      <MemoryRouter>
        <ProductGrid products={mockProducts} />
      </MemoryRouter>
    );

    // 1. Titles and SKUs
    expect(screen.getByText('Pro Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('AUDIO-PRO-01')).toBeInTheDocument();
    expect(screen.getByText('Smart Fitness Band')).toBeInTheDocument();
    expect(screen.getByText('Vintage Camera Lens')).toBeInTheDocument();

    // 2. Authoritative USD Formatted Prices
    expect(screen.getByText('$199.99')).toBeInTheDocument();
    expect(screen.getByText('$49.50')).toBeInTheDocument();
    expect(screen.getByText('$299.00')).toBeInTheDocument();

    // 3. Stock Badges
    expect(screen.getByText('In Stock')).toBeInTheDocument();
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.getByText('Out of Stock')).toBeInTheDocument();

    // 4. View Details links
    const viewButtons = screen.getAllByRole('button', { name: /view details for/i });
    expect(viewButtons).toHaveLength(3);
  });
});

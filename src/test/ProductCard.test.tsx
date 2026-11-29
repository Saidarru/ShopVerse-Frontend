import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '@/features/landing/components/ProductCard';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

const mockProduct: ProductResponse = {
  id: 1,
  name: 'Titanium Smartphone 16',
  description: 'A19 flagship handset',
  sku: 'TITAN-16',
  price: 1199.0,
  stockQuantity: 12,
  category: 'Smartphones',
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ProductCard Component (Dynamic ProductResponse)', () => {
  it('renders product metadata, SVG placeholder image, and live stock indicator', () => {
    render(
      <MemoryRouter>
        <ProductCard
          product={mockProduct}
          onQuickView={vi.fn()}
          onAddToCart={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Titanium Smartphone 16')).toBeInTheDocument();
    expect(screen.getByText('Smartphones')).toBeInTheDocument();
    expect(screen.getByText('SKU: TITAN-16')).toBeInTheDocument();
    expect(screen.getByText('$1,199.00')).toBeInTheDocument();
    expect(screen.getByText('12 in stock')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'Titanium Smartphone 16' });
    expect(img).toHaveAttribute('src', expect.stringContaining('data:image/svg+xml'));

    // Zero wishlist heart button or fake star ratings
    expect(screen.queryByRole('button', { name: /wishlist/i })).not.toBeInTheDocument();
  });

  it('triggers onQuickView and onAddToCart callbacks cleanly', async () => {
    const user = userEvent.setup();
    const handleQuickView = vi.fn();
    const handleAddToCart = vi.fn();

    render(
      <MemoryRouter>
        <ProductCard
          product={mockProduct}
          onQuickView={handleQuickView}
          onAddToCart={handleAddToCart}
        />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Quick view Titanium Smartphone 16/i }));
    expect(handleQuickView).toHaveBeenCalledWith(mockProduct);

    await user.click(screen.getByRole('button', { name: /Add to Cart/i }));
    expect(handleAddToCart).toHaveBeenCalledWith(mockProduct);
  });

  it('disables Add to Cart and renders Out of Stock when stockQuantity is 0', () => {
    const outOfStockProduct: ProductResponse = { ...mockProduct, stockQuantity: 0 };

    render(
      <MemoryRouter>
        <ProductCard
          product={outOfStockProduct}
          onQuickView={vi.fn()}
          onAddToCart={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Out of Stock')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add to Cart/i })).toBeDisabled();
  });
});

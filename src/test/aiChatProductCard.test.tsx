import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AIChatProductCard } from '@/features/ai-chat/components/AIChatProductCard';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import type { ProductCardData } from '@/features/ai-chat/types/chatTypes';

vi.mock('@/features/cart/hooks/useAddToCart');

const mockInStockProduct: ProductCardData = {
  id: 101,
  sku: 'TECH-101',
  name: 'Mechanical Gaming Keyboard',
  description: 'RGB mechanical keyboard with tactile blue switches',
  price: 89.99,
  currency: 'USD',
  category: 'Accessories',
  stockQuantity: 12,
  inStock: true,
  imageUrl: 'https://images.unsplash.com/photo-keyboard',
  canAddToCart: true,
};

const mockOutOfStockProduct: ProductCardData = {
  id: 102,
  sku: 'TECH-102',
  name: 'UltraWide Curved Monitor',
  description: '34-inch 144Hz curved display',
  price: 499.00,
  currency: 'USD',
  category: 'Monitors',
  stockQuantity: 0,
  inStock: false,
  imageUrl: null,
  canAddToCart: false,
};

describe('Package F+G: AIChatProductCard Component Tests', () => {
  const mockMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAddToCart).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);
  });

  it('renders in-stock product with title, category, price, and stock info', () => {
    render(
      <MemoryRouter>
        <AIChatProductCard product={mockInStockProduct} />
      </MemoryRouter>
    );

    expect(screen.getByText('Mechanical Gaming Keyboard')).toBeInTheDocument();
    expect(screen.getByText('Accessories')).toBeInTheDocument();
    expect(screen.getByText('$89.99')).toBeInTheDocument();
    expect(screen.getByText('12 in stock')).toBeInTheDocument();
    expect(screen.getByText('SKU: TECH-101')).toBeInTheDocument();

    const addBtn = screen.getByTestId('ai-add-to-cart-101');
    expect(addBtn).toBeEnabled();
    expect(addBtn).toHaveTextContent('Add to Cart');
  });

  it('triggers addToCart mutation when clicking Add to Cart button', () => {
    render(
      <MemoryRouter>
        <AIChatProductCard product={mockInStockProduct} />
      </MemoryRouter>
    );

    const addBtn = screen.getByTestId('ai-add-to-cart-101');
    fireEvent.click(addBtn);

    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate).toHaveBeenCalledWith({ productId: 101, quantity: 1 });
  });

  it('renders out-of-stock product with disabled button and Out of Stock badge', () => {
    render(
      <MemoryRouter>
        <AIChatProductCard product={mockOutOfStockProduct} />
      </MemoryRouter>
    );

    expect(screen.getByText('UltraWide Curved Monitor')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();

    const addBtn = screen.getByTestId('ai-add-to-cart-102');
    expect(addBtn).toBeDisabled();

    fireEvent.click(addBtn);
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('displays loading state when addition is pending', () => {
    vi.mocked(useAddToCart).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as any);

    render(
      <MemoryRouter>
        <AIChatProductCard product={mockInStockProduct} />
      </MemoryRouter>
    );

    const addBtn = screen.getByTestId('ai-add-to-cart-101');
    expect(addBtn).toBeDisabled();
    expect(screen.getByText('Adding...')).toBeInTheDocument();
  });

  it('falls back to category placeholder when image fails to load', () => {
    render(
      <MemoryRouter>
        <AIChatProductCard product={mockInStockProduct} />
      </MemoryRouter>
    );

    const img = screen.getByAltText('Mechanical Gaming Keyboard') as HTMLImageElement;
    expect(img.src).toBe('https://images.unsplash.com/photo-keyboard');

    fireEvent.error(img);
    expect(img.src).toContain('data:image/svg+xml');
  });
});

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CatalogPage } from '@/pages/CatalogPage';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import type { PagedResponse, ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/catalog/hooks/useProducts');

const mockPagedData: PagedResponse<ProductResponse> = {
  content: [
    {
      id: 1,
      name: 'Flagship Smartphone Pro',
      description: 'Titanium chassis with ultra high resolution OLED screen',
      sku: 'PHONE-PRO-01',
      price: 999.99,
      stockQuantity: 20,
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
      stockQuantity: 8,
      category: 'Audio',
      status: 'ACTIVE',
      createdAt: '2026-10-20T10:00:00',
      updatedAt: '2026-10-20T10:00:00',
    },
    {
      id: 3,
      name: 'Rugged GPS Smartwatch',
      description: 'Multi-day battery for mountain climbing and running',
      sku: 'WATCH-RUGGED-03',
      price: 399.50,
      stockQuantity: 2,
      category: 'Wearables',
      status: 'ACTIVE',
      createdAt: '2026-10-20T10:00:00',
      updatedAt: '2026-10-20T10:00:00',
    },
  ],
  page: 0,
  size: 20,
  totalElements: 3,
  totalPages: 1,
  first: true,
  last: true,
  empty: false,
};

function renderCatalog(initialEntries = ['/catalog']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/category/:slug" element={<CatalogPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Package F3.2: CatalogPage Discovery Experience & URL Synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useProducts).mockReturnValue({
      data: mockPagedData,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);
  });

  it('renders public catalog header, dynamic category pills, sort select, and product list without authentication', () => {
    renderCatalog();

    // 1. Heading
    expect(screen.getByRole('heading', { name: 'Product Catalog' })).toBeInTheDocument();

    // 2. Category Pills
    expect(screen.getByRole('button', { name: 'All Products' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Smartphones' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Audio' })).toHaveAttribute('aria-pressed', 'false');

    // 3. Products Rendered
    expect(screen.getByText('Flagship Smartphone Pro')).toBeInTheDocument();
    expect(screen.getByText('Studio Wireless Headphones')).toBeInTheDocument();
    expect(screen.getByText('Rugged GPS Smartwatch')).toBeInTheDocument();

    // 4. Authoritative Prices
    expect(screen.getByText('$999.99')).toBeInTheDocument();
    expect(screen.getByText('$249.00')).toBeInTheDocument();
    expect(screen.getByText('$399.50')).toBeInTheDocument();
  });

  it('filters loaded page results by keyword search and displays transparent scope advisory notice', async () => {
    const user = userEvent.setup();
    renderCatalog();

    const searchInput = screen.getByPlaceholderText('Search loaded results...');
    await user.type(searchInput, 'Headphones');

    const searchSubmit = screen.getByRole('button', { name: 'Search' });
    await user.click(searchSubmit);

    // 1. Transparent Scope Notice Rendered
    const notice = screen.getByTestId('search-scope-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveTextContent(/Filtering loaded results on this page for "Headphones"/i);
    expect(notice).toHaveTextContent(/Full-catalog server-side search is planned as a future backend enhancement/i);

    // 2. Filtered products list
    expect(screen.getByText('Studio Wireless Headphones')).toBeInTheDocument();
    expect(screen.queryByText('Flagship Smartphone Pro')).not.toBeInTheDocument();
    expect(screen.queryByText('Rugged GPS Smartwatch')).not.toBeInTheDocument();

    // 3. Clear filter restores full page results
    const clearBtn = screen.getByRole('button', { name: 'Clear Filter' });
    await user.click(clearBtn);

    expect(screen.queryByTestId('search-scope-notice')).not.toBeInTheDocument();
    expect(screen.getByText('Flagship Smartphone Pro')).toBeInTheDocument();
  });

  it('supports initial category from route param /category/:slug', () => {
    renderCatalog(['/category/smartphones']);

    expect(screen.getByRole('heading', { name: 'Smartphones Catalog' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Smartphones' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All Products' })).toHaveAttribute('aria-pressed', 'false');

    expect(useProducts).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'smartphones' })
    );
  });

  it('changes category filter on pill click and resets page to 0', async () => {
    const user = userEvent.setup();
    renderCatalog();

    const audioPill = screen.getByRole('button', { name: 'Audio' });
    await user.click(audioPill);

    expect(useProducts).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'Audio', page: 0 })
    );
  });

  it('changes sorting option using whitelisted properties and triggers query with new sort', async () => {
    const user = userEvent.setup();
    renderCatalog();

    const sortSelect = screen.getByLabelText(/Sort Products/i);
    await user.selectOptions(sortSelect, 'price,asc');

    expect(useProducts).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'price,asc', page: 0 })
    );
  });

  it('renders empty state when loaded search matches zero items and provides reset filters action', async () => {
    const user = userEvent.setup();
    renderCatalog();

    const searchInput = screen.getByPlaceholderText('Search loaded results...');
    await user.type(searchInput, 'NonExistentItem12345');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByTestId('catalog-empty-state')).toBeInTheDocument();
    expect(screen.getByText('No Products Found')).toBeInTheDocument();

    const resetBtn = screen.getByRole('button', { name: /reset filters/i });
    await user.click(resetBtn);

    expect(screen.getByText('Flagship Smartphone Pro')).toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminProductNewPage } from '@/pages/admin/AdminProductNewPage';
import { AdminProductDetailPage } from '@/pages/admin/AdminProductDetailPage';
import { adminProductsApi } from '@/features/admin/api/adminProductsApi';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/admin/api/adminProductsApi', () => ({
  adminProductsApi: {
    getProducts: vi.fn(),
    getProductById: vi.fn(),
    getMetrics: vi.fn(),
    getCategories: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    updateProductStatus: vi.fn(),
    adjustStock: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

const sampleProduct: ProductResponse = {
  id: 12,
  name: 'Studio Wireless Headphones',
  description: 'Reference ANC headphones',
  sku: 'AUDIO-ANC-12',
  price: 299.99,
  stockQuantity: 4,
  category: 'Audio',
  status: 'ACTIVE',
  modifiedBy: 'admin@shopverse.com',
  createdAt: '2026-07-01T10:00:00Z',
  updatedAt: '2026-07-05T12:00:00Z',
};

function createTestClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function makeAxiosError(status: number, detail: string): AxiosError {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: detail,
    toJSON: () => ({}),
    config: {} as any,
    response: {
      status,
      statusText: 'Error',
      headers: {},
      config: {} as any,
      data: { status, detail },
    },
  } as AxiosError;
}

describe('Package F8.4 — Admin Product & Inventory Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(adminProductsApi.getMetrics).mockResolvedValue({
      totalProducts: 18,
      activeProducts: 15,
      inactiveProducts: 3,
      outOfStockProducts: 2,
      lowStockProducts: 4,
      lowStockThreshold: 10,
      totalUnitsInStock: 240,
      distinctCategories: 2,
      activeReservedUnits: 6,
    });

    vi.mocked(adminProductsApi.getCategories).mockResolvedValue([
      { category: 'Audio', totalCount: 10, activeCount: 9, outOfStockCount: 1 },
      { category: 'Wearables', totalCount: 8, activeCount: 6, outOfStockCount: 1 },
    ]);

    vi.mocked(adminProductsApi.getProducts).mockResolvedValue({
      content: [sampleProduct],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminProductsApi.getAuditLogs).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
      empty: true,
    });
  });

  it('renders live category summaries and applies category, status, and stockState filters', async () => {
    const user = userEvent.setup();

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/products']}>
          <Routes>
            <Route path="/admin/products" element={<AdminProductsPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Studio Wireless Headphones')).toBeInTheDocument();
    });

    expect(screen.getByText('Low Stock (4)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Wearables · 8/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Wearables · 8/i }));
    await user.selectOptions(screen.getByLabelText('Inventory Level'), 'LOW_STOCK');
    await user.selectOptions(screen.getByLabelText('Lifecycle Status'), 'ACTIVE');

    await waitFor(() => {
      expect(adminProductsApi.getProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category: 'Wearables',
          stockState: 'LOW_STOCK',
          status: 'ACTIVE',
        })
      );
    });
  });

  it('validates new product creation and handles duplicate SKU 409 error', async () => {
    const user = userEvent.setup();
    vi.mocked(adminProductsApi.createProduct).mockRejectedValueOnce(
      makeAxiosError(409, "Product SKU 'AUDIO-ANC-12' already exists")
    );
    vi.mocked(adminProductsApi.createProduct).mockResolvedValueOnce({
      ...sampleProduct,
      id: 77,
      sku: 'AUDIO-ANC-77',
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/products/new']}>
          <Routes>
            <Route path="/admin/products/new" element={<AdminProductNewPage />} />
            <Route path="/admin/products/:id" element={<div>Product Detail 77</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Audio' })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/product name/i), 'Studio Buds');
    await user.type(screen.getByLabelText(/^sku/i), 'AUDIO-ANC-12');
    await user.click(screen.getByRole('button', { name: 'Audio' }));
    const priceInput = screen.getByLabelText(/unit price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '149.99');
    const stockInput = screen.getByLabelText(/initial stock/i);
    await user.clear(stockInput);
    await user.type(stockInput, '20');

    await user.click(screen.getByRole('button', { name: /create product/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        "Product SKU 'AUDIO-ANC-12' already exists"
      );
    });

    const skuInput = screen.getByLabelText(/^sku/i);
    await user.clear(skuInput);
    await user.type(skuInput, 'AUDIO-ANC-77');
    await user.click(screen.getByRole('button', { name: /create product/i }));

    await waitFor(() => {
      expect(screen.getByText('Product Detail 77')).toBeInTheDocument();
    });
  });

  it('edits catalog details preserving inventory via stockQuantity=null and runs atomic stock adjustments', async () => {
    const user = userEvent.setup();
    vi.mocked(adminProductsApi.getProductById).mockResolvedValue(sampleProduct);
    vi.mocked(adminProductsApi.updateProduct).mockResolvedValue({
      ...sampleProduct,
      price: 279.99,
    });
    vi.mocked(adminProductsApi.adjustStock).mockResolvedValue({
      ...sampleProduct,
      stockQuantity: 14,
    });
    vi.mocked(adminProductsApi.updateProductStatus).mockResolvedValue({
      ...sampleProduct,
      status: 'INACTIVE',
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/products/12']}>
          <Routes>
            <Route path="/admin/products/:id" element={<AdminProductDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Studio Wireless Headphones' })).toBeInTheDocument();
    });

    // SKU is immutable and no Delete button exists
    expect(screen.getByLabelText(/sku \(immutable\)/i)).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: /^delete$/i })).not.toBeInTheDocument();

    // Update price without touching stockQuantity
    const priceField = screen.getByLabelText(/unit price/i);
    await user.clear(priceField);
    await user.type(priceField, '279.99');
    await user.click(screen.getByRole('button', { name: /save catalog changes/i }));

    await waitFor(() => {
      expect(adminProductsApi.updateProduct).toHaveBeenCalledWith(
        '12',
        expect.objectContaining({
          name: 'Studio Wireless Headphones',
          price: 279.99,
          category: 'Audio',
          stockQuantity: null,
        })
      );
    });

    // Open atomic stock dialog & verify negative projection guard
    await user.click(screen.getByRole('button', { name: /adjust stock/i }));
    const stockDialog = await screen.findByRole('dialog');
    await user.click(within(stockDialog).getByRole('button', { name: '-5' }));
    expect(within(stockDialog).getByRole('button', { name: /apply stock delta/i })).toBeDisabled();

    // Valid restock +10
    await user.click(within(stockDialog).getByRole('button', { name: '+10' }));
    await user.type(within(stockDialog).getByLabelText(/audit reason/i), 'Inbound shipment #44');
    await user.click(within(stockDialog).getByRole('button', { name: /apply stock delta/i }));

    await waitFor(() => {
      expect(adminProductsApi.adjustStock).toHaveBeenCalledWith(12, {
        delta: 10,
        reason: 'Inbound shipment #44',
      });
    });

    // Deactivate lifecycle toggle (soft status transition, never physical delete)
    await user.click(screen.getByRole('button', { name: /deactivate sku/i }));
    const statusDialog = await screen.findByRole('dialog');
    await user.click(within(statusDialog).getByRole('button', { name: /confirm deactivation/i }));

    await waitFor(() => {
      expect(adminProductsApi.updateProductStatus).toHaveBeenCalledWith(12, {
        status: 'INACTIVE',
      });
    });
  });
});

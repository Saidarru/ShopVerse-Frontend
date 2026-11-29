import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Boxes, PackagePlus, Power } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ProductResponse, ProductStatus } from '@/features/catalog/types/catalogTypes';
import { formatProductPrice, getCategoryTheme } from '@/features/catalog/utils/productImageResolver';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import { AdminStockAdjustmentDialog } from '@/features/admin/components/AdminStockAdjustmentDialog';
import {
  useAdminProductCategories,
  useAdminProductMetrics,
  useAdminProductsList,
  useAdminUpdateProductStatus,
} from '@/features/admin/hooks/useAdminProducts';
import type { AdminStockStateFilter } from '@/features/admin/types/adminProductTypes';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatAdminCount, formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTES, ADMIN_ROUTE_BUILDERS } from '@/routes';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'INACTIVE', value: 'INACTIVE' },
];

const STOCK_STATE_OPTIONS = [
  { label: 'All Stock Levels', value: 'ALL' },
  { label: 'In Stock (>0)', value: 'IN_STOCK' },
  { label: 'Low Stock (<=10)', value: 'LOW_STOCK' },
  { label: 'Out of Stock (0)', value: 'OUT_OF_STOCK' },
];

const SORT_OPTIONS = [
  { label: 'Newest (ID Desc)', value: 'id,desc' },
  { label: 'Name (A–Z)', value: 'name,asc' },
  { label: 'Price (Low–High)', value: 'price,asc' },
  { label: 'Price (High–Low)', value: 'price,desc' },
  { label: 'Stock (Low–High)', value: 'stockQuantity,asc' },
  { label: 'Recently Updated', value: 'updatedAt,desc' },
];

interface ProductStatusToggleIntent {
  product: ProductResponse;
  nextStatus: ProductStatus;
}

export const AdminProductsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');
  const initialStockState = searchParams.get('stockState');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [status, setStatus] = useState<ProductStatus | ''>(
    initialStatus === 'ACTIVE' || initialStatus === 'INACTIVE' ? initialStatus : ''
  );
  const [stockState, setStockState] = useState<AdminStockStateFilter>(
    initialStockState === 'IN_STOCK' ||
      initialStockState === 'LOW_STOCK' ||
      initialStockState === 'OUT_OF_STOCK' ||
      initialStockState === 'ALL'
      ? initialStockState
      : 'ALL'
  );
  const [sort, setSort] = useState('id,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [stockDialogProduct, setStockDialogProduct] = useState<ProductResponse | null>(null);
  const [statusIntent, setStatusIntent] = useState<ProductStatusToggleIntent | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const productsQuery = useAdminProductsList({
    q: search,
    category,
    status,
    stockState,
    lowStockThreshold: 10,
    sort,
    page,
    size,
  });

  const metricsQuery = useAdminProductMetrics(10);
  const categoriesQuery = useAdminProductCategories();
  const updateStatusMutation = useAdminUpdateProductStatus();

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const m = metricsQuery.data;
    if (!m) return [];
    return [
      {
        id: 'total-products',
        label: 'Catalog SKUs',
        value: formatAdminCount(m.totalProducts),
        helper: `${formatAdminCount(m.activeProducts)} active · ${formatAdminCount(m.inactiveProducts)} inactive`,
        tone: 'indigo',
      },
      {
        id: 'units-in-stock',
        label: 'Total Units in Stock',
        value: formatAdminCount(m.totalUnitsInStock),
        helper: `${formatAdminCount(m.activeReservedUnits)} actively reserved`,
        tone: 'success',
      },
      {
        id: 'low-stock',
        label: `Low Stock (<=${m.lowStockThreshold})`,
        value: formatAdminCount(m.lowStockProducts),
        helper: `${formatAdminCount(m.distinctCategories)} active categories`,
        tone: m.lowStockProducts > 0 ? 'warning' : 'default',
      },
      {
        id: 'out-of-stock',
        label: 'Out of Stock',
        value: formatAdminCount(m.outOfStockProducts),
        helper: 'Requires inbound stock replenishment',
        tone: m.outOfStockProducts > 0 ? 'danger' : 'default',
      },
    ];
  }, [metricsQuery.data]);

  const categoryOptions = useMemo(() => {
    const base = [{ label: 'All Categories', value: '' }];
    if (!categoriesQuery.data) return base;
    return [
      ...base,
      ...categoriesQuery.data.map((cat) => ({
        label: `${cat.category} (${cat.totalCount})`,
        value: cat.category,
      })),
    ];
  }, [categoriesQuery.data]);

  const filterFields: AdminFilterField[] = [
    {
      id: 'admin-products-category-filter',
      label: 'Category',
      type: 'select',
      value: category,
      onChange: (val) => {
        setCategory(val);
        setPage(0);
      },
      options: categoryOptions,
    },
    {
      id: 'admin-products-status-filter',
      label: 'Lifecycle Status',
      type: 'select',
      value: status,
      onChange: (val) => {
        setStatus(val as ProductStatus | '');
        setPage(0);
      },
      options: STATUS_OPTIONS,
    },
    {
      id: 'admin-products-stock-filter',
      label: 'Inventory Level',
      type: 'select',
      value: stockState,
      onChange: (val) => {
        setStockState(val as AdminStockStateFilter);
        setPage(0);
      },
      options: STOCK_STATE_OPTIONS,
    },
  ];

  const hasActiveFilters =
    search.trim().length > 0 || category !== '' || status !== '' || stockState !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setStatus('');
    setStockState('ALL');
    setSort('id,desc');
    setPage(0);
  };

  const columns: AdminColumn<ProductResponse>[] = [
    {
      id: 'name',
      header: 'Product',
      sortField: 'name',
      renderCell: (row) => {
        const theme = getCategoryTheme(row.category);
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow-sm"
              style={{ background: theme.gradient }}
              aria-hidden="true"
            >
              {(row.category || 'PR').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <Link
                to={ADMIN_ROUTE_BUILDERS.productDetail(row.id)}
                className="font-semibold text-foreground hover:text-primary hover:underline block truncate max-w-[260px]"
              >
                {row.name}
              </Link>
              <span className="font-mono text-xs text-muted-foreground">{row.sku}</span>
            </div>
          </div>
        );
      },
    },
    {
      id: 'category',
      header: 'Category',
      sortField: 'category',
      renderCell: (row) => <span className="text-sm text-foreground">{row.category}</span>,
    },
    {
      id: 'price',
      header: 'Price',
      sortField: 'price',
      align: 'right',
      renderCell: (row) => (
        <span className="font-semibold text-foreground tabular-nums">
          {formatProductPrice(row.price)}
        </span>
      ),
    },
    {
      id: 'stockQuantity',
      header: 'Inventory',
      sortField: 'stockQuantity',
      renderCell: (row) => (
        <AdminStatusBadge
          domain="stockState"
          stockQuantity={row.stockQuantity}
          lowStockThreshold={10}
        />
      ),
    },
    {
      id: 'status',
      header: 'Lifecycle Status',
      sortField: 'status',
      renderCell: (row) => <AdminStatusBadge domain="productStatus" value={row.status} />,
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      sortField: 'updatedAt',
      renderCell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.updatedAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      renderCell: (row) => {
        const nextStatus: ProductStatus = row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        return (
          <div className="inline-flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 bg-white"
              onClick={() => setStockDialogProduct(row)}
            >
              <Boxes className="mr-1 h-3.5 w-3.5 text-primary" />
              Adjust Stock
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 bg-white"
              onClick={() => {
                setStatusError(null);
                setStatusIntent({ product: row, nextStatus });
              }}
            >
              <Power className="mr-1 h-3.5 w-3.5" />
              {row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
            </Button>
            <Link
              to={ADMIN_ROUTE_BUILDERS.productDetail(row.id)}
              className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-foreground hover:bg-slate-100"
            >
              Edit
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>
        );
      },
    },
  ];

  const handleConfirmToggleStatus = async () => {
    if (!statusIntent) return;
    setStatusError(null);
    try {
      await updateStatusMutation.mutateAsync({
        productId: statusIntent.product.id,
        payload: { status: statusIntent.nextStatus },
      });
      setStatusIntent(null);
    } catch (err) {
      setStatusError(parseAdminError(err, 'Could not change product status.').message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Catalog & Inventory Management"
        description="Manage product listings, categories, stock thresholds, and atomic inventory adjustments."
        badgeText="Product Service"
        badgeVariant="secondary"
        actions={
          <Button asChild>
            <Link to={ADMIN_ROUTES.PRODUCT_NEW}>
              <PackagePlus className="mr-1.5 h-4 w-4" />
              New Product
            </Link>
          </Button>
        }
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={metricsQuery.isLoading}
        isError={metricsQuery.isError}
        errorLabel="Product catalog metrics are temporarily unavailable."
        onRetry={() => metricsQuery.refetch()}
      />

      {categoriesQuery.data && categoriesQuery.data.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
          aria-label="Live category inventory summary"
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mr-1">
            Categories:
          </span>
          <button
            type="button"
            onClick={() => {
              setCategory('');
              setPage(0);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              category === ''
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-white text-foreground hover:bg-slate-100'
            }`}
          >
            All
          </button>
          {categoriesQuery.data.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => {
                setCategory(cat.category === category ? '' : cat.category);
                setPage(0);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                category === cat.category
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-white text-foreground hover:bg-slate-100'
              }`}
            >
              {cat.category} · {cat.totalCount}
              {cat.outOfStockCount > 0 ? ` (${cat.outOfStockCount} OOS)` : ''}
            </button>
          ))}
        </div>
      )}

      <AdminFilterBar
        searchLabel="Search Catalog"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search product name, SKU, or category..."
        filters={filterFields}
        sortValue={sort}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
        sortOptions={SORT_OPTIONS}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      />

      <AdminDataTable
        caption="Admin product catalog"
        columns={columns}
        rows={productsQuery.data?.content ?? []}
        getRowKey={(row) => row.id}
        isLoading={productsQuery.isLoading}
        isFetching={productsQuery.isFetching}
        isError={productsQuery.isError}
        errorMessage={parseAdminError(productsQuery.error, 'Failed to load catalog products.').message}
        onRetry={() => productsQuery.refetch()}
        emptyTitle="No catalog products match your filters"
        emptyDescription="Create a new SKU or reset category, stock level, and search filters."
        emptyAction={
          hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link to={ADMIN_ROUTES.PRODUCT_NEW}>Create Product</Link>
            </Button>
          )
        }
        pagination={
          productsQuery.data
            ? {
                page: productsQuery.data.page,
                size: productsQuery.data.size,
                totalElements: productsQuery.data.totalElements,
                totalPages: productsQuery.data.totalPages,
                first: productsQuery.data.first,
                last: productsQuery.data.last,
              }
            : undefined
        }
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
        sort={sort}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
      />

      <AdminStockAdjustmentDialog
        product={stockDialogProduct}
        open={Boolean(stockDialogProduct)}
        onOpenChange={(open) => {
          if (!open) setStockDialogProduct(null);
        }}
      />

      <AdminConfirmDialog
        open={Boolean(statusIntent)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusIntent(null);
            setStatusError(null);
          }
        }}
        title={`${statusIntent?.nextStatus === 'INACTIVE' ? 'Deactivate' : 'Activate'} ${
          statusIntent?.product.name ?? 'product'
        }?`}
        description={`Change catalog visibility for SKU ${statusIntent?.product.sku ?? ''} to ${
          statusIntent?.nextStatus ?? ''
        }.`}
        impactWarning={
          statusIntent?.nextStatus === 'INACTIVE'
            ? 'Inactive products are hidden from public storefront purchase while preserving historical order records.'
            : undefined
        }
        confirmLabel={statusIntent?.nextStatus === 'INACTIVE' ? 'Deactivate Product' : 'Activate Product'}
        confirmVariant={statusIntent?.nextStatus === 'INACTIVE' ? 'destructive' : 'default'}
        isPending={updateStatusMutation.isPending}
        errorMessage={statusError}
        onConfirm={handleConfirmToggleStatus}
      />
    </div>
  );
};

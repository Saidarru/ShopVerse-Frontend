import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  Loader2,
  Package,
  Power,
  RefreshCw,
  Save,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ProductStatus } from '@/features/catalog/types/catalogTypes';
import { formatProductPrice, getCategoryTheme } from '@/features/catalog/utils/productImageResolver';
import { AdminAuditEventList } from '@/features/admin/components/AdminAuditEventList';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import { AdminStockAdjustmentDialog } from '@/features/admin/components/AdminStockAdjustmentDialog';
import {
  useAdminProductAuditLogs,
  useAdminProductCategories,
  useAdminProductDetail,
  useAdminUpdateProduct,
  useAdminUpdateProductStatus,
} from '@/features/admin/hooks/useAdminProducts';
import {
  adminEditProductSchema,
  type AdminEditProductFormValues,
} from '@/features/admin/schemas/adminProductSchemas';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTES } from '@/routes';

export const AdminProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const productQuery = useAdminProductDetail(id);
  const categoriesQuery = useAdminProductCategories();
  const auditLogsQuery = useAdminProductAuditLogs(
    { q: id ? String(id) : undefined, size: 10 },
    Boolean(id)
  );

  const updateProduct = useAdminUpdateProduct(id ?? '');
  const updateStatus = useAdminUpdateProductStatus();

  const [editError, setEditError] = useState<string | null>(null);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<AdminEditProductFormValues>({
    resolver: zodResolver(adminEditProductSchema),
    defaultValues: { name: '', category: '', price: 0, description: '' },
  });

  const product = productQuery.data;

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        category: product.category,
        price: Number(product.price),
        description: product.description ?? '',
      });
      setEditError(null);
    }
  }, [product, reset]);

  const onSaveDetails = async (values: AdminEditProductFormValues) => {
    setEditError(null);
    try {
      await updateProduct.mutateAsync({
        name: values.name,
        category: values.category,
        price: values.price,
        description: values.description || null,
        stockQuantity: null,
      });
    } catch (err) {
      const parsed = parseAdminError(err, 'Could not update product details.');
      setEditError(parsed.message);
      for (const [field, msg] of Object.entries(parsed.fieldErrors)) {
        if (field === 'name' || field === 'category' || field === 'price' || field === 'description') {
          setError(field, { type: 'server', message: msg });
        }
      }
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!product) return;
    const nextStatus: ProductStatus = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setStatusError(null);
    try {
      await updateStatus.mutateAsync({
        productId: product.id,
        payload: { status: nextStatus },
      });
      setIsStatusDialogOpen(false);
    } catch (err) {
      setStatusError(parseAdminError(err, 'Could not update product status.').message);
    }
  };

  if (productQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (productQuery.isError || !product) {
    const parsed = parseAdminError(productQuery.error, 'Could not load product dossier.');
    return (
      <div className="space-y-4">
        <Link
          to={ADMIN_ROUTES.PRODUCTS}
          className="inline-flex items-center text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Catalog
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-900 space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5" />
            <span>{parsed.isNotFound ? `Product #${id} not found` : 'Unable to load product'}</span>
          </div>
          <p className="text-sm">{parsed.message}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => productQuery.refetch()} className="bg-white">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const theme = getCategoryTheme(product.category);
  const nextStatus: ProductStatus = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={ADMIN_ROUTES.PRODUCTS}
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Catalog
        </Link>
      </div>

      <AdminPageHeader
        title={product.name}
        description={`Catalog ID #${product.id} · Immutable SKU ${product.sku}`}
        badgeText={product.status}
        badgeVariant={product.status === 'ACTIVE' ? 'success' : 'warning'}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="bg-white"
              onClick={() => setIsStockDialogOpen(true)}
            >
              <Boxes className="mr-1.5 h-4 w-4 text-primary" />
              Adjust Stock
            </Button>
            <Button
              type="button"
              variant={product.status === 'ACTIVE' ? 'destructive' : 'default'}
              onClick={() => {
                setStatusError(null);
                setIsStatusDialogOpen(true);
              }}
            >
              <Power className="mr-1.5 h-4 w-4" />
              {product.status === 'ACTIVE' ? 'Deactivate SKU' : 'Activate SKU'}
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-4 w-4 text-primary" />
              Catalog Attributes
            </CardTitle>
            <CardDescription>
              Updates name, price, category, and description while leaving SKU unchanged and
              preserving live inventory reservations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit(onSaveDetails)} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="product-edit-sku" className="text-xs font-semibold text-foreground">
                    SKU (Immutable)
                  </label>
                  <Input
                    id="product-edit-sku"
                    value={product.sku}
                    readOnly
                    disabled
                    className="bg-slate-100 border-slate-300 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="product-edit-category"
                    className="text-xs font-semibold text-foreground"
                  >
                    Category <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="product-edit-category"
                    list="admin-edit-categories"
                    disabled={updateProduct.isPending}
                    error={errors.category?.message}
                    className="border-slate-300 bg-white"
                    {...register('category')}
                  />
                  {categoriesQuery.data && categoriesQuery.data.length > 0 && (
                    <datalist id="admin-edit-categories">
                      {categoriesQuery.data.map((cat) => (
                        <option key={cat.category} value={cat.category} />
                      ))}
                    </datalist>
                  )}
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="product-edit-name" className="text-xs font-semibold text-foreground">
                    Product Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="product-edit-name"
                    disabled={updateProduct.isPending}
                    error={errors.name?.message}
                    className="border-slate-300 bg-white"
                    {...register('name')}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="product-edit-price"
                    className="text-xs font-semibold text-foreground"
                  >
                    Unit Price (USD) <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="product-edit-price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    disabled={updateProduct.isPending}
                    error={errors.price?.message}
                    className="border-slate-300 bg-white"
                    {...register('price')}
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-foreground block">
                    Live Stock (Managed Atomically)
                  </span>
                  <div className="flex h-10 items-center justify-between rounded-lg border border-slate-300 bg-slate-50 px-3">
                    <AdminStatusBadge
                      domain="stockState"
                      stockQuantity={product.stockQuantity}
                      lowStockThreshold={10}
                    />
                    <button
                      type="button"
                      onClick={() => setIsStockDialogOpen(true)}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Adjust delta
                    </button>
                  </div>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label
                    htmlFor="product-edit-description"
                    className="text-xs font-semibold text-foreground"
                  >
                    Description
                  </label>
                  <textarea
                    id="product-edit-description"
                    rows={4}
                    maxLength={2000}
                    disabled={updateProduct.isPending}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    {...register('description')}
                  />
                  {errors.description?.message && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.description.message}
                    </p>
                  )}
                </div>
              </div>

              {editError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
                >
                  {editError}
                </div>
              )}

              <Button type="submit" disabled={!isDirty || updateProduct.isPending}>
                {updateProduct.isPending ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-4 w-4" />
                )}
                Save Catalog Changes
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">SKU Snapshot & Audit Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-slate-50/80 p-3.5">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm"
                  style={{ background: theme.gradient }}
                  aria-hidden="true"
                >
                  {(product.category || 'PR').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{product.category}</p>
                  <p className="text-sm font-bold text-indigo-700 tabular-nums">
                    {formatProductPrice(product.price)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="mt-1">
                    <AdminStatusBadge domain="productStatus" value={product.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last Modified By</dt>
                  <dd className="mt-1 font-mono text-foreground">{product.modifiedBy || 'SYSTEM'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Created At</dt>
                  <dd className="mt-1 text-foreground">{formatDateTime(product.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Updated At</dt>
                  <dd className="mt-1 text-foreground">{formatDateTime(product.updatedAt)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Inventory & Catalog Audit History</CardTitle>
                <CardDescription>Stock deltas and catalog updates for SKU #{product.id}.</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-white"
                onClick={() => auditLogsQuery.refetch()}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <AdminAuditEventList
                events={auditLogsQuery.data?.content ?? []}
                isLoading={auditLogsQuery.isLoading}
                isError={auditLogsQuery.isError}
                errorMessage={
                  parseAdminError(auditLogsQuery.error, 'Could not load product audit logs.').message
                }
                onRetry={() => auditLogsQuery.refetch()}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <AdminStockAdjustmentDialog
        product={product}
        open={isStockDialogOpen}
        onOpenChange={setIsStockDialogOpen}
      />

      <AdminConfirmDialog
        open={isStatusDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsStatusDialogOpen(false);
            setStatusError(null);
          }
        }}
        title={`${nextStatus === 'INACTIVE' ? 'Deactivate' : 'Activate'} ${product.name}?`}
        description={`Set SKU ${product.sku} lifecycle status to ${nextStatus}.`}
        impactWarning={
          nextStatus === 'INACTIVE'
            ? 'Customers will no longer be able to purchase this item while it remains INACTIVE.'
            : undefined
        }
        confirmLabel={nextStatus === 'INACTIVE' ? 'Confirm Deactivation' : 'Confirm Activation'}
        confirmVariant={nextStatus === 'INACTIVE' ? 'destructive' : 'default'}
        isPending={updateStatus.isPending}
        errorMessage={statusError}
        onConfirm={handleConfirmStatusToggle}
      />
    </div>
  );
};

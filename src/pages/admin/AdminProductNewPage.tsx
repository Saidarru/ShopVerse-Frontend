import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, PackagePlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import {
  useAdminCreateProduct,
  useAdminProductCategories,
} from '@/features/admin/hooks/useAdminProducts';
import {
  adminCreateProductSchema,
  type AdminCreateProductFormValues,
} from '@/features/admin/schemas/adminProductSchemas';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { ADMIN_ROUTES, ADMIN_ROUTE_BUILDERS } from '@/routes';

export const AdminProductNewPage: React.FC = () => {
  const navigate = useNavigate();
  const createProduct = useAdminCreateProduct();
  const categoriesQuery = useAdminProductCategories();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AdminCreateProductFormValues>({
    resolver: zodResolver(adminCreateProductSchema),
    defaultValues: {
      name: '',
      sku: '',
      category: '',
      price: 0,
      stockQuantity: 0,
      description: '',
    },
  });

  const onSubmit = async (values: AdminCreateProductFormValues) => {
    setServerError(null);
    try {
      const created = await createProduct.mutateAsync({
        name: values.name,
        sku: values.sku,
        category: values.category,
        price: values.price,
        stockQuantity: values.stockQuantity,
        description: values.description || undefined,
      });
      navigate(ADMIN_ROUTE_BUILDERS.productDetail(created.id), { replace: true });
    } catch (err) {
      const parsed = parseAdminError(err, 'Could not create product.');
      setServerError(parsed.message);
      for (const [field, msg] of Object.entries(parsed.fieldErrors)) {
        if (
          field === 'name' ||
          field === 'sku' ||
          field === 'category' ||
          field === 'price' ||
          field === 'stockQuantity' ||
          field === 'description'
        ) {
          setError(field, { type: 'server', message: msg });
        }
      }
      if (parsed.isConflict && parsed.message.toLowerCase().includes('sku')) {
        setError('sku', { type: 'server', message: parsed.message });
      }
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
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
        title="Create Catalog Product"
        description="Publish a new SKU into the ShopVerse product catalog with initial pricing and stock count."
        badgeText="Product Service"
        badgeVariant="secondary"
      />

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PackagePlus className="h-4 w-4 text-primary" />
            New SKU Details
          </CardTitle>
          <CardDescription>
            SKUs become immutable after creation. Subsequent stock updates use the atomic stock
            delta adjustment workflow.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="product-new-name" className="text-xs font-semibold text-foreground">
                  Product Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="product-new-name"
                  placeholder="Pro Noise-Cancelling Headphones"
                  disabled={createProduct.isPending}
                  error={errors.name?.message}
                  className="border-slate-300 bg-white"
                  {...register('name')}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="product-new-sku" className="text-xs font-semibold text-foreground">
                  SKU <span className="text-destructive">*</span>
                </label>
                <Input
                  id="product-new-sku"
                  placeholder="AUDIO-ANC-900"
                  disabled={createProduct.isPending}
                  error={errors.sku?.message}
                  className="border-slate-300 bg-white font-mono"
                  {...register('sku')}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="product-new-category"
                  className="text-xs font-semibold text-foreground"
                >
                  Category <span className="text-destructive">*</span>
                </label>
                <Input
                  id="product-new-category"
                  list="admin-existing-categories"
                  placeholder="Audio"
                  disabled={createProduct.isPending}
                  error={errors.category?.message}
                  className="border-slate-300 bg-white"
                  {...register('category')}
                />
                {categoriesQuery.data && categoriesQuery.data.length > 0 && (
                  <>
                    <datalist id="admin-existing-categories">
                      {categoriesQuery.data.map((cat) => (
                        <option key={cat.category} value={cat.category} />
                      ))}
                    </datalist>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {categoriesQuery.data.map((cat) => (
                        <button
                          key={cat.category}
                          type="button"
                          onClick={() =>
                            setValue('category', cat.category, { shouldValidate: true })
                          }
                          className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100"
                        >
                          {cat.category}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="product-new-price" className="text-xs font-semibold text-foreground">
                  Unit Price (USD) <span className="text-destructive">*</span>
                </label>
                <Input
                  id="product-new-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  disabled={createProduct.isPending}
                  error={errors.price?.message}
                  className="border-slate-300 bg-white"
                  {...register('price')}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="product-new-stock" className="text-xs font-semibold text-foreground">
                  Initial Stock Quantity <span className="text-destructive">*</span>
                </label>
                <Input
                  id="product-new-stock"
                  type="number"
                  step={1}
                  min={0}
                  disabled={createProduct.isPending}
                  error={errors.stockQuantity?.message}
                  className="border-slate-300 bg-white"
                  {...register('stockQuantity')}
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label
                  htmlFor="product-new-description"
                  className="text-xs font-semibold text-foreground"
                >
                  Description
                </label>
                <textarea
                  id="product-new-description"
                  rows={4}
                  maxLength={2000}
                  placeholder="Technical specifications and customer-facing product summary..."
                  disabled={createProduct.isPending}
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

            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
              >
                {serverError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button asChild type="button" variant="outline" className="bg-white">
                <Link to={ADMIN_ROUTES.PRODUCTS}>Cancel</Link>
              </Button>
              <Button type="submit" disabled={createProduct.isPending}>
                {createProduct.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Create Product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

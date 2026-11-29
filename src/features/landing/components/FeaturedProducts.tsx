import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductCard } from './ProductCard';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import { ROUTES } from '@/routes';

interface FeaturedProductsProps {
  products: ProductResponse[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onQuickView: (product: ProductResponse) => void;
  onAddToCart: (product: ProductResponse) => void;
  addingProductId?: number | null;
}

export const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  products,
  isLoading = false,
  isError = false,
  onRetry,
  onQuickView,
  onAddToCart,
  addingProductId = null,
}) => {
  return (
    <section id="featured-products" className="py-12 lg:py-16 bg-muted/20 border-b border-border/50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Catalog Highlights
            </h2>
            <p className="text-sm text-muted-foreground">
              Recent products loaded directly from the ShopVerse product catalog.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild className="rounded-xl self-start sm:self-auto">
            <Link to={ROUTES.CATALOG.ROOT}>
              <span>All Products</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-2xl border border-border bg-card p-4 space-y-4">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-5 w-5/6" />
                <Skeleton className="h-9 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-error/10 text-brand-error">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-foreground">
              Unable to load live catalog products
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Ensure the API Gateway and catalog service are reachable, or open the catalog view to retry.
            </p>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry} className="rounded-xl">
                <RefreshCw className="mr-2 h-3.5 w-3.5" />
                Retry Catalog Fetch
              </Button>
            )}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
            <h3 className="text-base font-bold text-foreground">No catalog products available yet</h3>
            <p className="text-sm text-muted-foreground">
              Check back soon or browse the catalog directory directly.
            </p>
            <Button variant="outline" size="sm" asChild className="rounded-xl">
              <Link to={ROUTES.CATALOG.ROOT}>Go to Catalog</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={onQuickView}
                onAddToCart={onAddToCart}
                isAddingToCart={addingProductId === product.id}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

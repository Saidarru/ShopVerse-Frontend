import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import { ROUTES } from '@/routes';

interface TrendingSectionProps {
  products: ProductResponse[];
  onQuickView: (product: ProductResponse) => void;
  onAddToCart: (product: ProductResponse) => void;
  addingProductId?: number | null;
}

export const TrendingSection: React.FC<TrendingSectionProps> = ({
  products,
  onQuickView,
  onAddToCart,
  addingProductId = null,
}) => {
  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-12 lg:py-16 bg-background border-b border-border/50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              More From Catalog
            </h2>
            <p className="text-sm text-muted-foreground">
              Additional active and recently added catalog items.
            </p>
          </div>
          <Link
            to={ROUTES.CATALOG.ROOT}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-indigo hover:underline"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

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
      </div>
    </section>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { getCategoryTheme } from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';

interface CategorySectionProps {
  categories: string[];
  isLoading?: boolean;
}

export const CategorySection: React.FC<CategorySectionProps> = ({
  categories,
  isLoading = false,
}) => {
  if (!isLoading && categories.length === 0) {
    return null;
  }

  return (
    <section className="py-12 lg:py-16 border-b border-border/50 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Browse by Category
            </h2>
            <p className="text-sm text-muted-foreground">
              Active product categories returned by the ShopVerse catalog service.
            </p>
          </div>
          <Link
            to={ROUTES.CATALOG.ROOT}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-indigo hover:underline"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((category) => {
              const theme = getCategoryTheme(category);
              return (
                <Link
                  key={category}
                  to={`${ROUTES.CATALOG.ROOT}?category=${encodeURIComponent(category)}`}
                  className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-5 transition-all duration-300 hover:border-brand-indigo/50 hover:shadow-lg hover:shadow-brand-indigo/10"
                >
                  <div
                    className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${theme.gradient} text-white shadow-sm`}
                  >
                    <Layers className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-sm text-foreground group-hover:text-brand-indigo transition-colors truncate">
                    {category}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                    <span>Shop category</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

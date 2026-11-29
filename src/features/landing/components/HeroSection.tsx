import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, ShieldCheck, PackageCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';

interface HeroSectionProps {
  spotlightProduct?: ProductResponse | null;
  isLoading?: boolean;
  onAddToCart?: (product: ProductResponse) => void;
  isAddingToCart?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  spotlightProduct,
  isLoading = false,
  onAddToCart,
  isAddingToCart = false,
}) => {
  const isSpotlightInStock =
    spotlightProduct !== null &&
    spotlightProduct !== undefined &&
    spotlightProduct.status === 'ACTIVE' &&
    spotlightProduct.stockQuantity > 0;

  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-background via-background to-muted/30">
      <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand-indigo/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 h-96 w-96 rounded-full bg-brand-cyan/10 blur-3xl" />

      <div className="container relative mx-auto px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="cyan" className="text-xs font-semibold px-3 py-1">
              Connected to ShopVerse Microservices
            </Badge>

            <h1 className="text-4xl font-black tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.08]">
              Precision Commerce Built on{' '}
              <span className="bg-gradient-to-r from-brand-indigo via-brand-violet to-brand-cyan bg-clip-text text-transparent">
                Live Inventory & Sagas
              </span>
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              Browse real-time catalog inventory, manage your server-synchronized cart, complete
              idempotent checkout with price validation, and track every shipment in one storefront.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button variant="gradient" size="lg" asChild className="rounded-xl shadow-lg">
                <Link to={ROUTES.CATALOG.ROOT}>
                  <span>Browse Products</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <Button variant="outline" size="lg" asChild className="rounded-xl">
                <Link to={ROUTES.CART}>
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  <span>Open Cart</span>
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-indigo" />
                RS256 Authenticated Checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="h-4 w-4 text-brand-cyan" />
                Backend-Validated Stock & Pricing
              </span>
            </div>
          </div>

          {/* Right Live Spotlight Card */}
          <div className="lg:col-span-5">
            {isLoading ? (
              <div className="rounded-3xl border border-border bg-card p-6 shadow-xl space-y-4">
                <Skeleton className="h-52 w-full rounded-2xl" />
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-7 w-3/4" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ) : spotlightProduct ? (
              <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-2xl shadow-brand-indigo/10 space-y-5">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-[11px] font-mono">
                    {spotlightProduct.category || 'Catalog'}
                  </Badge>
                  <span className="text-xs font-mono text-muted-foreground">
                    SKU: {spotlightProduct.sku}
                  </span>
                </div>

                <Link
                  to={ROUTES.CATALOG.PRODUCT_DETAIL.replace(':id', String(spotlightProduct.id))}
                  className="block overflow-hidden rounded-2xl bg-muted/40 aspect-[4/3]"
                >
                  <img
                    src={getCategorySvgPlaceholder(spotlightProduct.category, spotlightProduct.name)}
                    alt={spotlightProduct.name}
                    className="h-full w-full object-contain p-6 transition-transform duration-300 hover:scale-105"
                  />
                </Link>

                <div className="space-y-2">
                  <Link
                    to={ROUTES.CATALOG.PRODUCT_DETAIL.replace(':id', String(spotlightProduct.id))}
                    className="block hover:text-brand-indigo transition-colors"
                  >
                    <h2 className="text-xl font-bold text-foreground line-clamp-1">
                      {spotlightProduct.name}
                    </h2>
                  </Link>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {spotlightProduct.description || 'Explore specifications and live stock on the product page.'}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Live Price</p>
                    <p className="text-2xl font-black text-foreground">
                      {formatProductPrice(spotlightProduct.price)}
                    </p>
                  </div>

                  {onAddToCart ? (
                    <Button
                      variant="gradient"
                      size="sm"
                      disabled={!isSpotlightInStock || isAddingToCart}
                      isLoading={isAddingToCart}
                      onClick={() => onAddToCart(spotlightProduct)}
                      className="rounded-xl"
                    >
                      {isSpotlightInStock ? 'Add to Cart' : 'Unavailable'}
                    </Button>
                  ) : (
                    <Button variant="gradient" size="sm" asChild className="rounded-xl">
                      <Link to={ROUTES.CATALOG.PRODUCT_DETAIL.replace(':id', String(spotlightProduct.id))}>
                        View Item
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-border/80 bg-card p-8 shadow-xl space-y-4">
                <Badge variant="outline" className="text-xs">
                  Storefront Ready
                </Badge>
                <h2 className="text-xl font-bold text-foreground">
                  Explore the Live ShopVerse Catalog
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Products, category filters, and real-time stock quantities are served directly
                  from the catalog service via `/api/v1/products`.
                </p>
                <Button variant="gradient" asChild className="w-full rounded-xl">
                  <Link to={ROUTES.CATALOG.ROOT}>Open Full Catalog</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

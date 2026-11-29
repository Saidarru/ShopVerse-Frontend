import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { HeroSection } from '@/features/landing/components/HeroSection';
import { CategorySection } from '@/features/landing/components/CategorySection';
import { FeaturedProducts } from '@/features/landing/components/FeaturedProducts';
import { PromoBanner } from '@/features/landing/components/PromoBanner';
import { TrendingSection } from '@/features/landing/components/TrendingSection';
import { TrustSection } from '@/features/landing/components/TrustSection';
import { QuickViewModal } from '@/components/common/QuickViewModal';
import { STOREFRONT_HIGHLIGHTS } from '@/features/landing/data/storefrontHighlights';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [quickViewProduct, setQuickViewProduct] = useState<ProductResponse | null>(null);
  const [addingProductId, setAddingProductId] = useState<number | null>(null);

  const {
    data: catalogPage,
    isLoading,
    isError,
    refetch,
  } = useProducts({ page: 0, size: 12, sort: 'createdAt,desc' });

  const addToCartMutation = useAddToCart();

  const products = useMemo(() => catalogPage?.content ?? [], [catalogPage?.content]);

  const spotlightProduct = useMemo(() => {
    if (products.length === 0) return null;
    return products.find((p) => p.status === 'ACTIVE' && p.stockQuantity > 0) ?? products[0];
  }, [products]);

  const liveCategories = useMemo(() => {
    const unique = new Set<string>();
    products.forEach((product) => {
      if (product.category) {
        unique.add(product.category);
      }
    });
    return Array.from(unique);
  }, [products]);

  const featuredProducts = useMemo(() => products.slice(0, 4), [products]);
  const additionalProducts = useMemo(() => products.slice(4, 8), [products]);

  const handleAddToCart = (product: ProductResponse) => {
    if (!isAuthenticated) {
      toast.info('Sign in required', {
        description: 'Please sign in to add items to your shopping cart.',
      });
      navigate(ROUTES.AUTH.LOGIN, { state: { from: { pathname: ROUTES.HOME } } });
      return;
    }

    setAddingProductId(product.id);
    addToCartMutation.mutate(
      { productId: product.id, quantity: 1 },
      {
        onSettled: () => {
          setAddingProductId((current) => (current === product.id ? null : current));
        },
      }
    );
  };

  return (
    <div className="flex flex-col w-full">
      <HeroSection
        spotlightProduct={spotlightProduct}
        isLoading={isLoading}
        onAddToCart={handleAddToCart}
        isAddingToCart={addingProductId !== null && addingProductId === spotlightProduct?.id}
      />

      <CategorySection categories={liveCategories} isLoading={isLoading} />

      <FeaturedProducts
        products={featuredProducts}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onQuickView={(product) => setQuickViewProduct(product)}
        onAddToCart={handleAddToCart}
        addingProductId={addingProductId}
      />

      <PromoBanner />

      <TrendingSection
        products={additionalProducts}
        onQuickView={(product) => setQuickViewProduct(product)}
        onAddToCart={handleAddToCart}
        addingProductId={addingProductId}
      />

      <TrustSection highlights={STOREFRONT_HIGHLIGHTS} />

      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        isAddingToCart={addingProductId !== null && addingProductId === quickViewProduct?.id}
      />
    </div>
  );
};

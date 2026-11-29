import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';

interface ProductCardProps {
  product: ProductResponse;
  onQuickView: (product: ProductResponse) => void;
  onAddToCart: (product: ProductResponse) => void;
  isAddingToCart?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  onAddToCart,
  isAddingToCart = false,
}) => {
  const isInStock = product.status === 'ACTIVE' && product.stockQuantity > 0;
  const detailPath = ROUTES.CATALOG.PRODUCT_DETAIL.replace(':id', String(product.id));

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card transition-all duration-300 hover:shadow-xl hover:shadow-brand-indigo/10 hover:border-brand-indigo/40">
      {/* Product Visual Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted/40">
        <Link to={detailPath} className="block h-full w-full">
          <img
            src={getCategorySvgPlaceholder(product.category, product.name)}
            alt={product.name}
            className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top Left Category Pill */}
        {product.category && (
          <div className="absolute top-3 left-3">
            <Badge
              variant="secondary"
              className="text-[10px] font-semibold backdrop-blur-sm shadow-sm"
            >
              {product.category}
            </Badge>
          </div>
        )}

        {/* Quick View Action */}
        <div className="absolute top-3 right-3">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-muted-foreground backdrop-blur-md transition-colors hover:bg-brand-indigo hover:text-white shadow-sm"
            aria-label={`Quick view ${product.name}`}
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Out of Stock / Inactive Overlay */}
        {!isInStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/65 backdrop-blur-[2px] pointer-events-none">
            <Badge variant="destructive" className="text-xs font-bold uppercase tracking-wider">
              {product.status !== 'ACTIVE' ? 'Unavailable' : 'Out of Stock'}
            </Badge>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
            <span>SKU: {product.sku}</span>
            {isInStock ? (
              <span className="text-brand-success font-sans font-medium">
                {product.stockQuantity} in stock
              </span>
            ) : (
              <span className="text-brand-error font-sans font-medium">Unavailable</span>
            )}
          </div>

          <Link to={detailPath} className="block">
            <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-brand-indigo transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/50">
          <span className="text-lg font-extrabold text-foreground">
            {formatProductPrice(product.price)}
          </span>

          {/* Retired: isLoading passed to Button injected a duplicate spinner alongside ShoppingCart and lacked min-width causing text collapse */}
          {/* <Button
            variant="gradient"
            size="sm"
            onClick={() => onAddToCart(product)}
            disabled={!isInStock || isAddingToCart}
            isLoading={isAddingToCart}
            className="rounded-xl text-xs px-3"
          >
            <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
            Add to Cart
          </Button> */}
          {/* Replacement below: Fixed min-width, in-flight guard, and stable text/spinner rendering */}
          <Button
            variant="gradient"
            size="sm"
            onClick={() => {
              if (isAddingToCart) return;
              onAddToCart(product);
            }}
            disabled={!isInStock || isAddingToCart}
            className="rounded-xl text-xs px-3 min-w-[110px] shrink-0"
          >
            {isAddingToCart ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin shrink-0" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <ShoppingCart className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                <span>Add to Cart</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

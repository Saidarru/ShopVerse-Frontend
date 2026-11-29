import { Link } from 'react-router-dom';
import { ShoppingCart, ExternalLink, PackageCheck, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProductResponse } from '@/features/catalog/types/catalogTypes';
import {
  formatProductPrice,
  getCategorySvgPlaceholder,
} from '@/features/catalog/utils/productImageResolver';
import { ROUTES } from '@/routes';

interface QuickViewModalProps {
  product: ProductResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (product: ProductResponse) => void;
  isAddingToCart?: boolean;
}

export function QuickViewModal({
  product,
  isOpen,
  onClose,
  onAddToCart,
  isAddingToCart = false,
}: QuickViewModalProps) {
  if (!product) return null;

  const isInStock = product.status === 'ACTIVE' && product.stockQuantity > 0;
  const detailPath = ROUTES.CATALOG.PRODUCT_DETAIL.replace(':id', String(product.id));

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[700px] overflow-hidden p-0 gap-0">
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Product Category Visual */}
          <div className="relative aspect-square md:aspect-auto md:h-full bg-muted/40 overflow-hidden flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-border">
            <img
              src={getCategorySvgPlaceholder(product.category, product.name)}
              alt={product.name}
              className="h-full w-full max-h-64 object-contain"
            />
            {product.category && (
              <Badge
                variant="secondary"
                className="absolute top-4 left-4 text-[11px] font-semibold"
              >
                {product.category}
              </Badge>
            )}
          </div>

          {/* Right: Live Product Details */}
          <div className="p-6 md:p-8 flex flex-col justify-between space-y-6">
            <DialogHeader className="text-left space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  SKU: {product.sku}
                </span>
                {isInStock ? (
                  <Badge variant="success" className="text-[11px] gap-1">
                    <PackageCheck className="h-3 w-3" />
                    In Stock ({product.stockQuantity})
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="text-[11px] gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {product.status !== 'ACTIVE' ? 'Unavailable' : 'Out of Stock'}
                  </Badge>
                )}
              </div>

              <DialogTitle className="text-xl md:text-2xl font-bold leading-tight">
                {product.name}
              </DialogTitle>

              <DialogDescription className="text-sm leading-relaxed text-muted-foreground pt-1">
                {product.description || 'No product description provided.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="border-t border-border pt-4 flex items-baseline justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Price
                </span>
                <span className="text-2xl font-extrabold text-foreground">
                  {formatProductPrice(product.price)}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                <Button
                  variant="gradient"
                  className="w-full"
                  disabled={!isInStock || isAddingToCart}
                  isLoading={isAddingToCart}
                  onClick={() => onAddToCart(product)}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  {isInStock ? 'Add to Cart' : 'Currently Unavailable'}
                </Button>

                <Button variant="outline" className="w-full" asChild onClick={onClose}>
                  <Link to={detailPath}>
                    <span>View Full Details</span>
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

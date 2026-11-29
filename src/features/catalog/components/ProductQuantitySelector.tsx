import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ProductQuantitySelectorProps {
  quantity: number;
  max: number;
  min?: number;
  onChange: (quantity: number) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * ProductQuantitySelector Component
 * Accessible counter control bounded strictly by physical available inventory.
 *
 * Invariants:
 * - Minimum quantity is 1.
 * - Maximum quantity cannot exceed backend stockQuantity.
 * - Entirely disabled if stockQuantity is 0 or component is marked disabled.
 */
export const ProductQuantitySelector: React.FC<ProductQuantitySelectorProps> = ({
  quantity,
  max,
  min = 1,
  onChange,
  disabled = false,
  className = '',
}) => {
  const isOutOfStock = max <= 0;
  const isMin = quantity <= min;
  const isMax = quantity >= max;
  const effectiveDisabled = disabled || isOutOfStock;

  const handleDecrement = () => {
    if (!effectiveDisabled && !isMin) {
      onChange(quantity - 1);
    }
  };

  const handleIncrement = () => {
    if (!effectiveDisabled && !isMax) {
      onChange(quantity + 1);
    }
  };

  return (
    // Added select-none to quantity wrapper to prevent accidental text highlight during rapid clicking
    // <div className={`inline-flex items-center rounded-xl border border-border bg-card p-1 shadow-sm ${className}`}>
    <div className={`inline-flex items-center rounded-xl border border-border bg-card p-1 shadow-sm select-none ${className}`}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleDecrement}
        disabled={effectiveDisabled || isMin}
        className="h-8 w-8 p-0 text-foreground hover:bg-muted focus-visible:ring-1 focus-visible:ring-primary select-none"
        aria-label="Decrease quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>

      <span
        className="min-w-[40px] text-center text-sm font-bold text-foreground select-none"
        aria-live="polite"
        aria-label={`Current quantity: ${quantity}`}
      >
        {isOutOfStock ? 0 : quantity}
      </span>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleIncrement}
        disabled={effectiveDisabled || isMax}
        className="h-8 w-8 p-0 text-foreground hover:bg-muted focus-visible:ring-1 focus-visible:ring-primary select-none"
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
};

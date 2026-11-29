import React from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { ProductSortOption } from '../types/catalogTypes';

export interface CatalogSortSelectProps {
  value: string;
  onChange: (sort: ProductSortOption) => void;
  className?: string;
}

/**
 * Backend ALLOWED_SORT_PROPERTIES Whitelist Options
 * Strictly excludes unwhitelisted fields like rating, popularity, or discounts.
 */
export const SORT_OPTIONS: { label: string; value: ProductSortOption }[] = [
  { label: 'Newest Arrivals', value: 'createdAt,desc' },
  { label: 'Price: Low to High', value: 'price,asc' },
  { label: 'Price: High to Low', value: 'price,desc' },
  { label: 'Name: A to Z', value: 'name,asc' },
  { label: 'Stock Quantity', value: 'stockQuantity,desc' },
];

/**
 * CatalogSortSelect Component
 * Dropdown allowing customers to sort the catalog.
 * Bound strictly to backend ALLOWED_SORT_PROPERTIES.
 */
export const CatalogSortSelect: React.FC<CatalogSortSelectProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <label htmlFor="catalog-sort-select" className="sr-only">
        Sort Products
      </label>
      <div className="pointer-events-none absolute left-3 flex items-center text-muted-foreground">
        <ArrowUpDown className="h-3.5 w-3.5" />
      </div>
      <select
        id="catalog-sort-select"
        value={value}
        onChange={(e) => onChange(e.target.value as ProductSortOption)}
        className="h-9 w-full appearance-none rounded-xl border border-input bg-card pl-8 pr-8 text-xs font-semibold text-foreground shadow-sm transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer sm:w-auto"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

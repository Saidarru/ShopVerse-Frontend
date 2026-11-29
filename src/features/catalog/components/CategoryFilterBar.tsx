import React from 'react';
import { getCategoryTheme } from '../utils/productImageResolver';

export interface CategoryFilterBarProps {
  activeCategory?: string;
  categories: string[];
  onSelectCategory: (category: string) => void;
  className?: string;
}

/**
 * CategoryFilterBar Component
 * Renders dynamic horizontal category filter pills.
 *
 * Invariant: Does not invent a closed category list; takes categories dynamically
 * from current catalog responses while providing seamless All Products selection.
 */
export const CategoryFilterBar: React.FC<CategoryFilterBarProps> = ({
  activeCategory = '',
  categories,
  onSelectCategory,
  className = '',
}) => {
  // Normalize comparison (case-insensitive)
  const normalizedActive = activeCategory.trim().toLowerCase();

  return (
    <nav
      className={`flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none ${className}`}
      aria-label="Filter products by category"
    >
      {/* 1. All Products Filter Pill */}
      <button
        type="button"
        onClick={() => onSelectCategory('')}
        aria-pressed={normalizedActive === ''}
        className={`inline-flex shrink-0 items-center justify-center rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          normalizedActive === ''
            ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
            : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        All Products
      </button>

      {/* 2. Dynamic Categories */}
      {categories.map((cat) => {
        const theme = getCategoryTheme(cat);
        const isSelected = normalizedActive === cat.trim().toLowerCase();

        return (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            aria-pressed={isSelected}
            className={`inline-flex shrink-0 items-center justify-center rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSelected
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            {theme.label}
          </button>
        );
      })}
    </nav>
  );
};

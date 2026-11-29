import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface CatalogPaginationProps {
  page: number; // 0-based
  totalPages: number;
  totalElements: number;
  pageSize: number;
  isFirst: boolean;
  isLast: boolean;
  onPageChange: (page: number) => void;
  className?: string;
}

/**
 * CatalogPagination Component
 * Accessible pagination navigation with item range summary and boundary checks.
 */
export const CatalogPagination: React.FC<CatalogPaginationProps> = ({
  page,
  totalPages,
  totalElements,
  pageSize,
  isFirst,
  isLast,
  onPageChange,
  className = '',
}) => {
  if (totalPages <= 1 && totalElements <= pageSize) {
    return null;
  }

  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem = Math.min((page + 1) * pageSize, totalElements);

  // Generate bounded visible page numbers (e.g. max 5 buttons)
  const maxButtons = 5;
  let startPage = Math.max(0, page - Math.floor(maxButtons / 2));
  let endPage = startPage + maxButtons - 1;

  if (endPage >= totalPages) {
    endPage = totalPages - 1;
    startPage = Math.max(0, endPage - maxButtons + 1);
  }

  const pageNumbers = [];
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  return (
    <nav
      className={`flex flex-col sm:flex-row items-center justify-between gap-4 py-6 border-t border-border/50 text-xs text-muted-foreground ${className}`}
      aria-label="Catalog pagination navigation"
    >
      {/* 1. Item Count Summary */}
      <div>
        <span>
          Showing <strong className="text-foreground">{startItem}</strong>–
          <strong className="text-foreground">{endItem}</strong> of{' '}
          <strong className="text-foreground">{totalElements}</strong> products
        </span>
      </div>

      {/* 2. Page Controls */}
      <div className="flex items-center gap-1">
        {/* Previous Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={isFirst || page <= 0}
          className="h-8 px-2.5 gap-1 text-xs"
          aria-label="Go to previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </Button>

        {/* Page Buttons */}
        {pageNumbers.map((p) => {
          const isCurrent = p === page;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isCurrent
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground hover:bg-muted'
              }`}
            >
              {p + 1}
            </button>
          );
        })}

        {/* Next Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={isLast || page >= totalPages - 1}
          className="h-8 px-2.5 gap-1 text-xs"
          aria-label="Go to next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </nav>
  );
};

import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export interface AdminSelectOption {
  label: string;
  value: string;
}

export interface AdminFilterField {
  id: string;
  label: string;
  type: 'select' | 'date';
  value: string;
  onChange: (value: string) => void;
  options?: AdminSelectOption[];
  placeholder?: string;
}

export interface AdminFilterBarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  filters?: AdminFilterField[];
  sortValue?: string;
  onSortChange?: (value: string) => void;
  sortOptions?: AdminSelectOption[];
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  rightSlot?: React.ReactNode;
}

const SELECT_CLASS_NAME =
  'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors';

export const AdminFilterBar: React.FC<AdminFilterBarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  searchLabel = 'Search records',
  filters = [],
  sortValue,
  onSortChange,
  sortOptions = [],
  hasActiveFilters = false,
  onResetFilters,
  rightSlot,
}) => {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          {onSearchChange && (
            <div className="w-full sm:col-span-2 lg:w-72 space-y-1">
              <label
                htmlFor="admin-filter-search"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {searchLabel}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="admin-filter-search"
                  type="search"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="pl-9 border-slate-300 bg-white"
                />
              </div>
            </div>
          )}

          {filters.map((filter) => (
            <div key={filter.id} className="w-full lg:w-44 space-y-1">
              <label
                htmlFor={filter.id}
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {filter.label}
              </label>
              {filter.type === 'select' ? (
                <select
                  id={filter.id}
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  className={SELECT_CLASS_NAME}
                >
                  {(filter.options ?? []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={filter.id}
                  type="date"
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                  className={SELECT_CLASS_NAME}
                />
              )}
            </div>
          ))}

          {onSortChange && sortOptions.length > 0 && (
            <div className="w-full lg:w-48 space-y-1">
              <label
                htmlFor="admin-filter-sort"
                className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Sort Order
              </label>
              <select
                id="admin-filter-sort"
                value={sortValue ?? ''}
                onChange={(e) => onSortChange(e.target.value)}
                className={SELECT_CLASS_NAME}
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasActiveFilters && onResetFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="h-10 bg-white"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Clear filters
            </Button>
          )}
        </div>

        {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
};

import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

export interface AdminColumn<T> {
  id: string;
  header: string;
  sortField?: string;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  renderCell: (row: T) => React.ReactNode;
}

export interface AdminPaginationMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface AdminDataTableProps<T> {
  caption: string;
  columns: AdminColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  pagination?: AdminPaginationMeta;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  sort?: string;
  onSortChange?: (nextSort: string) => void;
}

export function AdminDataTable<T>({
  caption,
  columns,
  rows,
  getRowKey,
  isLoading,
  isFetching = false,
  isError,
  errorMessage = 'Failed to load operational records.',
  onRetry,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search query or filter selections.',
  emptyAction,
  pagination,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
}: AdminDataTableProps<T>) {
  const [sortField, sortDirection] = (sort || '').split(',');

  const handleToggleSort = (field: string) => {
    if (!onSortChange) return;
    if (sortField === field) {
      const nextDir = sortDirection?.toLowerCase() === 'asc' ? 'desc' : 'asc';
      onSortChange(`${field},${nextDir}`);
    } else {
      onSortChange(`${field},desc`);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-slate-50/70">
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="divide-y divide-border p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="grid grid-cols-4 gap-4 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2 justify-self-end" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-300 bg-rose-50/70 p-8 text-center shadow-sm"
      >
        <AlertTriangle className="mx-auto h-9 w-9 text-rose-700" />
        <h3 className="mt-3 text-base font-semibold text-foreground">Unable to load table data</h3>
        <p className="mt-1 text-sm text-rose-900 max-w-lg mx-auto">{errorMessage}</p>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-4 bg-white">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry query
          </Button>
        )}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center shadow-sm">
        <Inbox className="mx-auto h-10 w-10 text-muted-foreground" />
        <h3 className="mt-3 text-base font-semibold text-foreground">{emptyTitle}</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">{emptyDescription}</p>
        {emptyAction && <div className="mt-4 flex justify-center">{emptyAction}</div>}
      </div>
    );
  }

  const startItem = pagination ? pagination.page * pagination.size + 1 : 1;
  const endItem = pagination
    ? Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)
    : rows.length;

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              {columns.map((column) => {
                const isSorted = Boolean(column.sortField && sortField === column.sortField);
                const ariaSort: React.AriaAttributes['aria-sort'] = isSorted
                  ? sortDirection?.toLowerCase() === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : undefined;

                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      'px-4 py-3 whitespace-nowrap',
                      column.align === 'right' && 'text-right',
                      column.align === 'center' && 'text-center',
                      column.headerClassName
                    )}
                  >
                    {column.sortField && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => handleToggleSort(column.sortField!)}
                        className={cn(
                          'inline-flex items-center gap-1 hover:text-foreground focus-visible:outline-none focus-visible:underline',
                          column.align === 'right' && 'ml-auto'
                        )}
                      >
                        <span>{column.header}</span>
                        {isSorted ? (
                          sortDirection?.toLowerCase() === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-primary" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-primary" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className={cn('divide-y divide-border', isFetching && 'opacity-70 transition-opacity')}>
            {rows.map((row) => (
              <tr key={getRowKey(row)} className="hover:bg-slate-50/80 transition-colors">
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn(
                      'px-4 py-3.5 align-middle text-foreground',
                      column.align === 'right' && 'text-right',
                      column.align === 'center' && 'text-center',
                      column.cellClassName
                    )}
                  >
                    {column.renderCell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col gap-3 border-t border-border bg-slate-50/60 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div>
            Showing <span className="font-semibold text-foreground">{startItem}</span>–
            <span className="font-semibold text-foreground">{endItem}</span> of{' '}
            <span className="font-semibold text-foreground">{pagination.totalElements}</span>{' '}
            {pagination.totalElements === 1 ? 'record' : 'records'}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onPageSizeChange && (
              <div className="flex items-center gap-1.5">
                <label htmlFor="admin-table-page-size" className="text-xs text-muted-foreground">
                  Rows
                </label>
                <select
                  id="admin-table-page-size"
                  value={pagination.size}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-foreground"
                >
                  {[10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {onPageChange && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 bg-white"
                  onClick={() => onPageChange(Math.max(0, pagination.page - 1))}
                  disabled={pagination.first ?? pagination.page <= 0}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <span className="px-2 font-medium text-foreground">
                  Page {pagination.page + 1} of {Math.max(1, pagination.totalPages)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 bg-white"
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={
                    pagination.last ?? pagination.page + 1 >= Math.max(1, pagination.totalPages)
                  }
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ShieldBan, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserResponse, UserRole, UserStatus } from '@/features/auth/types/authTypes';
import { useAuth } from '@/hooks/useAuth';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminCreateUserDialog } from '@/features/admin/components/AdminCreateUserDialog';
import { AdminDataTable, type AdminColumn } from '@/features/admin/components/AdminDataTable';
import { AdminFilterBar, type AdminFilterField } from '@/features/admin/components/AdminFilterBar';
import { AdminKpiStrip, type AdminKpiItem } from '@/features/admin/components/AdminKpiStrip';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminUpdateUserStatus,
  useAdminUserMetrics,
  useAdminUsersList,
} from '@/features/admin/hooks/useAdminUsers';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatAdminCount, formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTE_BUILDERS } from '@/routes';

const ROLE_OPTIONS = [
  { label: 'All Roles', value: '' },
  { label: 'USER', value: 'USER' },
  { label: 'ADMIN', value: 'ADMIN' },
  { label: 'SUPPORT', value: 'SUPPORT' },
];

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'INACTIVE', value: 'INACTIVE' },
  { label: 'SUSPENDED', value: 'SUSPENDED' },
  { label: 'DEACTIVATED', value: 'DEACTIVATED' },
  { label: 'DELETED', value: 'DELETED' },
];

const SORT_OPTIONS = [
  { label: 'Newest First', value: 'createdAt,desc' },
  { label: 'Oldest First', value: 'createdAt,asc' },
  { label: 'Name (A–Z)', value: 'name,asc' },
  { label: 'Email (A–Z)', value: 'email,asc' },
  { label: 'Recently Updated', value: 'updatedAt,desc' },
];

interface QuickStatusIntent {
  user: UserResponse;
  nextStatus: UserStatus;
}

export const AdminUsersPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user: currentUser } = useAuth();

  const initialRole = searchParams.get('role');
  const initialStatus = searchParams.get('status');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [role, setRole] = useState<UserRole | ''>(
    initialRole === 'USER' || initialRole === 'ADMIN'
      ? initialRole
      : ''
  );
  const [status, setStatus] = useState<UserStatus | ''>(
    initialStatus === 'ACTIVE' ||
      initialStatus === 'INACTIVE' ||
      initialStatus === 'SUSPENDED' ||
      initialStatus === 'DEACTIVATED' ||
      initialStatus === 'DELETED'
      ? initialStatus
      : ''
  );
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [statusIntent, setStatusIntent] = useState<QuickStatusIntent | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const usersQuery = useAdminUsersList({
    q: search,
    role,
    status,
    sort,
    page,
    size,
  });

  const metricsQuery = useAdminUserMetrics();
  const updateStatusMutation = useAdminUpdateUserStatus(statusIntent?.user.id ?? '');

  const kpiItems: AdminKpiItem[] = useMemo(() => {
    const m = metricsQuery.data;
    if (!m) return [];
    const restrictedCount = m.suspendedUsers + m.deactivatedUsers + m.deletedUsers;
    return [
      {
        id: 'total-users',
        label: 'Total Accounts',
        value: formatAdminCount(m.totalUsers),
        helper: `${formatAdminCount(m.customerUsers)} customers · ${formatAdminCount(m.adminUsers)} admins`,
        tone: 'indigo',
      },
      {
        id: 'active-users',
        label: 'Active Users',
        value: formatAdminCount(m.activeUsers),
        helper: `${formatAdminCount(m.inactiveUsers)} inactive`,
        tone: 'success',
      },
      {
        id: 'restricted-users',
        label: 'Suspended / Deactivated',
        value: formatAdminCount(restrictedCount),
        helper: `${formatAdminCount(m.suspendedUsers)} suspended · ${formatAdminCount(m.deletedUsers)} deleted`,
        tone: restrictedCount > 0 ? 'warning' : 'default',
      },
      {
        id: 'admin-users',
        label: 'Administrators',
        value: formatAdminCount(m.adminUsers),
        helper: 'Last active admin guard enforced',
        tone: 'default',
      },
    ];
  }, [metricsQuery.data]);

  const filterFields: AdminFilterField[] = [
    {
      id: 'admin-users-role-filter',
      label: 'Role',
      type: 'select',
      value: role,
      onChange: (val) => {
        setRole(val as UserRole | '');
        setPage(0);
      },
      options: ROLE_OPTIONS,
    },
    {
      id: 'admin-users-status-filter',
      label: 'Status',
      type: 'select',
      value: status,
      onChange: (val) => {
        setStatus(val as UserStatus | '');
        setPage(0);
      },
      options: STATUS_OPTIONS,
    },
  ];

  const hasActiveFilters = search.trim().length > 0 || role !== '' || status !== '';

  const resetFilters = () => {
    setSearch('');
    setRole('');
    setStatus('');
    setSort('createdAt,desc');
    setPage(0);
  };

  const columns: AdminColumn<UserResponse>[] = [
    {
      id: 'user',
      header: 'User',
      sortField: 'name',
      renderCell: (row) => {
        const isSelf = currentUser?.id === row.id;
        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Link
                to={ADMIN_ROUTE_BUILDERS.userDetail(row.id)}
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {row.name}
              </Link>
              {isSelf && (
                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-indigo-800">
                  You
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground font-mono">ID #{row.id}</p>
          </div>
        );
      },
    },
    {
      id: 'contact',
      header: 'Email & Phone',
      sortField: 'email',
      renderCell: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">{row.email}</p>
          <p className="text-xs text-muted-foreground">{row.phone || '—'}</p>
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      sortField: 'role',
      renderCell: (row) => <AdminStatusBadge domain="userRole" value={row.role} />,
    },
    {
      id: 'status',
      header: 'Status',
      sortField: 'status',
      renderCell: (row) => <AdminStatusBadge domain="userStatus" value={row.status} />,
    },
    {
      id: 'createdAt',
      header: 'Created',
      sortField: 'createdAt',
      renderCell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      renderCell: (row) => {
        const isSelf = currentUser?.id === row.id;
        const canSuspend = row.status === 'ACTIVE' && !isSelf;
        const canActivate = row.status !== 'ACTIVE' && row.status !== 'DELETED';

        return (
          <div className="inline-flex items-center justify-end gap-2">
            {canSuspend && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 bg-white text-amber-900 border-amber-300 hover:bg-amber-50"
                onClick={() => {
                  setDialogError(null);
                  setStatusIntent({ user: row, nextStatus: 'SUSPENDED' });
                }}
              >
                <ShieldBan className="mr-1 h-3.5 w-3.5" />
                Suspend
              </Button>
            )}
            {canActivate && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50"
                onClick={() => {
                  setDialogError(null);
                  setStatusIntent({ user: row, nextStatus: 'ACTIVE' });
                }}
              >
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                Activate
              </Button>
            )}
            <Link
              to={ADMIN_ROUTE_BUILDERS.userDetail(row.id)}
              className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-foreground hover:bg-slate-100 transition-colors"
            >
              Manage
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>
        );
      },
    },
  ];

  const handleConfirmQuickStatus = async (reason: string) => {
    if (!statusIntent) return;
    setDialogError(null);
    try {
      await updateStatusMutation.mutateAsync({
        status: statusIntent.nextStatus,
        reason: reason || undefined,
      });
      setStatusIntent(null);
    } catch (err) {
      setDialogError(parseAdminError(err, 'Could not update account status.').message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="User Directory & Governance"
        description="Search customer and admin accounts, inspect status, create customer accounts, and manage session revocations."
        badgeText="User Service"
        badgeVariant="secondary"
        actions={
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" />
            Create Customer
          </Button>
        }
      />

      <AdminKpiStrip
        items={kpiItems}
        isLoading={metricsQuery.isLoading}
        isError={metricsQuery.isError}
        errorLabel="User metrics are temporarily unavailable."
        onRetry={() => metricsQuery.refetch()}
      />

      <AdminFilterBar
        searchLabel="Search Users"
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        searchPlaceholder="Search name, email, or phone..."
        filters={filterFields}
        sortValue={sort}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
        sortOptions={SORT_OPTIONS}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      />

      <AdminDataTable
        caption="Admin user directory"
        columns={columns}
        rows={usersQuery.data?.content ?? []}
        getRowKey={(row) => row.id}
        isLoading={usersQuery.isLoading}
        isFetching={usersQuery.isFetching}
        isError={usersQuery.isError}
        errorMessage={parseAdminError(usersQuery.error, 'Failed to fetch user directory.').message}
        onRetry={() => usersQuery.refetch()}
        emptyTitle="No user accounts match your filters"
        emptyDescription="Broaden your search text or reset role and lifecycle status filters."
        emptyAction={
          hasActiveFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : undefined
        }
        pagination={
          usersQuery.data
            ? {
                page: usersQuery.data.page,
                size: usersQuery.data.size,
                totalElements: usersQuery.data.totalElements,
                totalPages: usersQuery.data.totalPages,
                first: usersQuery.data.first,
                last: usersQuery.data.last,
              }
            : undefined
        }
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
        sort={sort}
        onSortChange={(nextSort) => {
          setSort(nextSort);
          setPage(0);
        }}
      />

      <AdminCreateUserDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCreated={(userId) => navigate(ADMIN_ROUTE_BUILDERS.userDetail(userId))}
      />

      <AdminConfirmDialog
        open={Boolean(statusIntent)}
        onOpenChange={(open) => {
          if (!open) {
            setStatusIntent(null);
            setDialogError(null);
          }
        }}
        title={
          statusIntent?.nextStatus === 'SUSPENDED'
            ? `Suspend ${statusIntent.user.name}?`
            : `Activate ${statusIntent?.user.name ?? 'account'}?`
        }
        description={
          statusIntent?.nextStatus === 'SUSPENDED'
            ? `Account ${statusIntent.user.email} will be placed into SUSPENDED state and lose API access.`
            : `Restore ${statusIntent?.user.email ?? 'this user'} to ACTIVE operational access.`
        }
        impactWarning={
          statusIntent?.nextStatus === 'SUSPENDED'
            ? 'Moving an account away from ACTIVE immediately revokes all active refresh tokens. Self-suspension and suspending the last active ADMIN are rejected by the server.'
            : undefined
        }
        confirmLabel={
          statusIntent?.nextStatus === 'SUSPENDED' ? 'Confirm Suspension' : 'Confirm Activation'
        }
        confirmVariant={statusIntent?.nextStatus === 'SUSPENDED' ? 'destructive' : 'default'}
        isPending={updateStatusMutation.isPending}
        errorMessage={dialogError}
        reasonConfig={{
          label: 'Audit Reason (optional)',
          placeholder: 'Document reason for account status change...',
          required: false,
          maxLength: 500,
        }}
        onConfirm={handleConfirmQuickStatus}
      />
    </div>
  );
};

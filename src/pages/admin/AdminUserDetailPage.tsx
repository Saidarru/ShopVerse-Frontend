import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import type { UserStatus } from '@/features/auth/types/authTypes';
import { useAuth } from '@/hooks/useAuth';
import { AdminAuditEventList } from '@/features/admin/components/AdminAuditEventList';
import { AdminConfirmDialog } from '@/features/admin/components/AdminConfirmDialog';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminStatusBadge } from '@/features/admin/components/AdminStatusBadge';
import {
  useAdminRevokeUserSessions,
  useAdminUpdateUserProfile,
  useAdminUpdateUserStatus,
  useAdminUserAuditLogs,
  useAdminUserDetail,
} from '@/features/admin/hooks/useAdminUsers';
import {
  adminEditUserProfileSchema,
  type AdminEditUserProfileFormValues,
} from '@/features/admin/schemas/adminUserSchemas';
import type { UserSessionRevocationResponse } from '@/features/admin/types/adminUserTypes';
import { parseAdminError } from '@/features/admin/utils/adminErrorParser';
import { formatDateTime } from '@/features/admin/utils/adminFormatters';
import { ADMIN_ROUTES } from '@/routes';

const STATUS_ACTIONS: Array<{
  target: UserStatus;
  label: string;
  description: string;
  destructive?: boolean;
}> = [
  {
    target: 'ACTIVE',
    label: 'Activate Account',
    description: 'Restore full login and checkout eligibility.',
  },
  {
    target: 'INACTIVE',
    label: 'Mark Inactive',
    description: 'Set account dormant and revoke active refresh sessions.',
  },
  {
    target: 'SUSPENDED',
    label: 'Suspend Account',
    description: 'Temporarily block login and revoke all refresh sessions.',
    destructive: true,
  },
  {
    target: 'DEACTIVATED',
    label: 'Deactivate Account',
    description: 'Disable customer access while retaining historical order records.',
    destructive: true,
  },
  {
    target: 'DELETED',
    label: 'Soft Delete Account',
    description: 'Mark account as DELETED and terminate all refresh sessions.',
    destructive: true,
  },
];

export const AdminUserDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();

  const userQuery = useAdminUserDetail(id);
  const auditLogsQuery = useAdminUserAuditLogs(
    { q: id ? String(id) : undefined, size: 10 },
    Boolean(id)
  );
  const updateProfile = useAdminUpdateUserProfile(id ?? '');
  const updateStatus = useAdminUpdateUserStatus(id ?? '');
  const revokeSessions = useAdminRevokeUserSessions(id ?? '');

  const [profileServerError, setProfileServerError] = useState<string | null>(null);
  const [pendingStatusTarget, setPendingStatusTarget] = useState<UserStatus | null>(null);
  const [isRevokeDialogOpen, setIsRevokeDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [lastRevocationResult, setLastRevocationResult] =
    useState<UserSessionRevocationResponse | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<AdminEditUserProfileFormValues>({
    resolver: zodResolver(adminEditUserProfileSchema),
    defaultValues: { name: '', phone: '' },
  });

  const targetUser = userQuery.data;
  const isSelf = Boolean(targetUser && currentUser && targetUser.id === currentUser.id);
  const isDeleted = targetUser?.status === 'DELETED';

  useEffect(() => {
    if (targetUser) {
      reset({
        name: targetUser.name ?? '',
        phone: targetUser.phone ?? '',
      });
      setProfileServerError(null);
    }
  }, [targetUser, reset]);

  const onSaveProfile = async (values: AdminEditUserProfileFormValues) => {
    setProfileServerError(null);
    try {
      await updateProfile.mutateAsync({
        name: values.name,
        phone: values.phone,
      });
    } catch (err) {
      const parsed = parseAdminError(err, 'Could not update profile fields.');
      setProfileServerError(parsed.message);
      for (const [field, msg] of Object.entries(parsed.fieldErrors)) {
        if (field === 'name' || field === 'phone') {
          setError(field, { type: 'server', message: msg });
        }
      }
    }
  };

  const handleConfirmStatusChange = async (reason: string) => {
    if (!pendingStatusTarget) return;
    setDialogError(null);
    try {
      await updateStatus.mutateAsync({
        status: pendingStatusTarget,
        reason: reason || undefined,
      });
      setPendingStatusTarget(null);
    } catch (err) {
      setDialogError(parseAdminError(err, 'Status change failed.').message);
    }
  };

  const handleConfirmRevokeSessions = async (reason: string) => {
    setDialogError(null);
    try {
      const result = await revokeSessions.mutateAsync({
        reason: reason || undefined,
      });
      setLastRevocationResult(result);
      setIsRevokeDialogOpen(false);
    } catch (err) {
      setDialogError(parseAdminError(err, 'Session revocation failed.').message);
    }
  };

  if (userQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (userQuery.isError || !targetUser) {
    const parsed = parseAdminError(userQuery.error, 'Could not load user dossier.');
    return (
      <div className="space-y-4">
        <Link
          to={ADMIN_ROUTES.USERS}
          className="inline-flex items-center text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to User Directory
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-6 text-rose-900 space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5" />
            <span>{parsed.isNotFound ? `User #${id} not found` : 'Unable to load user'}</span>
          </div>
          <p className="text-sm">{parsed.message}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => userQuery.refetch()} className="bg-white">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to={ADMIN_ROUTES.USERS}
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to User Directory
        </Link>
      </div>

      <AdminPageHeader
        title={`User Dossier: ${targetUser.name}`}
        description={`Account ID #${targetUser.id} · ${targetUser.email}`}
        badgeText={isSelf ? 'Current Admin Session' : `Role: ${targetUser.role}`}
        badgeVariant={isSelf ? 'gradient' : 'secondary'}
        actions={
          <Button
            type="button"
            variant="outline"
            className="bg-white text-amber-900 border-amber-300 hover:bg-amber-50"
            onClick={() => {
              setDialogError(null);
              setIsRevokeDialogOpen(true);
            }}
          >
            <KeyRound className="mr-1.5 h-4 w-4" />
            Revoke Active Sessions
          </Button>
        }
      />

      {lastRevocationResult && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          <strong>Sessions revoked:</strong> {lastRevocationResult.revokedTokenCount} token
          {lastRevocationResult.revokedTokenCount === 1 ? '' : 's'} invalidated for User #
          {lastRevocationResult.userId}. {lastRevocationResult.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserCog className="h-4 w-4 text-primary" />
              Identity & Editable Profile
            </CardTitle>
            <CardDescription>
              Email and role assignments cannot be modified from the console. Name and phone map to
              User Service profile updates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-slate-50/80 p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground block">Account Status</span>
                <div className="mt-1">
                  <AdminStatusBadge domain="userStatus" value={targetUser.status} />
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block">Platform Role</span>
                <div className="mt-1">
                  <AdminStatusBadge domain="userRole" value={targetUser.role} />
                </div>
              </div>
              <div>
                <span className="text-muted-foreground block">Last Modified By</span>
                <span className="font-mono text-foreground">{targetUser.modifiedBy || 'SYSTEM'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Updated</span>
                <span className="text-foreground">{formatDateTime(targetUser.updatedAt)}</span>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground block">Created</span>
                <span className="text-foreground">{formatDateTime(targetUser.createdAt)}</span>
              </div>
            </div>

            {isDeleted && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                This account is <strong>DELETED</strong>. Reactivate it to ACTIVE or INACTIVE before
                editing profile details.
              </div>
            )}

            <form onSubmit={handleSubmit(onSaveProfile)} noValidate className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="user-detail-email" className="text-xs font-semibold text-foreground">
                  Email (Immutable)
                </label>
                <Input
                  id="user-detail-email"
                  value={targetUser.email}
                  readOnly
                  disabled
                  className="bg-slate-100 border-slate-300"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="user-detail-name" className="text-xs font-semibold text-foreground">
                  Full Name
                </label>
                <Input
                  id="user-detail-name"
                  disabled={isDeleted || updateProfile.isPending}
                  error={errors.name?.message}
                  className="border-slate-300 bg-white"
                  {...register('name')}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="user-detail-phone" className="text-xs font-semibold text-foreground">
                  Phone Number
                </label>
                <Input
                  id="user-detail-phone"
                  disabled={isDeleted || updateProfile.isPending}
                  error={errors.phone?.message}
                  placeholder="Optional phone (+1555...)"
                  className="border-slate-300 bg-white"
                  {...register('phone')}
                />
              </div>

              {profileServerError && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {profileServerError}
                </p>
              )}

              <Button
                type="submit"
                disabled={isDeleted || !isDirty || updateProfile.isPending}
                className="w-full"
              >
                {updateProfile.isPending ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-4 w-4" />
                )}
                Save Profile Changes
              </Button>
            </form>

            <p className="text-[11px] text-muted-foreground border-t border-border pt-3">
              Security isolation: customer saved addresses and credential hashes are excluded from
              admin user inspection responses.
            </p>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="h-4 w-4 text-primary" />
                Lifecycle Status Governance
              </CardTitle>
              <CardDescription>
                Every status transition records an audit entry. Moving away from ACTIVE immediately
                revokes active refresh tokens.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {isSelf && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                  <strong>Self-protection active:</strong> You cannot deactivate, suspend, or soft
                  delete your own active administrator session.
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {STATUS_ACTIONS.filter((action) => action.target !== targetUser.status).map(
                  (action) => {
                    const blockedSelf = isSelf && action.target !== 'ACTIVE';
                    return (
                      <div
                        key={action.target}
                        className="flex flex-col justify-between rounded-lg border border-border p-3.5 bg-slate-50/50 gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {action.label}
                            </span>
                            <AdminStatusBadge domain="userStatus" value={action.target} />
                          </div>
                          <p className="text-xs text-muted-foreground">{action.description}</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={action.destructive ? 'destructive' : 'outline'}
                          className={!action.destructive ? 'bg-white' : undefined}
                          disabled={blockedSelf}
                          onClick={() => {
                            setDialogError(null);
                            setPendingStatusTarget(action.target);
                          }}
                        >
                          {blockedSelf ? 'Blocked (Self-Account)' : `Set ${action.target}`}
                        </Button>
                      </div>
                    );
                  }
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Recent Account Audit Events</CardTitle>
                <CardDescription>
                  Filtered User Service audit trail matching resource #{targetUser.id}.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-white"
                onClick={() => auditLogsQuery.refetch()}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <AdminAuditEventList
                events={auditLogsQuery.data?.content ?? []}
                isLoading={auditLogsQuery.isLoading}
                isError={auditLogsQuery.isError}
                errorMessage={
                  parseAdminError(auditLogsQuery.error, 'Could not load user audit events.').message
                }
                onRetry={() => auditLogsQuery.refetch()}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <AdminConfirmDialog
        open={Boolean(pendingStatusTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingStatusTarget(null);
            setDialogError(null);
          }
        }}
        title={`Change status to ${pendingStatusTarget ?? ''}?`}
        description={`Transition ${targetUser.email} from ${targetUser.status} to ${pendingStatusTarget ?? ''}.`}
        impactWarning={
          pendingStatusTarget && pendingStatusTarget !== 'ACTIVE'
            ? 'All active refresh tokens will be revoked immediately. If this user is the last active ADMIN, the server will reject this action with a conflict error.'
            : undefined
        }
        confirmLabel={`Confirm ${pendingStatusTarget ?? 'Update'}`}
        confirmVariant={pendingStatusTarget && pendingStatusTarget !== 'ACTIVE' ? 'destructive' : 'default'}
        isPending={updateStatus.isPending}
        errorMessage={dialogError}
        reasonConfig={{
          label: 'Audit Reason (optional)',
          placeholder: 'Explain why this lifecycle transition is being executed...',
          required: false,
          maxLength: 500,
        }}
        onConfirm={handleConfirmStatusChange}
      />

      <AdminConfirmDialog
        open={isRevokeDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsRevokeDialogOpen(false);
            setDialogError(null);
          }
        }}
        title="Revoke All Active Refresh Sessions?"
        description={`Force-invalidate all refresh tokens issued to ${targetUser.email} across every device.`}
        impactWarning="The user will need to authenticate again once any short-lived access token expires."
        confirmLabel="Revoke Sessions"
        confirmVariant="destructive"
        isPending={revokeSessions.isPending}
        errorMessage={dialogError}
        reasonConfig={{
          label: 'Revocation Reason (optional)',
          placeholder: 'Security review, suspected compromise, or support request...',
          required: false,
          maxLength: 500,
        }}
        onConfirm={handleConfirmRevokeSessions}
      />
    </div>
  );
};

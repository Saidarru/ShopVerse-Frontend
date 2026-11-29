import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Hash,
  Laptop,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Shield,
  ShieldAlert,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProfileEditForm } from '@/features/auth/components/ProfileEditForm';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

export function ProfilePage() {
  const { user, isAdmin, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutMode, setLogoutMode] = useState<'single' | 'all'>('single');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) {
    return null;
  }

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      if (logoutMode === 'all') {
        await logoutAll();
        toast.success('Successfully signed out of all devices');
      } else {
        await logout();
        toast.success('Signed out successfully');
      }
      setLogoutDialogOpen(false);
      navigate(ROUTES.HOME);
    } catch {
      toast.warning(
        logoutMode === 'all'
          ? 'Signed out locally. Server could not be reached to confirm remote session revocation. Please retry logout once connectivity is restored.'
          : 'Signed out locally. Server could not be reached to confirm session revocation. Please retry logout once connectivity is restored.'
      );
      setLogoutDialogOpen(false);
      navigate(ROUTES.HOME);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Format timestamps from backend ISO 8601 strings
  const formatDate = (isoString?: string): string => {
    if (!isoString) return 'Not available';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  // Avatar initials
  const initials = (() => {
    const parts = user.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return user.name.slice(0, 2).toUpperCase();
  })();

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Profile Header Hero Card */}
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-sm backdrop-blur-sm">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 h-48 w-48 rounded-full bg-brand-indigo/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-2xl font-bold text-white shadow-md">
            {initials}
          </div>

          <div className="space-y-1.5 text-center sm:text-left flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-bold text-foreground">
                {user.name}
              </h1>
              {isAdmin ? (
                <Badge variant="gradient" className="font-semibold">
                  Administrator
                </Badge>
              ) : (
                <Badge variant="secondary" className="font-semibold">
                  Verified Customer
                </Badge>
              )}
              <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                {user.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground flex items-center justify-center sm:justify-start gap-1.5">
              <Mail className="h-4 w-4" />
              <span>{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <Link to={ROUTES.ORDERS.LIST}>
                <Package className="h-3.5 w-3.5 mr-1.5 text-brand-violet" />
                <span>Order History</span>
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to={ROUTES.ACCOUNT.ADDRESSES}>
                <MapPin className="h-3.5 w-3.5 mr-1.5 text-brand-cyan" />
                <span>Saved Addresses</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Account Details & Metadata (Read-Only) */}
        <div className="md:col-span-1 space-y-6">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Shield className="h-4 w-4 text-brand-indigo" />
                <span>Account Overview</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Permanent account parameters managed by backend identity services.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Hash className="h-3.5 w-3.5 text-brand-cyan" />
                  Account ID
                </span>
                <p className="font-mono font-semibold text-foreground">
                  #{user.id}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Lock className="h-3.5 w-3.5 text-brand-violet" />
                  Email Address
                </span>
                <p className="font-semibold text-foreground truncate">
                  {user.email}
                </p>
                <p className="text-[10px] text-muted-foreground italic">
                  Primary identifier (cannot be changed)
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-brand-pink" />
                  Member Since
                </span>
                <p className="font-semibold text-foreground">
                  {formatDate(user.createdAt)}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  Last Updated
                </span>
                <p className="font-semibold text-foreground">
                  {formatDate(user.updatedAt)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Active Sessions & Security Actions */}
          <Card className="border-border/80 shadow-sm border-destructive/20 bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2 text-destructive">
                <ShieldAlert className="h-4 w-4" />
                <span>Sign Out All Devices</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Revoke all active refresh sessions across all browsers and devices for your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-muted-foreground leading-relaxed">
                If you suspect unauthorized access or signed in from a shared computer, signing out of all devices invalidates all server-side refresh tokens immediately.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setLogoutMode('all');
                    setLogoutDialogOpen(true);
                  }}
                  className="w-full text-xs font-semibold justify-center"
                >
                  <Laptop className="h-3.5 w-3.5 mr-1.5" />
                  <span>Sign Out All Devices</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setLogoutMode('single');
                    setLogoutDialogOpen(true);
                  }}
                  className="w-full text-xs font-semibold justify-center text-muted-foreground hover:text-destructive hover:border-destructive/40"
                >
                  <LogOut className="h-3.5 w-3.5 mr-1.5" />
                  <span>Sign Out This Device</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Edit Personal Information Form */}
        <div className="md:col-span-2">
          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <User className="h-5 w-5 text-brand-indigo" />
                <span>Edit Profile Details</span>
              </CardTitle>
              <CardDescription className="text-sm">
                Update your contact information. Ordinary customer accounts cannot modify security roles or account status.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileEditForm />
            </CardContent>
          </Card>
        </div>
      </div>

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        onConfirm={handleConfirmLogout}
        mode={logoutMode}
        isLoading={isLoggingOut}
      />
    </div>
  );
}

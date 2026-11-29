import { Link } from 'react-router-dom';
import {
  ChevronDown,
  Laptop,
  LogOut,
  MapPin,
  Package,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/hooks/useAuth';
import { getInitials, useLogoutAction } from '@/hooks/useLogoutAction';
import { ROUTES } from '@/routes';

export interface UserMenuProps {
  className?: string;
}

export function UserMenu({ className = '' }: UserMenuProps) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const {
    logoutDialogOpen,
    setLogoutDialogOpen,
    logoutMode,
    isLoggingOut,
    openLogoutDialog,
    handleConfirmLogout,
  } = useLogoutAction(ROUTES.HOME);

  // Unauthenticated State: Show Sign In & Register Buttons
  if (!isAuthenticated || !user) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          asChild
          className="rounded-xl border-border text-xs font-semibold"
        >
          <Link to={ROUTES.AUTH.LOGIN}>
            <UserIcon className="h-4 w-4 text-brand-indigo" />
            <span>Sign In</span>
          </Link>
        </Button>
        <Button
          type="button"
          variant="gradient"
          size="sm"
          asChild
          className="hidden sm:inline-flex rounded-xl text-xs font-semibold"
        >
          <Link to={ROUTES.AUTH.REGISTER}>
            <span>Register</span>
          </Link>
        </Button>
      </div>
    );
  }

  // Authenticated State: Dropdown Menu with Initials Avatar
  const initials = getInitials(user.name);

  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="User account menu"
            disabled={isLoggingOut}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-xs font-bold text-white shadow-sm">
              {initials}
            </div>
            <span className="hidden md:inline-block max-w-[120px] truncate text-xs font-semibold text-foreground">
              {user.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="space-y-1">
            <div className="font-semibold text-foreground truncate">
              {user.name}
            </div>
            <div className="text-xs text-muted-foreground font-normal truncate">
              {user.email}
            </div>
            <div className="pt-1">
              {isAdmin ? (
                <Badge variant="gradient" className="text-[10px] py-0 px-1.5">
                  Administrator
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                  Customer
                </Badge>
              )}
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <Link to={ROUTES.AUTH.PROFILE} className="flex items-center gap-2.5">
              <UserIcon className="h-4 w-4 text-brand-indigo" />
              <span>My Profile</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link to={ROUTES.ORDERS.LIST} className="flex items-center gap-2.5">
              <Package className="h-4 w-4 text-brand-violet" />
              <span>Order History</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link to={ROUTES.ACCOUNT.ADDRESSES} className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-brand-cyan" />
              <span>Saved Addresses</span>
            </Link>
          </DropdownMenuItem>

          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link
                to={ROUTES.ADMIN.DASHBOARD}
                className="flex items-center justify-between gap-2.5"
              >
                <span className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-brand-indigo" />
                  <span>Admin Console</span>
                </span>
                <span className="text-[10px] font-semibold text-brand-indigo">Open</span>
              </Link>
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => openLogoutDialog('single')}
            className="flex items-center gap-2.5 text-destructive focus:text-destructive cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => openLogoutDialog('all')}
            className="flex items-center gap-2.5 text-destructive focus:text-destructive cursor-pointer"
          >
            <Laptop className="h-4 w-4" />
            <span>Sign Out All Devices</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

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

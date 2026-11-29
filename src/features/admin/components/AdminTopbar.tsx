import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Laptop,
  LogOut,
  Menu,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getInitials, useLogoutAction } from '@/hooks/useLogoutAction';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { ROUTES } from '@/routes';
import { buildAdminBreadcrumbs } from './AdminNavigation';

export interface AdminTopbarProps {
  onOpenMobileMenu: () => void;
}

export const AdminTopbar: React.FC<AdminTopbarProps> = ({ onOpenMobileMenu }) => {
  const { user } = useAuth();
  const location = useLocation();
  const breadcrumbs = buildAdminBreadcrumbs(location.pathname);

  const {
    logoutDialogOpen,
    setLogoutDialogOpen,
    logoutMode,
    isLoggingOut,
    openLogoutDialog,
    handleConfirmLogout,
  } = useLogoutAction(ROUTES.HOME);

  const initials = getInitials(user?.name);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileMenu}
          aria-label="Open admin navigation"
          className="lg:hidden rounded-xl"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5 min-w-0">
                {index > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                {crumb.to ? (
                  <Link
                    to={crumb.to}
                    className="font-medium text-muted-foreground hover:text-foreground transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-foreground truncate" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex rounded-xl text-xs font-semibold gap-1.5"
        >
          <Link to={ROUTES.HOME}>
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Storefront</span>
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Operator account menu"
              disabled={isLoggingOut}
              className="flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full admin-accent-gradient text-xs font-bold text-white shadow-sm">
                {initials}
              </div>
              <div className="hidden md:flex flex-col items-start text-left max-w-[140px]">
                <span className="truncate text-xs font-semibold text-foreground w-full">
                  {user?.name || 'Administrator'}
                </span>
                <span className="truncate text-[11px] text-muted-foreground w-full">
                  ADMIN
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="space-y-1">
              <div className="font-semibold text-foreground truncate">
                {user?.name || 'Administrator'}
              </div>
              <div className="text-xs text-muted-foreground font-normal truncate">
                {user?.email || 'Verified operator session'}
              </div>
              <div className="pt-1">
                <Badge variant="gradient" className="text-[10px] py-0 px-1.5 gap-1">
                  <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Administrator</span>
                </Badge>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem asChild>
              <Link to={ROUTES.AUTH.PROFILE} className="flex items-center gap-2.5">
                <UserIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Operator Profile</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link to={ROUTES.HOME} className="flex items-center gap-2.5">
                <ExternalLink className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>Return to Storefront</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => openLogoutDialog('single')}
              className="flex items-center gap-2.5 text-destructive focus:text-destructive cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => openLogoutDialog('all')}
              className="flex items-center gap-2.5 text-destructive focus:text-destructive cursor-pointer"
            >
              <Laptop className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out All Devices</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        onConfirm={handleConfirmLogout}
        mode={logoutMode}
        isLoading={isLoggingOut}
      />
    </header>
  );
};

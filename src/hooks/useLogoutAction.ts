import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

export function getInitials(name?: string | null): string {
  if (!name || name.trim().length === 0) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

/**
 * Shared sign-out confirmation state & handler reused across UserMenu and AdminTopbar.
 */
export function useLogoutAction(redirectTo: string = ROUTES.HOME) {
  const { logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [logoutMode, setLogoutMode] = useState<'single' | 'all'>('single');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const openLogoutDialog = (mode: 'single' | 'all') => {
    setLogoutMode(mode);
    setLogoutDialogOpen(true);
  };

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
      navigate(redirectTo);
    } catch {
      toast.warning(
        logoutMode === 'all'
          ? 'Signed out locally. Server could not be reached to confirm remote session revocation. Please retry logout once connectivity is restored.'
          : 'Signed out locally. Server could not be reached to confirm session revocation. Please retry logout once connectivity is restored.'
      );
      setLogoutDialogOpen(false);
      navigate(redirectTo);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return {
    logoutDialogOpen,
    setLogoutDialogOpen,
    logoutMode,
    isLoggingOut,
    openLogoutDialog,
    handleConfirmLogout,
  };
}

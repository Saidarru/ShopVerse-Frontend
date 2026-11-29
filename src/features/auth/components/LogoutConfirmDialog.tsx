import React from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export interface LogoutConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
  mode?: 'single' | 'all';
  isLoading?: boolean;
}

export const LogoutConfirmDialog: React.FC<LogoutConfirmDialogProps> = ({
  open,
  onOpenChange,
  onConfirm,
  mode = 'single',
  isLoading = false,
}) => {
  const isAllDevices = mode === 'all';

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoading) return;
    await onConfirm();
  };

  return (
    <Dialog open={open} onOpenChange={isLoading ? () => {} : onOpenChange}>
      <DialogContent className="sm:max-w-[440px] border-border bg-card">
        <DialogHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive sm:mx-0">
            {isAllDevices ? (
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            ) : (
              <LogOut className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
            {isAllDevices ? 'Sign Out All Devices?' : 'Sign Out of ShopVerse?'}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {isAllDevices
              ? 'This action will invalidate all active refresh tokens on the server and terminate your session on all browsers and devices. You will need to sign in again everywhere.'
              : 'Are you sure you want to sign out? Your current session on this device will end and in-memory security tokens will be cleared.'}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
            isLoading={isLoading}
            className="w-full sm:w-auto"
          >
            {isAllDevices ? 'Sign Out All Devices' : 'Sign Out'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

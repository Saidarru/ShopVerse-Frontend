import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import type { UserAddressResponse } from '../types/addressTypes';

export interface DeleteAddressDialogProps {
  address: UserAddressResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
  isDeleting?: boolean;
}

export const DeleteAddressDialog: React.FC<DeleteAddressDialogProps> = ({
  address,
  open,
  onOpenChange,
  onConfirm,
  isDeleting = false,
}) => {
  if (!address) return null;

  const isDefault = address.defaultShipping || address.defaultBilling;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]" data-testid="delete-address-dialog">
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <DialogTitle>Delete Saved Address?</DialogTitle>
          </div>
          <DialogDescription className="pt-1 space-y-2 text-xs leading-relaxed">
            <span className="block text-foreground font-medium">
              {address.recipientName} — {address.line1}, {address.city}
            </span>
            {isDefault && (
              <span className="block rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-900 dark:text-amber-200">
                This address is currently marked as your{' '}
                {address.defaultShipping && address.defaultBilling
                  ? 'default shipping and billing address'
                  : address.defaultShipping
                  ? 'default shipping address'
                  : 'default billing address'}
                . Deleting it removes that default assignment until you choose another.
              </span>
            )}
            <span className="block">
              Existing orders already placed with this address keep their immutable checkout snapshot.
            </span>
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Keep Address
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={isDeleting}
            onClick={onConfirm}
            data-testid="confirm-delete-address"
          >
            Delete Address
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { AddressForm } from './AddressForm';
import type { UserAddressRequest, UserAddressResponse } from '../types/addressTypes';

export interface AddressFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAddress?: UserAddressResponse | null;
  defaultShippingChecked?: boolean;
  defaultBillingChecked?: boolean;
  onSubmit: (request: UserAddressRequest) => Promise<void> | void;
  isSubmitting?: boolean;
  submitError?: unknown | null;
}

export const AddressFormDialog: React.FC<AddressFormDialogProps> = ({
  open,
  onOpenChange,
  editingAddress,
  defaultShippingChecked,
  defaultBillingChecked,
  onSubmit,
  isSubmitting = false,
  submitError = null,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingAddress ? 'Edit Saved Address' : 'Add New Address'}
          </DialogTitle>
          <DialogDescription>
            {editingAddress
              ? 'Update this saved address. Past orders retain their original address snapshot.'
              : 'Save a shipping or billing address to your customer address book for faster checkout.'}
          </DialogDescription>
        </DialogHeader>

        <AddressForm
          key={editingAddress ? `edit-${editingAddress.id}` : 'create-new'}
          initialAddress={editingAddress}
          defaultShippingChecked={defaultShippingChecked}
          defaultBillingChecked={defaultBillingChecked}
          onSubmit={onSubmit}
          onCancel={() => onOpenChange(false)}
          isSubmitting={isSubmitting}
          submitError={submitError}
        />
      </DialogContent>
    </Dialog>
  );
};

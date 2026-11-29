import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Info,
  MapPin,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  AddressCard,
  AddressFormDialog,
  DeleteAddressDialog,
  parseAddressError,
  useAddresses,
  useCreateAddress,
  useDeleteAddress,
  useSetDefaultBilling,
  useSetDefaultShipping,
  useUpdateAddress,
  type UserAddressRequest,
  type UserAddressResponse,
} from '@/features/addresses';
import { ROUTES } from '@/routes';

export const AddressesPage: React.FC = () => {
  const {
    data: addresses = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useAddresses();

  const createMutation = useCreateAddress();
  const updateMutation = useUpdateAddress();
  const setDefaultShippingMutation = useSetDefaultShipping();
  const setDefaultBillingMutation = useSetDefaultBilling();
  const deleteMutation = useDeleteAddress();

  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddressResponse | null>(null);
  const [deletingAddress, setDeletingAddress] = useState<UserAddressResponse | null>(null);

  const hasDefaultShipping = addresses.some((a) => a.defaultShipping);
  const hasDefaultBilling = addresses.some((a) => a.defaultBilling);
  const isUpdatingDefault =
    setDefaultShippingMutation.isPending || setDefaultBillingMutation.isPending;

  const handleOpenCreate = () => {
    setEditingAddress(null);
    createMutation.reset();
    updateMutation.reset();
    setFormDialogOpen(true);
  };

  const handleOpenEdit = (address: UserAddressResponse) => {
    setEditingAddress(address);
    createMutation.reset();
    updateMutation.reset();
    setFormDialogOpen(true);
  };

  const handleFormSubmit = async (request: UserAddressRequest) => {
    if (editingAddress) {
      await updateMutation.mutateAsync({
        addressId: editingAddress.id,
        request,
      });
      toast.success('Address updated successfully');
    } else {
      await createMutation.mutateAsync(request);
      toast.success('Address added to your address book');
    }
    setFormDialogOpen(false);
    setEditingAddress(null);
  };

  const handleSetDefaultShipping = async (addressId: number) => {
    try {
      await setDefaultShippingMutation.mutateAsync(addressId);
      toast.success('Default shipping address updated');
    } catch (err) {
      toast.error(parseAddressError(err).message);
    }
  };

  const handleSetDefaultBilling = async (addressId: number) => {
    try {
      await setDefaultBillingMutation.mutateAsync(addressId);
      toast.success('Default billing address updated');
    } catch (err) {
      toast.error(parseAddressError(err).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAddress) return;
    try {
      await deleteMutation.mutateAsync(deletingAddress.id);
      toast.success('Saved address deleted');
      setDeletingAddress(null);
    } catch (err) {
      toast.error(parseAddressError(err).message);
    }
  };

  return (
    <div
      className="container mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6"
      data-testid="addresses-page"
    >
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <Link
          to={ROUTES.AUTH.PROFILE}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand-indigo transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Profile</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl flex items-center gap-2.5">
              <MapPin className="h-6 w-6 text-brand-indigo" />
              <span>Saved Address Book</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your delivery and billing addresses for faster checkout.
            </p>
          </div>

          <Button
            type="button"
            variant="gradient"
            onClick={handleOpenCreate}
            data-testid="add-address-button"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add New Address
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          data-testid="addresses-loading-skeleton"
        >
          {[1, 2].map((item) => (
            <Skeleton key={item} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {/* Error + Retry State */}
      {!isLoading && isError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-destructive space-y-3"
          data-testid="addresses-error-state"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">Unable to Load Saved Addresses</h2>
              <p className="text-xs leading-relaxed opacity-90">
                {parseAddressError(error).message}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-destructive/40 text-destructive hover:bg-destructive/10"
            data-testid="retry-addresses-button"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && addresses.length === 0 && (
        <div
          className="rounded-2xl border border-dashed border-border bg-card/60 p-12 text-center space-y-4"
          data-testid="addresses-empty-state"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-indigo/10 text-brand-indigo">
            <MapPin className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-foreground">No Saved Addresses Yet</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Add a shipping or billing address to prefill future checkouts and keep separate Home or Work destinations ready.
            </p>
          </div>
          <Button
            type="button"
            variant="gradient"
            onClick={handleOpenCreate}
            data-testid="empty-add-address-button"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Your First Address
          </Button>
        </div>
      )}

      {/* Default Absence Informational Notice */}
      {!isLoading &&
        !isError &&
        addresses.length > 0 &&
        (!hasDefaultShipping || !hasDefaultBilling) && (
          <div
            className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-2.5"
            data-testid="missing-default-notice"
          >
            <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
            <span>
              {!hasDefaultShipping && !hasDefaultBilling
                ? 'No default shipping or billing address is assigned. Select defaults below if you would like checkout to preselect them automatically.'
                : !hasDefaultShipping
                ? 'No default shipping address is assigned. You can mark one of your saved addresses as default shipping below.'
                : 'No default billing address is assigned. Checkout will let you reuse shipping or pick a billing address explicitly.'}
            </span>
          </div>
        )}

      {/* Populated Address Cards Grid */}
      {!isLoading && !isError && addresses.length > 0 && (
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
          data-testid="addresses-grid"
        >
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={handleOpenEdit}
              onDelete={setDeletingAddress}
              onSetDefaultShipping={handleSetDefaultShipping}
              onSetDefaultBilling={handleSetDefaultBilling}
              isUpdatingDefault={isUpdatingDefault}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <AddressFormDialog
        open={formDialogOpen}
        onOpenChange={(open) => {
          setFormDialogOpen(open);
          if (!open) setEditingAddress(null);
        }}
        editingAddress={editingAddress}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        submitError={editingAddress ? updateMutation.error : createMutation.error}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteAddressDialog
        address={deletingAddress}
        open={Boolean(deletingAddress)}
        onOpenChange={(open) => {
          if (!open) setDeletingAddress(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
};

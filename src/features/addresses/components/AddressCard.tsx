import React from 'react';
import {
  Briefcase,
  Check,
  Edit3,
  Home,
  MapPin,
  Phone,
  Trash2,
  Truck,
  Receipt,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { AddressLabel, UserAddressResponse } from '../types/addressTypes';

export interface AddressCardProps {
  address: UserAddressResponse;
  onEdit: (address: UserAddressResponse) => void;
  onDelete: (address: UserAddressResponse) => void;
  onSetDefaultShipping: (addressId: number) => void;
  onSetDefaultBilling: (addressId: number) => void;
  isUpdatingDefault?: boolean;
}

const LABEL_CONFIG: Record<AddressLabel, { title: string; icon: React.ReactNode }> = {
  HOME: { title: 'Home', icon: <Home className="h-3.5 w-3.5" /> },
  WORK: { title: 'Work', icon: <Briefcase className="h-3.5 w-3.5" /> },
  OTHER: { title: 'Other', icon: <MapPin className="h-3.5 w-3.5" /> },
};

export const AddressCard: React.FC<AddressCardProps> = ({
  address,
  onEdit,
  onDelete,
  onSetDefaultShipping,
  onSetDefaultBilling,
  isUpdatingDefault = false,
}) => {
  const labelInfo = LABEL_CONFIG[address.label] ?? LABEL_CONFIG.OTHER;

  return (
    <article
      className={`rounded-2xl border bg-card p-5 shadow-sm transition-all flex flex-col justify-between gap-4 ${
        address.defaultShipping || address.defaultBilling
          ? 'border-brand-indigo/40 ring-1 ring-brand-indigo/15'
          : 'border-border/80'
      }`}
      data-testid={`address-card-${address.id}`}
    >
      <div className="space-y-3">
        {/* Header Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="gap-1 font-semibold">
              {labelInfo.icon}
              <span>{labelInfo.title}</span>
            </Badge>
            {address.defaultShipping && (
              <Badge
                variant="cyan"
                className="gap-1"
                data-testid={`default-shipping-badge-${address.id}`}
              >
                <Truck className="h-3 w-3" />
                <span>Default Shipping</span>
              </Badge>
            )}
            {address.defaultBilling && (
              <Badge
                variant="gradient"
                className="gap-1"
                data-testid={`default-billing-badge-${address.id}`}
              >
                <Receipt className="h-3 w-3" />
                <span>Default Billing</span>
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(address)}
              className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${address.recipientName} address`}
              data-testid={`edit-address-${address.id}`}
            >
              <Edit3 className="h-3.5 w-3.5 mr-1" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onDelete(address)}
              className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive"
              aria-label={`Delete ${address.recipientName} address`}
              data-testid={`delete-address-${address.id}`}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Delete
            </Button>
          </div>
        </div>

        {/* Address Body */}
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-foreground">{address.recipientName}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>{address.phone}</span>
          </p>
          <div className="pt-1 text-xs text-foreground/90 leading-relaxed space-y-0.5">
            <p>{address.line1}</p>
            {address.line2 && <p>{address.line2}</p>}
            <p>
              {address.city}, {address.state} {address.postalCode}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground uppercase">
              {address.countryCode}
            </p>
          </div>
        </div>
      </div>

      {/* Default Assignment Controls */}
      <div className="pt-3 border-t border-border/60 flex flex-wrap items-center gap-2">
        {address.defaultShipping ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-cyan">
            <Check className="h-3.5 w-3.5" />
            Active shipping default
          </span>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUpdatingDefault}
            onClick={() => onSetDefaultShipping(address.id)}
            className="h-8 text-xs"
            data-testid={`set-default-shipping-${address.id}`}
          >
            Set Default Shipping
          </Button>
        )}

        {address.defaultBilling ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-indigo dark:text-brand-violet ml-auto">
            <Check className="h-3.5 w-3.5" />
            Active billing default
          </span>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUpdatingDefault}
            onClick={() => onSetDefaultBilling(address.id)}
            className="h-8 text-xs"
            data-testid={`set-default-billing-${address.id}`}
          >
            Set Default Billing
          </Button>
        )}
      </div>
    </article>
  );
};

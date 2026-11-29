import React, { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Loader2, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import type { ShipmentResponse } from '@/features/shipments/types/shipmentTypes';
import { adminShipmentsApi } from '../api/adminShipmentsApi';
import { useAdminCreateShipment } from '../hooks/useAdminShipments';
import { parseAdminError } from '../utils/adminErrorParser';

export interface AdminCreateShipmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialOrderNumber?: string;
  initialRecipientName?: string;
  initialShippingAddress?: string;
  onCreated?: (shipment: ShipmentResponse) => void;
  onExistingDetected?: (shipment: ShipmentResponse) => void;
}

const CARRIER_PRESETS = ['STANDARD_COURIER', 'FEDEX', 'UPS', 'DHL', 'USPS'];

export const AdminCreateShipmentDialog: React.FC<AdminCreateShipmentDialogProps> = ({
  open,
  onOpenChange,
  initialOrderNumber = '',
  initialRecipientName = '',
  initialShippingAddress = '',
  onCreated,
  onExistingDetected,
}) => {
  const createShipment = useAdminCreateShipment();

  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [carrier, setCarrier] = useState('STANDARD_COURIER');
  const [recipientName, setRecipientName] = useState(initialRecipientName);
  const [shippingAddress, setShippingAddress] = useState(initialShippingAddress);
  const [isCheckingExisting, setIsCheckingExisting] = useState(false);
  const [existingShipment, setExistingShipment] = useState<ShipmentResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOrderNumber(initialOrderNumber);
      setCarrier('STANDARD_COURIER');
      setRecipientName(initialRecipientName);
      setShippingAddress(initialShippingAddress);
      setExistingShipment(null);
      setErrorMessage(null);
      createShipment.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialOrderNumber, initialRecipientName, initialShippingAddress]);

  const isBusy = isCheckingExisting || createShipment.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    const normalizedOrder = orderNumber.trim();
    if (!normalizedOrder) {
      setErrorMessage('Order number is required.');
      return;
    }

    setErrorMessage(null);
    setExistingShipment(null);

    // Pre-flight duplicate shipment guard
    setIsCheckingExisting(true);
    try {
      const existing = await adminShipmentsApi.getShipmentByOrderNumber(normalizedOrder);
      if (existing) {
        setExistingShipment(existing);
        setErrorMessage(
          `Shipment ${existing.shipmentNumber} (${existing.trackingNumber}) already exists for order ${existing.orderNumber}. Duplicate shipments are blocked.`
        );
        return;
      }
    } catch (checkErr) {
      if (!isAxiosError(checkErr) || checkErr.response?.status !== 404) {
        setErrorMessage(
          parseAdminError(checkErr, 'Could not verify whether order already has a shipment.').message
        );
        return;
      }
    } finally {
      setIsCheckingExisting(false);
    }

    try {
      const created = await createShipment.mutateAsync({
        orderNumber: normalizedOrder,
        carrier: carrier.trim() || undefined,
        recipientName: recipientName.trim() || undefined,
        shippingAddress: shippingAddress.trim() || undefined,
      });
      onOpenChange(false);
      onCreated?.(created);
    } catch (err) {
      setErrorMessage(parseAdminError(err, 'Could not create shipment.').message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <DialogContent className="admin-theme bg-white text-foreground border-border sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              Create Order Shipment
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Authorized strictly for CONFIRMED or PROCESSING orders without an existing shipment.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="shipment-order-number" className="text-xs font-semibold text-foreground">
                Order Number <span className="text-destructive">*</span>
              </label>
              <Input
                id="shipment-order-number"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="ORD-20261112-XXXXXX"
                disabled={isBusy || Boolean(initialOrderNumber)}
                className="border-slate-300 bg-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="shipment-carrier" className="text-xs font-semibold text-foreground">
                Carrier
              </label>
              <select
                id="shipment-carrier"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                disabled={isBusy}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {CARRIER_PRESETS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="shipment-recipient" className="text-xs font-semibold text-foreground">
                Recipient Name (Optional Override)
              </label>
              <Input
                id="shipment-recipient"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Customer recipient name"
                disabled={isBusy}
                className="border-slate-300 bg-white"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="shipment-address" className="text-xs font-semibold text-foreground">
                Shipping Address (Optional Override)
              </label>
              <textarea
                id="shipment-address"
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Defaults to order's immutable shipping snapshot if blank"
                disabled={isBusy}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900 space-y-2"
            >
              <p>{errorMessage}</p>
              {existingShipment && onExistingDetected && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="bg-white h-7 text-xs"
                  onClick={() => {
                    onOpenChange(false);
                    onExistingDetected(existingShipment);
                  }}
                >
                  Inspect Existing Shipment
                </Button>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => onOpenChange(false)}
              className="bg-white"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isBusy}>
              {isBusy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Create Shipment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

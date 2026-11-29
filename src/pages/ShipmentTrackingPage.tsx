import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ShipmentTrackingCard, useTrackingHistory } from '@/features/shipments';
import { parseOrderError } from '@/features/orders';
import { ROUTES } from '@/routes';

export const ShipmentTrackingPage: React.FC = () => {
  const { trackingNumber } = useParams<{ trackingNumber: string }>();

  const query = useTrackingHistory(trackingNumber, {
    enabled: Boolean(trackingNumber),
  });

  if (!trackingNumber) {
    return (
      <div className="container mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <AlertCircle className="h-10 w-10 mx-auto text-muted-foreground" />
        <h1 className="text-xl font-bold">Tracking Number Required</h1>
        <Link to={ROUTES.ORDERS.LIST} className="inline-block">
          <Button variant="outline">Back to Order History</Button>
        </Link>
      </div>
    );
  }

  return (
    <div
      className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6"
      data-testid="shipment-tracking-page"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={
            query.shipment?.orderId
              ? `/orders/${query.shipment.orderId}`
              : ROUTES.ORDERS.LIST
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand-indigo transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            {query.shipment?.orderId ? 'Back to Order Details' : 'Back to Order History'}
          </span>
        </Link>
      </div>

      <ShipmentTrackingCard
        shipment={query.shipment}
        events={query.events}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isNotCreatedYet={false}
        isError={query.isError}
        errorMessage={
          query.isNotFound
            ? `No shipment found with tracking number "${trackingNumber}".`
            : query.error
            ? parseOrderError(query.error).message
            : undefined
        }
        isPolling={query.isPolling}
        onRefresh={() => {
          query.refetch();
        }}
      />
    </div>
  );
};

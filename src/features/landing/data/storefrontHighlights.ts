export interface StorefrontHighlightItem {
  id: string;
  title: string;
  description: string;
  iconName: 'shield' | 'package' | 'creditCard' | 'truck';
}

export const STOREFRONT_HIGHLIGHTS: StorefrontHighlightItem[] = [
  {
    id: 'inventory-validated',
    title: 'Real-Time Stock & Price Validation',
    description:
      'Every product listing and checkout submission validates inventory and authoritative pricing directly against backend services.',
    iconName: 'package',
  },
  {
    id: 'idempotent-checkout',
    title: 'Idempotent Order & Payment Flow',
    description:
      'Distributed saga coordination and scoped idempotency keys protect checkout and payment processing from duplicate execution.',
    iconName: 'creditCard',
  },
  {
    id: 'rs256-security',
    title: 'RS256 Authenticated Accounts',
    description:
      'Customer profiles, saved addresses, and order history are protected with asymmetric JWT tokens and HttpOnly refresh cookies.',
    iconName: 'shield',
  },
  {
    id: 'shipment-tracking',
    title: 'Order & Shipment Tracking',
    description:
      'Track confirmed orders, payment states, and carrier shipment milestones directly from your customer account.',
    iconName: 'truck',
  },
];

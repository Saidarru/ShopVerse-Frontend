import type { PaymentResponse, PaymentStatus } from '@/features/payment/types/paymentTypes';
import type { AdminPagedResponse } from './adminOperationsTypes';

export interface AdminPaymentsQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  status?: PaymentStatus | '';
  paymentMethod?: string;
  from?: string;
  to?: string;
}

export interface AdminRefundRequest {
  amount?: number | null;
  reason?: string;
}

export type AdminPaymentsPageResponse = AdminPagedResponse<PaymentResponse>;

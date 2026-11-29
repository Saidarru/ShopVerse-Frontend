import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  PaymentResponse,
  ProcessPaymentRequest,
  VerifyPaymentRequest,
} from '../types/paymentTypes';

/**
 * ShopVerse Payment API Service
 * Interacts with Spring Cloud Gateway (:8080) routing to Payment Service (:8086).
 */
export const paymentApi = {
  /**
   * Process a payment idempotently for an order.
   * Supports optional X-Mock-Payment-Outcome header for testing simulated outcomes (SUCCESS, DECLINED, TIMEOUT).
   */
  async processPayment(
    request: ProcessPaymentRequest,
    idempotencyKey: string,
    outcomeOverride?: string
  ): Promise<PaymentResponse> {
    const headers: Record<string, string> = {
      'Idempotency-Key': idempotencyKey,
    };

    if (outcomeOverride && outcomeOverride.trim().length > 0) {
      headers['X-Mock-Payment-Outcome'] = outcomeOverride.trim().toUpperCase();
    }

    const response = await apiClient.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.CREATE,
      request,
      { headers }
    );
    return response.data;
  },

  /**
   * Cryptographically verify a client-side Razorpay payment signature.
   */
  async verifyPayment(request: VerifyPaymentRequest): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.VERIFY,
      request
    );
    return response.data;
  },

  /**
   * Lookup payment transaction record by order number.
   */
  async getPaymentByOrderNumber(orderNumber: string): Promise<PaymentResponse> {
    const response = await apiClient.get<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BY_ORDER(orderNumber)
    );
    return response.data;
  },

  /**
   * Lookup payment transaction record by unique payment ID.
   */
  async getPaymentById(paymentId: string | number): Promise<PaymentResponse> {
    const response = await apiClient.get<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BY_ID(paymentId)
    );
    return response.data;
  },
};

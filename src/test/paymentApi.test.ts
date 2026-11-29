import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { paymentApi } from '@/features/payment/api/paymentApi';
import { getPaymentErrorMessage } from '@/features/payment/utils/paymentErrors';
import { loadRazorpayCheckoutScript } from '@/features/payment/utils/razorpayLoader';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import type {
  PaymentResponse,
  ProcessPaymentRequest,
  VerifyPaymentRequest,
} from '@/features/payment/types/paymentTypes';

describe('Package F6.1: Payment API Foundation & Data Contracts', () => {
  const mockPaymentResponse: PaymentResponse = {
    paymentId: 'PAY-1731150000000-ABCDEF',
    orderNumber: 'ORD-20261108-A1B2C3',
    userId: 42,
    amount: 1999.98,
    currency: 'USD',
    status: 'SUCCESS',
    paymentMethod: 'MOCK_CARD',
    providerTransactionId: 'TXN-98765432',
    failureReason: null,
    createdAt: '2026-11-09T10:00:00',
    gatewayOrderId: 'order_mock_12345',
    gatewayPaymentId: 'pay_mock_67890',
    paymentDeadline: '2026-11-09T10:05:00',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('paymentApi.processPayment', () => {
    it('sends POST /api/v1/payments with Idempotency-Key and payload', async () => {
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: mockPaymentResponse,
      } as AxiosResponse);

      const request: ProcessPaymentRequest = {
        orderNumber: 'ORD-20261108-A1B2C3',
        userId: 42,
        amount: 1999.98,
        currency: 'USD',
        paymentMethod: 'MOCK_CARD',
      };
      const idempotencyKey = 'uuid-idem-key-12345';

      const result = await paymentApi.processPayment(request, idempotencyKey);

      expect(postSpy).toHaveBeenCalledWith(
        API_ENDPOINTS.PAYMENTS.CREATE,
        request,
        {
          headers: {
            'Idempotency-Key': idempotencyKey,
          },
        }
      );
      expect(result).toEqual(mockPaymentResponse);
    });

    it('attaches X-Mock-Payment-Outcome header when outcomeOverride is provided', async () => {
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: {
          ...mockPaymentResponse,
          status: 'DECLINED',
          failureReason: 'Card was declined',
        },
      } as AxiosResponse);

      const request: ProcessPaymentRequest = {
        orderNumber: 'ORD-20261108-A1B2C3',
        userId: 42,
        amount: 1999.98,
        currency: 'USD',
        paymentMethod: 'MOCK_CARD',
      };

      const result = await paymentApi.processPayment(request, 'uuid-idem-key', 'DECLINED');

      expect(postSpy).toHaveBeenCalledWith(
        API_ENDPOINTS.PAYMENTS.CREATE,
        request,
        {
          headers: {
            'Idempotency-Key': 'uuid-idem-key',
            'X-Mock-Payment-Outcome': 'DECLINED',
          },
        }
      );
      expect(result.status).toBe('DECLINED');
    });
  });

  describe('paymentApi.verifyPayment', () => {
    it('sends POST /api/v1/payments/verify with VerifyPaymentRequest', async () => {
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
        data: mockPaymentResponse,
      } as AxiosResponse);

      const verifyRequest: VerifyPaymentRequest = {
        orderNumber: 'ORD-20261108-A1B2C3',
        gatewayOrderId: 'order_mock_12345',
        gatewayPaymentId: 'pay_mock_67890',
        gatewaySignature: 'sig_mock_signature_hash',
      };

      const result = await paymentApi.verifyPayment(verifyRequest);

      expect(postSpy).toHaveBeenCalledWith(
        API_ENDPOINTS.PAYMENTS.VERIFY,
        verifyRequest
      );
      expect(result).toEqual(mockPaymentResponse);
    });
  });

  describe('paymentApi.getPaymentByOrderNumber', () => {
    it('sends GET /api/v1/payments/order/{orderNumber}', async () => {
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: mockPaymentResponse,
      } as AxiosResponse);

      const result = await paymentApi.getPaymentByOrderNumber('ORD-20261108-A1B2C3');

      expect(getSpy).toHaveBeenCalledWith(
        API_ENDPOINTS.PAYMENTS.BY_ORDER('ORD-20261108-A1B2C3')
      );
      expect(result).toEqual(mockPaymentResponse);
    });
  });

  describe('paymentApi.getPaymentById', () => {
    it('sends GET /api/v1/payments/{paymentId}', async () => {
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
        data: mockPaymentResponse,
      } as AxiosResponse);

      const result = await paymentApi.getPaymentById('PAY-1731150000000-ABCDEF');

      expect(getSpy).toHaveBeenCalledWith(
        API_ENDPOINTS.PAYMENTS.BY_ID('PAY-1731150000000-ABCDEF')
      );
      expect(result).toEqual(mockPaymentResponse);
    });
  });

  describe('getPaymentErrorMessage (RFC 7807 Error Parser)', () => {
    it('extracts detail from RFC 7807 problem detail response', () => {
      const axiosError = new AxiosError(
        'Request failed with status code 400',
        'ERR_BAD_REQUEST',
        undefined,
        {},
        {
          status: 400,
          statusText: 'Bad Request',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: {
            title: 'Bad Request',
            status: 400,
            detail: 'Amount must be strictly greater than 0',
          },
        } as AxiosResponse
      );

      const msg = getPaymentErrorMessage(axiosError);
      expect(msg).toBe('Amount must be strictly greater than 0');
    });

    it('maps HTTP 409 conflict to actionable message when detail is missing', () => {
      const axiosError = new AxiosError(
        'Request failed with status code 409',
        'ERR_CONFLICT',
        undefined,
        {},
        {
          status: 409,
          statusText: 'Conflict',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: {},
        } as AxiosResponse
      );

      const msg = getPaymentErrorMessage(axiosError);
      expect(msg).toContain('Payment conflict');
    });

    it('maps HTTP 401 unauthorized to session expiry message', () => {
      const axiosError = new AxiosError(
        'Unauthorized',
        'ERR_UNAUTHORIZED',
        undefined,
        {},
        {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config: { headers: new AxiosHeaders() },
          data: {},
        } as AxiosResponse
      );

      const msg = getPaymentErrorMessage(axiosError);
      expect(msg).toContain('Your session has expired');
    });

    it('handles network timeout error codes gracefully', () => {
      const axiosError = new AxiosError(
        'timeout of 10000ms exceeded',
        'ECONNABORTED'
      );

      const msg = getPaymentErrorMessage(axiosError);
      expect(msg).toContain('Payment request timed out');
    });
  });

  describe('loadRazorpayCheckoutScript', () => {
    it('returns true immediately when window.Razorpay already exists', async () => {
      window.Razorpay = vi.fn() as any;
      const loaded = await loadRazorpayCheckoutScript();
      expect(loaded).toBe(true);
      delete (window as any).Razorpay;
    });
  });
});

/**
 * ShopVerse Payment Domain Types & Data Contracts
 * Authoritative mirror of backend Payment Service (:8086) DTOs and entities.
 */

/**
 * Authoritative Payment Status Enum
 * Directly matches com.shopverse.paymentservice.entity.PaymentStatus
 */
export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCESS'
  | 'DECLINED'
  | 'EXPIRED'
  | 'UNKNOWN'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'REFUND_FAILED';

/**
 * Mock Payment Provider Outcomes supported by MockPaymentProvider
 * Handled via X-Mock-Payment-Outcome header.
 */
export type MockPaymentOutcome = 'SUCCESS' | 'DECLINED' | 'TIMEOUT' | 'UNKNOWN';

/**
 * Supported Payment Methods
 */
export type PaymentMethod = 'MOCK_CARD' | 'RAZORPAY' | 'MOCK';

/**
 * Request payload for processing a payment (POST /api/v1/payments)
 * Maps to com.shopverse.paymentservice.dto.ProcessPaymentRequest
 */
export interface ProcessPaymentRequest {
  orderNumber: string;
  userId: number;
  amount: number;
  currency?: string;
  paymentMethod?: string;
}

/**
 * Request payload for Razorpay client signature verification (POST /api/v1/payments/verify)
 * Maps to com.shopverse.paymentservice.dto.VerifyPaymentRequest
 */
export interface VerifyPaymentRequest {
  paymentId?: string;
  orderNumber?: string;
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewaySignature: string;
  amount?: number;
  currency?: string;
  status?: string;
}

/**
 * Authoritative Payment Response DTO
 * Maps to com.shopverse.paymentservice.dto.PaymentResponse
 */
export interface PaymentResponse {
  paymentId: string;
  orderNumber: string;
  userId: number;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string;
  providerTransactionId: string | null;
  failureReason: string | null;
  createdAt: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  paymentDeadline: string | null;
}

/**
 * Razorpay SDK Callback Response Object
 * Emitted by official Razorpay modal handler on successful client authorization.
 */
export interface RazorpayPaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

/**
 * Configuration options passed to official Razorpay Checkout SDK (window.Razorpay)
 */
export interface RazorpayOptions {
  key: string;
  amount: number; // In smallest currency subunit (cents / paise)
  currency: string;
  name: string;
  description?: string;
  image?: string;
  order_id: string; // Razorpay Gateway Order ID
  handler: (response: RazorpayPaymentResponse) => void | Promise<void>;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
}

/**
 * Type declaration augmenting the global Window object with the Razorpay constructor.
 */
export interface RazorpayInstance {
  open: () => void;
  close: () => void;
  on: (event: string, callback: (response: unknown) => void) => void;
}

export type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

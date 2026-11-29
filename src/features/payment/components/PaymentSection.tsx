import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { MockPaymentSimulator } from './MockPaymentSimulator';
import { RazorpayCheckoutButton } from './RazorpayCheckoutButton';
import { useProcessPayment } from '../hooks/useProcessPayment';
import { useVerifyPayment } from '../hooks/useVerifyPayment';
import { getPaymentErrorMessage } from '../utils/paymentErrors';
import { createIdempotencyKey } from '@/features/checkout/utils/idempotency';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';
import type { MockPaymentOutcome, PaymentResponse } from '../types/paymentTypes';

interface PaymentSectionProps {
  order: OrderResponse;
  user?: {
    id: number;
    name?: string;
    email?: string;
    phone?: string;
  };
  isExpired?: boolean;
  onPaymentSuccess?: (payment: PaymentResponse) => void;
  onPaymentDeclined?: (payment: PaymentResponse) => void;
}

export const PaymentSection: React.FC<PaymentSectionProps> = ({
  order,
  user,
  isExpired = false,
  onPaymentSuccess,
  onPaymentDeclined,
}) => {
  const [activeTab, setActiveTab] = useState<'mock' | 'razorpay'>('mock');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const processMutation = useProcessPayment();
  const verifyMutation = useVerifyPayment();

  const isSubmitting = processMutation.isPending || verifyMutation.isPending;
  const isOrderPayable = order.status === 'PENDING_PAYMENT' && !isExpired;

  // Handle Mock Payment Submission
  const handleMockPayment = async (outcome: MockPaymentOutcome) => {
    setErrorMessage(null);
    if (!isOrderPayable) return;

    const customerUserId = user?.id ?? order.userId;
    if (!customerUserId) {
      setErrorMessage('Unable to verify customer account for payment processing.');
      return;
    }

    try {
      const response = await processMutation.mutateAsync({
        request: {
          orderNumber: order.orderNumber,
          userId: customerUserId,
          amount: order.totalAmount,
          currency: 'USD',
          paymentMethod: 'MOCK_CARD',
        },
        idempotencyKey,
        outcomeOverride: outcome,
      });

      if (response.status === 'SUCCESS') {
        if (onPaymentSuccess) {
          onPaymentSuccess(response);
        }
      } else if (response.status === 'DECLINED') {
        if (onPaymentDeclined) {
          onPaymentDeclined(response);
        }
        setErrorMessage(
          response.failureReason || 'Card was declined: Insufficient funds or invalid card status.'
        );
      } else {
        setErrorMessage(
          'Payment status unknown or gateway timed out. Please check your order status before retrying.'
        );
      }
    } catch (err) {
      const msg = getPaymentErrorMessage(err);
      setErrorMessage(msg);
    }
  };

  // Handle Razorpay Payment Initiation
  const handleRazorpayInitiate = async () => {
    setErrorMessage(null);
    const customerUserId = user?.id ?? order.userId;
    if (!customerUserId) {
      const message = 'Unable to verify customer account for payment processing.';
      setErrorMessage(message);
      throw new Error(message);
    }

    const response = await processMutation.mutateAsync({
      request: {
        orderNumber: order.orderNumber,
        userId: customerUserId,
        amount: order.totalAmount,
        currency: 'USD',
        paymentMethod: 'RAZORPAY',
      },
      idempotencyKey,
    });

    // If backend direct-charged (mock mode backend)
    if (response.status === 'SUCCESS') {
      if (onPaymentSuccess) {
        onPaymentSuccess(response);
      }
    } else if (response.status === 'DECLINED') {
      if (onPaymentDeclined) {
        onPaymentDeclined(response);
      }
      setErrorMessage(response.failureReason || 'Payment declined by provider.');
    }

    return {
      gatewayOrderId: response.gatewayOrderId,
      status: response.status,
    };
  };

  // Handle Razorpay Signature Verification
  const handleRazorpayVerify = async (data: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    gatewaySignature: string;
  }) => {
    setErrorMessage(null);
    const verifiedResponse = await verifyMutation.mutateAsync({
      orderNumber: order.orderNumber,
      gatewayOrderId: data.gatewayOrderId,
      gatewayPaymentId: data.gatewayPaymentId,
      gatewaySignature: data.gatewaySignature,
    });

    if (verifiedResponse.status === 'SUCCESS') {
      if (onPaymentSuccess) {
        onPaymentSuccess(verifiedResponse);
      }
    } else {
      setErrorMessage(
        verifiedResponse.failureReason || 'Payment verification failed.'
      );
    }
  };

  const handleResetIdempotency = () => {
    setIdempotencyKey(createIdempotencyKey());
    setErrorMessage(null);
  };

  return (
    <div
      className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6"
      data-testid="payment-section"
    >
      {/* 1. Header with Method Selector Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-brand-indigo" />
            Complete Payment
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Choose a verified test payment method to settle this order.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="inline-flex rounded-xl bg-muted p-1 text-xs font-medium border border-border/40">
          <button
            type="button"
            onClick={() => {
              setActiveTab('mock');
              setErrorMessage(null);
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'mock'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            data-testid="tab-mock-payment"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-indigo" />
            Mock Simulator
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('razorpay');
              setErrorMessage(null);
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'razorpay'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            data-testid="tab-razorpay-payment"
          >
            <CreditCard className="h-3.5 w-3.5 text-sky-500" />
            Razorpay Test
          </button>
        </div>
      </div>

      {/* 2. Error Alert Banner */}
      {errorMessage && (
        <div
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-start justify-between gap-3"
          data-testid="payment-error-banner"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Payment Notice</p>
              <p className="leading-relaxed opacity-90">{errorMessage}</p>
            </div>
          </div>
          {isOrderPayable ? (
            <button
              type="button"
              onClick={handleResetIdempotency}
              className="shrink-0 text-[11px] underline font-medium hover:opacity-80 flex items-center gap-1"
              title="Reset idempotency key and retry"
            >
              <RefreshCw className="h-3 w-3" />
              Retry
            </button>
          ) : (
            <Link
              to="/catalog"
              className="shrink-0 text-[11px] underline font-medium hover:opacity-80"
              title="Return to catalog to place a new order"
            >
              Place New Order
            </Link>
          )}
        </div>
      )}

      {/* 3. Tab Content */}
      {activeTab === 'mock' ? (
        <MockPaymentSimulator
          amount={order.totalAmount}
          currency="USD"
          orderNumber={order.orderNumber}
          isSubmitting={isSubmitting}
          onPay={handleMockPayment}
          disabled={!isOrderPayable}
        />
      ) : (
        <RazorpayCheckoutButton
          amount={order.totalAmount}
          currency="USD"
          orderNumber={order.orderNumber}
          user={user}
          isSubmitting={isSubmitting}
          disabled={!isOrderPayable}
          onInitiate={handleRazorpayInitiate}
          onVerify={handleRazorpayVerify}
          onError={(msg) => setErrorMessage(msg)}
          onDismissed={() => {
            // Dismissed callback
          }}
        />
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { CreditCard, Loader2, ShieldCheck, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { loadRazorpayCheckoutScript } from '../utils/razorpayLoader';
import { formatProductPrice } from '@/features/catalog/utils/productImageResolver';
import type { RazorpayOptions, RazorpayPaymentResponse } from '../types/paymentTypes';

interface RazorpayCheckoutButtonProps {
  amount: number;
  currency?: string;
  orderNumber: string;
  user?: {
    id: number;
    name?: string;
    email?: string;
    phone?: string;
  };
  isSubmitting: boolean;
  disabled?: boolean;
  onInitiate: () => Promise<{ gatewayOrderId?: string | null; status?: string }>;
  onVerify: (data: { gatewayOrderId: string; gatewayPaymentId: string; gatewaySignature: string }) => Promise<void>;
  onError: (errorMsg: string) => void;
  onDismissed?: () => void;
}

export const RazorpayCheckoutButton: React.FC<RazorpayCheckoutButtonProps> = ({
  amount,
  currency = 'USD',
  orderNumber,
  user,
  isSubmitting,
  disabled = false,
  onInitiate,
  onVerify,
  onError,
  onDismissed,
}) => {
  const [isLoadingScript, setIsLoadingScript] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const handleLaunchCheckout = async () => {
    try {
      setIsLoadingScript(true);

      // 1. Initiate payment session on backend (POST /api/v1/payments with paymentMethod: 'RAZORPAY')
      const result = await onInitiate();

      // If backend was running in mock mode and directly completed or declined
      if (!result.gatewayOrderId) {
        // Direct non-gateway response handled by parent
        setIsLoadingScript(false);
        return;
      }

      // 2. Load official Razorpay Checkout SDK
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || typeof window.Razorpay !== 'function') {
        setIsLoadingScript(false);
        onError('Could not load Razorpay Checkout SDK. Please verify your connection or use the Mock Payment Simulator.');
        return;
      }

      setIsLoadingScript(false);
      setIsModalOpen(true);

      // 3. Configure Razorpay Checkout modal
      const razorpayKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder';

      const options: RazorpayOptions = {
        key: razorpayKey,
        amount: Math.round(amount * 100), // In subunits (cents / paise)
        currency: currency.toUpperCase(),
        name: 'ShopVerse Store',
        description: `Order ${orderNumber}`,
        order_id: result.gatewayOrderId,
        prefill: {
          name: user?.name || 'ShopVerse Customer',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: {
          color: '#6366F1',
        },
        handler: async (response: RazorpayPaymentResponse) => {
          setIsModalOpen(false);
          try {
            await onVerify({
              gatewayOrderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              gatewaySignature: response.razorpay_signature,
            });
          } catch (verifyErr) {
            onError(
              verifyErr instanceof Error ? verifyErr.message : 'Razorpay payment signature verification failed.'
            );
          }
        },
        modal: {
          ondismiss: () => {
            setIsModalOpen(false);
            if (onDismissed) {
              onDismissed();
            }
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      setIsLoadingScript(false);
      setIsModalOpen(false);
      onError(err instanceof Error ? err.message : 'Failed to launch Razorpay checkout.');
    }
  };

  const isBusy = isSubmitting || isLoadingScript || isModalOpen;

  return (
    <div className="space-y-6" data-testid="razorpay-checkout-section">
      {/* 1. Razorpay Identification Banner */}
      <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Razorpay Test Mode Integration
            </h3>
            <Badge variant="outline" className="text-[10px] bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30">
              Test Sandbox
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Integrates the official Razorpay Checkout SDK with server-side HMAC-SHA256 signature verification (<span className="font-mono">POST /api/v1/payments/verify</span>). In test mode, use Razorpay test card numbers.
          </p>
        </div>
      </div>

      {/* 2. Razorpay Feature Checklist */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-brand-indigo" />
            <span className="text-xs font-semibold text-foreground">Supported Payment Instruments</span>
          </div>
          <span className="text-[11px] text-muted-foreground">Razorpay Sandbox</span>
        </div>

        <ul className="text-xs text-muted-foreground space-y-2">
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Cards (Visa, Mastercard, RuPay, Amex — Test credentials)
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            UPI / QR Code & NetBanking (Simulated authorization)
          </li>
          <li className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Cryptographic HMAC signature verification at Gateway edge
          </li>
        </ul>
      </div>

      {/* 3. Action Button */}
      <div className="pt-2">
        <Button
          type="button"
          onClick={handleLaunchCheckout}
          disabled={isBusy || disabled}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-95 shadow-md py-6 text-sm font-semibold rounded-xl"
          data-testid="razorpay-pay-button"
        >
          {isBusy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isLoadingScript ? 'Loading Razorpay SDK...' : isModalOpen ? 'Awaiting Payment in Modal...' : 'Initializing Razorpay Session...'}
            </>
          ) : (
            <>
              Pay with Razorpay ({formatProductPrice(amount)})
              <ExternalLink className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>

        <p className="text-[11px] text-center text-muted-foreground mt-2">
          Razorpay test mode only. Modal pop-up required. No real funds captured.
        </p>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { CreditCard, CheckCircle2, XCircle, AlertTriangle, Loader2, Sparkles, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatProductPrice } from '@/features/catalog/utils/productImageResolver';
import type { MockPaymentOutcome } from '../types/paymentTypes';

interface MockPaymentSimulatorProps {
  amount: number;
  currency?: string;
  orderNumber: string;
  isSubmitting: boolean;
  onPay: (outcome: MockPaymentOutcome) => void;
  disabled?: boolean;
}

export const MockPaymentSimulator: React.FC<MockPaymentSimulatorProps> = ({
  amount,
  orderNumber,
  isSubmitting,
  onPay,
  disabled = false,
}) => {
  const [selectedOutcome, setSelectedOutcome] = useState<MockPaymentOutcome>('SUCCESS');

  const outcomes: Array<{
    id: MockPaymentOutcome;
    title: string;
    description: string;
    badge: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'SUCCESS',
      title: 'Successful Payment',
      description: 'Simulates an approved credit card transaction. Transitions order to CONFIRMED.',
      badge: 'Success (200 OK)',
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
    },
    {
      id: 'DECLINED',
      title: 'Declined Transaction',
      description: 'Simulates insufficient funds or invalid card status. Transitions order to CANCELLED.',
      badge: 'Declined (409)',
      icon: <XCircle className="h-4 w-4 text-rose-500" />,
    },
    {
      id: 'TIMEOUT',
      title: 'Gateway Timeout / Unknown',
      description: 'Simulates upstream payment gateway timeout. Transaction remains in UNKNOWN state.',
      badge: 'Timeout',
      icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
    },
  ];

  return (
    <div className="space-y-6" data-testid="mock-payment-simulator">
      {/* 1. Simulator Identification Banner */}
      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 flex items-start gap-3">
        <Sparkles className="h-5 w-5 shrink-0 text-brand-indigo mt-0.5" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Mock Payment Gateway Simulator
            </h3>
            <Badge variant="outline" className="text-[10px] bg-indigo-500/10 text-brand-indigo border-indigo-500/30">
              Demo Sandbox
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Test and evaluate financial transactions locally. Connects directly to backend <span className="font-mono">MockPaymentProvider</span> via the <span className="font-mono text-foreground font-semibold">X-Mock-Payment-Outcome</span> header. No real bank accounts or credit cards are charged.
          </p>
        </div>
      </div>

      {/* 2. Visual Simulated Card */}
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 text-white shadow-lg max-w-md mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-indigo-400" />
            <span className="text-xs font-mono font-medium tracking-wider text-slate-300">
              TEST CARD
            </span>
          </div>
          <span className="font-bold text-sm tracking-widest text-indigo-300">
            SHOPVERSE
          </span>
        </div>

        <div className="my-6">
          <p className="text-lg sm:text-xl font-mono tracking-widest text-slate-100">
            •••• •••• •••• 4242
          </p>
        </div>

        <div className="flex items-end justify-between text-xs font-mono text-slate-400">
          <div>
            <span className="block text-[10px] text-slate-500 uppercase">Cardholder</span>
            <span className="text-slate-200">Test Customer</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-500 uppercase">Expires</span>
            <span className="text-slate-200">12 / 28</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-500 uppercase">Order</span>
            <span className="text-slate-200 truncate max-w-[100px]" title={orderNumber}>
              {orderNumber}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Outcome Selection */}
      <div className="space-y-3">
        <label className="text-xs font-semibold text-foreground block">
          Select Simulated Outcome:
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {outcomes.map((outcome) => {
            const isSelected = selectedOutcome === outcome.id;
            return (
              <button
                key={outcome.id}
                type="button"
                onClick={() => setSelectedOutcome(outcome.id)}
                disabled={isSubmitting || disabled}
                className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'border-brand-indigo bg-brand-indigo/10 shadow-sm ring-1 ring-brand-indigo'
                    : 'border-border hover:border-border/80 bg-card hover:bg-muted/40'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                data-testid={`mock-outcome-${outcome.id.toLowerCase()}`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5 font-medium text-xs text-foreground">
                    {outcome.icon}
                    <span>{outcome.title}</span>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {outcome.description}
                </p>
                <Badge
                  variant="outline"
                  className="text-[10px] self-start px-2 py-0.5 bg-background/50"
                >
                  {outcome.badge}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Action Button */}
      <div className="pt-2">
        <Button
          type="button"
          onClick={() => onPay(selectedOutcome)}
          disabled={isSubmitting || disabled}
          className="w-full bg-gradient-to-r from-brand-indigo via-brand-purple to-brand-cyan text-white hover:opacity-95 shadow-md py-6 text-sm font-semibold rounded-xl"
          data-testid="simulate-payment-button"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing Simulated Transaction...
            </>
          ) : (
            <>
              Simulate {selectedOutcome === 'SUCCESS' ? 'Approval' : selectedOutcome === 'DECLINED' ? 'Decline' : 'Timeout'} ({formatProductPrice(amount)})
            </>
          )}
        </Button>

        <p className="text-[11px] text-center text-muted-foreground mt-2 flex items-center justify-center gap-1">
          <ShieldAlert className="h-3.5 w-3.5 text-muted-foreground/70" />
          Test mode only. Transmits idempotent payment command to Gateway (:8080).
        </p>
      </div>
    </div>
  );
};

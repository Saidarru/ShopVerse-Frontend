import React from 'react';
import { ShieldCheck, Package, CreditCard, Truck } from 'lucide-react';
import { StorefrontHighlightItem } from '@/features/landing/data/storefrontHighlights';

interface TrustSectionProps {
  highlights: StorefrontHighlightItem[];
}

const iconMap = {
  shield: ShieldCheck,
  package: Package,
  creditCard: CreditCard,
  truck: Truck,
};

export const TrustSection: React.FC<TrustSectionProps> = ({ highlights }) => {
  return (
    <section className="py-12 lg:py-16 bg-muted/20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.map((item) => {
            const Icon = iconMap[item.iconName] || ShieldCheck;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-border/70 bg-card p-6 space-y-3 shadow-sm"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-indigo/10 text-brand-indigo">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">{item.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

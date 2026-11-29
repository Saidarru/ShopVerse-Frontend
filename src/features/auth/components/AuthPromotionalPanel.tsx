import React from 'react';
import { ShieldCheck, ShoppingBag, Sparkles, Truck, Zap } from 'lucide-react';

export interface AuthPromotionalPanelProps {
  mode: 'login' | 'register';
  className?: string;
}

/**
 * Promotional panel displayed on the left column (~58% width) of the desktop
 * split-screen authentication layout.
 *
 * Provides brand storytelling, value propositions, and an elegant lifestyle/commerce
 * background visual with verified store assurances.
 * Automatically hidden on mobile/tablet screens in favor of a focused single-column form.
 */
export const AuthPromotionalPanel: React.FC<AuthPromotionalPanelProps> = ({
  mode,
  className = '',
}) => {
  const isLogin = mode === 'login';

  const heading = isLogin
    ? 'Your next great find is just a click away.'
    : 'Start your ShopVerse journey.';

  const supportingCopy = isLogin
    ? 'Discover products, explore collections and enjoy a smoother shopping experience with ShopVerse.'
    : 'Create your account to manage your shopping cart, place orders and track deliveries in one place.';

  return (
    <div
      className={`hidden lg:flex flex-col justify-between h-full p-6 xl:p-8 space-y-6 select-none ${className}`}
      aria-label="ShopVerse Promotional Highlights"
    >
      {/* 1. Header & Value Proposition */}
      <div className="space-y-3 max-w-xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{isLogin ? 'Premium Shopping Experience' : 'Create Your ShopVerse Account'}</span>
        </div>

        <h1 className="text-2xl xl:text-3xl font-extrabold tracking-tight text-foreground leading-tight">
          {heading}
        </h1>

        <p className="text-sm xl:text-base text-muted-foreground leading-relaxed">
          {supportingCopy}
        </p>
      </div>

      {/* 2. Abstract Shopping-Themed Visual with Brand Quote */}
      <div className="relative my-auto overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-indigo-950/20 via-card/90 to-purple-950/15 p-6 shadow-xl backdrop-blur-md">
        {/* Ambient Gradient Glow Background */}
        <div
          className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-r from-brand-indigo/15 via-brand-violet/10 to-brand-cyan/15 blur-2xl opacity-70"
          aria-hidden="true"
        />

        {/* Abstract Shopping-Themed Decorative SVG Background */}
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-1/2 opacity-20 dark:opacity-25" aria-hidden="true">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full object-cover">
            <circle cx="150" cy="80" r="60" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="text-primary" />
            <circle cx="150" cy="80" r="40" stroke="currentColor" strokeWidth="1.5" className="text-brand-indigo" />
            <path d="M125 70 L135 50 C137 45 142 42 148 42 C154 42 159 45 161 50 L171 70" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-primary" />
            <rect x="120" y="70" width="56" height="60" rx="8" stroke="currentColor" strokeWidth="2" className="text-primary" />
            <path d="M135 85 C135 93 161 93 161 85" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-brand-cyan" />
            <path d="M70 160 C110 130 160 180 200 150" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.4" className="text-brand-violet" />
          </svg>
        </div>

        {/* Subtle decorative dark overlay */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10 dark:from-black/40 dark:via-black/10 dark:to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/80 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm">
            <ShoppingBag className="h-3.5 w-3.5 text-primary" />
            <span>Curated Marketplace</span>
          </div>

          <blockquote className="space-y-2">
            <p className="text-lg xl:text-xl font-bold tracking-tight text-foreground leading-snug">
              “Great finds. Better experiences. Shopping made simple.”
            </p>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-indigo" />
              <span>Thoughtfully selected collections, transparent delivery, and reliable checkout.</span>
            </p>
          </blockquote>
        </div>
      </div>

      {/* 3. Trust Highlights Footer */}
      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-border/40">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-brand-indigo shrink-0" />
          <span className="font-medium">Buyer Protected</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Truck className="h-4 w-4 text-brand-cyan shrink-0" />
          <span className="font-medium">Tracked Shipping</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Zap className="h-4 w-4 text-brand-violet shrink-0" />
          <span className="font-medium">Instant Checkout</span>
        </div>
      </div>
    </div>
  );
};

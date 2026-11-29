import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ROUTES } from '@/routes';

export const PromoBanner: React.FC = () => {
  return (
    <section className="py-12 lg:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-brand-indigo/30 bg-gradient-to-r from-slate-950 via-brand-indigo/90 to-brand-violet/80 p-8 sm:p-12 text-white shadow-2xl">
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-2xl">
              <Badge className="bg-white/15 text-white border-white/25 backdrop-blur-sm">
                <Package className="mr-1.5 h-3.5 w-3.5" />
                Live Catalog & Order Tracking
              </Badge>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                Ready to Check Out with Real-Time Price & Inventory Verification?
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                Explore the complete catalog, manage saved delivery addresses, and monitor order and
                shipment events straight from your account.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                size="lg"
                variant="secondary"
                asChild
                className="rounded-xl font-bold shadow-lg"
              >
                <Link to={ROUTES.CATALOG.ROOT}>
                  <span>Browse Full Catalog</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="rounded-xl border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link to={ROUTES.ORDERS.LIST}>Track Orders</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

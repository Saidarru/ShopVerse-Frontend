import React from 'react';
import { AdminPageHeader } from '@/features/admin/components/AdminPageHeader';
import { AdminDashboardOverview } from '@/features/admin/components/AdminDashboardOverview';

export const AdminDashboardPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Operations Dashboard"
        description="Consolidated service health and cross-domain platform telemetry for ShopVerse administrators."
        badgeText="Admin Console"
        badgeVariant="gradient"
      />
      <AdminDashboardOverview />
    </div>
  );
};

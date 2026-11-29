import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from '@/features/admin/components/AdminSidebar';
import { AdminTopbar } from '@/features/admin/components/AdminTopbar';

export interface AdminLayoutProps {
  children?: React.ReactNode;
}

/**
 * Isolated Admin Operations Console shell wrapping all /admin/* routes.
 * Applies scoped .admin-theme tokens so customer storefront light/dark styles remain unaffected.
 */
export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className="admin-theme min-h-screen flex admin-workspace-surface text-foreground"
      data-testid="admin-layout-root"
    >
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Skip to admin workspace
      </a>

      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0">
        <AdminTopbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6 outline-none"
        >
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
};

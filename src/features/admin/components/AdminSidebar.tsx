import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ADMIN_ROUTES, ROUTES } from '@/routes';
import { ADMIN_NAV_SECTIONS, type AdminNavItem } from './AdminNavigation';

export interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function isNavItemActive(pathname: string, item: AdminNavItem): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return item.matchPrefixes.some((prefix) => {
    if (prefix === ADMIN_ROUTES.ROOT || prefix === ADMIN_ROUTES.DASHBOARD) {
      return clean === ADMIN_ROUTES.ROOT || clean === ADMIN_ROUTES.DASHBOARD;
    }
    return clean === prefix || clean.startsWith(`${prefix}/`);
  });
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const location = useLocation();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const renderNavSections = (isCompact: boolean, onItemClick?: () => void) => (
    <nav
      aria-label="Admin Console Navigation"
      className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
    >
      {ADMIN_NAV_SECTIONS.map((section) => (
        <div key={section.id} className="space-y-1.5">
          {!isCompact && (
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section.label}
            </p>
          )}
          <ul className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(location.pathname, item);
              return (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    onClick={onItemClick}
                    title={isCompact ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
                      active
                        ? 'text-white admin-accent-gradient shadow-sm'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                      isCompact && 'justify-center px-2'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        active ? 'text-white' : 'text-slate-400 group-hover:text-indigo-300'
                      )}
                      aria-hidden="true"
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar Rail */}
      <aside
        data-testid="admin-sidebar-desktop"
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 admin-sidebar-surface border-r transition-[width] duration-200 select-none',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <Link
            to={ADMIN_ROUTES.DASHBOARD}
            className={cn(
              'flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
              collapsed && 'mx-auto'
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl admin-accent-gradient text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-extrabold tracking-tight text-white truncate">
                  ShopVerse
                </div>
                <div className="text-[11px] font-medium text-indigo-300 truncate">
                  Admin Console
                </div>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-slate-800 py-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {renderNavSections(collapsed)}

        <div className="border-t border-slate-800 p-3">
          <Link
            to={ROUTES.HOME}
            title={collapsed ? 'Return to Storefront' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
              collapsed && 'justify-center px-2'
            )}
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            {!collapsed && <span>Back to Storefront</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Admin Navigation"
          data-testid="admin-sidebar-mobile"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col admin-sidebar-surface border-r border-slate-800 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <Link
                to={ADMIN_ROUTES.DASHBOARD}
                onClick={onCloseMobile}
                className="flex items-center gap-2.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl admin-accent-gradient text-white">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">ShopVerse</div>
                  <div className="text-[11px] font-medium text-indigo-300">Admin Console</div>
                </div>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close admin navigation"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {renderNavSections(false, onCloseMobile)}

            <div className="border-t border-slate-800 p-3">
              <Link
                to={ROUTES.HOME}
                onClick={onCloseMobile}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white"
              >
                <ExternalLink className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>Back to Storefront</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

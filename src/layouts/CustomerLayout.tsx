import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  User as UserIcon,
  Menu,
  X,
  Package,
  MapPin,
  LogOut,
  Shield,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SearchModal } from '@/components/common/SearchModal';
import { UserMenu } from '@/features/auth/components/UserMenu';
import { useAuth } from '@/hooks/useAuth';
import { useCart, CartDrawer } from '@/features/cart';
import { AIChatWidget } from '@/features/ai-chat';
import { ROUTES } from '@/routes';
import { toast } from 'sonner';

interface CustomerLayoutProps {
  children: React.ReactNode;
  cartCount?: number;
}

export const CustomerLayout: React.FC<CustomerLayoutProps> = ({
  children,
  cartCount,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();

  const effectiveCartCount = cartCount !== undefined ? cartCount : totalItems;

  const handleCartClick = () => {
    setIsCartOpen(true);
  };

  const handleMobileLogout = async () => {
    setIsMobileMenuOpen(false);
    try {
      await logout();
      toast.success('Signed out successfully');
    } catch {
      toast.warning('Signed out locally. Server could not confirm revocation.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors duration-200">
      {/* Top Banner Notice */}
      <div className="border-b border-border/40 bg-card/60 px-4 py-2 text-center text-xs text-muted-foreground backdrop-blur-sm">
        <div className="container mx-auto flex items-center justify-center gap-2">
          <Badge variant="cyan" className="text-[10px] py-0 px-1.5">
            Live Storefront
          </Badge>
          <span>
            ShopVerse Customer Storefront connected to Spring Cloud Gateway.
          </span>
        </div>
      </div>

      {/* Main Header / Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo & Main Navigation */}
          <div className="flex items-center gap-8">
            <Logo size="md" />

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              <Link
                to="/"
                className={`transition-colors hover:text-brand-indigo ${
                  location.pathname === '/' ? 'text-brand-indigo font-semibold' : 'text-foreground/80'
                }`}
              >
                Home
              </Link>
              <Link
                to="/catalog"
                className={`transition-colors hover:text-brand-indigo ${
                  location.pathname.startsWith('/catalog') || location.pathname.startsWith('/category')
                    ? 'text-brand-indigo font-semibold'
                    : 'text-foreground/80'
                }`}
              >
                Products
              </Link>
              <Link
                to={ROUTES.CART}
                className={`transition-colors hover:text-brand-indigo ${
                  location.pathname === ROUTES.CART
                    ? 'text-brand-indigo font-semibold'
                    : 'text-foreground/80'
                }`}
              >
                Cart
              </Link>
              {isAuthenticated && (
                <Link
                  to={ROUTES.ORDERS.LIST}
                  className={`transition-colors hover:text-brand-indigo ${
                    location.pathname.startsWith('/orders')
                      ? 'text-brand-indigo font-semibold'
                      : 'text-foreground/80'
                  }`}
                >
                  Orders
                </Link>
              )}
            </nav>
          </div>

          {/* Center / Search Quick Button (Desktop) */}
          <div className="hidden lg:flex flex-1 max-w-sm mx-6">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-border bg-card/80 px-3.5 py-2 text-xs text-muted-foreground shadow-sm transition-all hover:border-brand-indigo/50 hover:bg-card"
            >
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4 text-brand-indigo" />
                <span>Search products, models, categories...</span>
              </span>
              <kbd className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Actions, Theme Toggle, Account & Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Search Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchOpen(true)}
              className="lg:hidden rounded-xl"
              aria-label="Open search dialog"
            >
              <Search className="h-5 w-5" />
            </Button>

            {/* Theme Toggle (Light / Dark / System) */}
            <ThemeToggle />

            {/* Shopping Cart Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCartClick}
              className="relative rounded-xl text-foreground/80 hover:text-brand-indigo"
              aria-label="Shopping Cart"
              data-testid="cart-nav-trigger"
            >
              <ShoppingCart className="h-5 w-5" />
              {effectiveCartCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-indigo text-[10px] font-bold text-white shadow-sm"
                  data-testid="cart-badge-count"
                >
                  {effectiveCartCount}
                </span>
              )}
            </Button>

            {/* User Account / Dynamic UserMenu */}
            <UserMenu />

            {/* Mobile Navigation Drawer Hamburger */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden rounded-xl"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-b border-border bg-card/95 px-4 pt-3 pb-6 backdrop-blur-lg animate-in slide-in-from-top-2">
            <div className="flex flex-col space-y-4">
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-sm font-semibold text-foreground hover:text-brand-indigo"
              >
                Home
              </Link>
              <Link
                to="/catalog"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-sm font-semibold text-foreground hover:text-brand-indigo"
              >
                Browse Products
              </Link>
              <Link
                to={ROUTES.CART}
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-sm font-semibold text-foreground hover:text-brand-indigo"
              >
                Shopping Cart
              </Link>

              {/* Mobile Shopping Cart Trigger */}
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsCartOpen(true);
                }}
                className="flex items-center justify-between rounded-lg py-1 text-sm font-semibold text-foreground hover:text-brand-indigo text-left"
                data-testid="mobile-cart-trigger"
              >
                <span className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-brand-indigo" />
                  <span>Shopping Cart</span>
                </span>
                {effectiveCartCount > 0 && (
                  <Badge variant="cyan" className="text-[10px] py-0 px-1.5">
                    {effectiveCartCount}
                  </Badge>
                )}
              </button>

              {/* Mobile User Section */}
              <div className="pt-3 border-t border-border/60">
                {isAuthenticated && user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 px-1 py-1">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-indigo via-brand-violet to-brand-cyan text-xs font-bold text-white shadow-sm">
                        {user.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">
                          {user.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-1">
                      <Link
                        to={ROUTES.AUTH.PROFILE}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
                      >
                        <UserIcon className="h-4 w-4 text-brand-indigo" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        to={ROUTES.ORDERS.LIST}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
                      >
                        <Package className="h-4 w-4 text-brand-violet" />
                        <span>Order History</span>
                      </Link>
                      <Link
                        to={ROUTES.ACCOUNT.ADDRESSES}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
                      >
                        <MapPin className="h-4 w-4 text-brand-cyan" />
                        <span>Saved Addresses</span>
                      </Link>
                      {isAdmin && (
                        <Link
                          to={ROUTES.ADMIN.DASHBOARD}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-brand-indigo hover:bg-accent"
                        >
                          <Shield className="h-4 w-4 text-brand-indigo" />
                          <span>Admin Console</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleMobileLogout}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 text-left w-full"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="rounded-xl text-xs font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Link to={ROUTES.AUTH.LOGIN}>Sign In</Link>
                    </Button>
                    <Button
                      variant="gradient"
                      size="sm"
                      asChild
                      className="rounded-xl text-xs font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Link to={ROUTES.AUTH.REGISTER}>Register</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />

      {/* Floating AI Shopping Assistant (Frontend UI Entry Point for Customer Pages) */}
      <AIChatWidget />

      {/* Global Customer Footer */}
      <footer className="border-t border-border bg-card/60 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
            {/* Col 1 & 2: Brand & Vision */}
            <div className="lg:col-span-2 space-y-4">
              <Logo size="md" />
              <p className="max-w-sm text-xs sm:text-sm text-muted-foreground leading-relaxed">
                ShopVerse is an AI-native e-commerce architecture featuring resilient Spring Boot
                microservices, reactive Spring Cloud Gateway routing, and a tokenized design system.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                  Gateway: :8080
                </Badge>
                <Badge variant="outline" className="text-[11px] font-mono text-muted-foreground">
                  React 19 + Vite 6
                </Badge>
              </div>
            </div>

            {/* Col 3: Storefront */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Storefront
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link to={ROUTES.HOME} className="hover:text-brand-indigo transition-colors">Home</Link></li>
                <li><Link to={ROUTES.CATALOG.ROOT} className="hover:text-brand-indigo transition-colors">Browse Catalog</Link></li>
                <li><Link to={ROUTES.CART} className="hover:text-brand-indigo transition-colors">Shopping Cart</Link></li>
                <li><Link to={ROUTES.CHECKOUT.ROOT} className="hover:text-brand-indigo transition-colors">Checkout</Link></li>
              </ul>
            </div>

            {/* Col 4: Customer Account */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Customer Account
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link to={ROUTES.ORDERS.LIST} className="hover:text-brand-indigo transition-colors">Order History</Link></li>
                <li><Link to={ROUTES.ACCOUNT.ADDRESSES} className="hover:text-brand-indigo transition-colors">Saved Addresses</Link></li>
                <li><Link to={ROUTES.AUTH.PROFILE} className="hover:text-brand-indigo transition-colors">Profile Settings</Link></li>
                <li><Link to={ROUTES.AUTH.LOGIN} className="hover:text-brand-indigo transition-colors">Sign In</Link></li>
              </ul>
            </div>

            {/* Col 5: Architecture & Security */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Platform Capabilities
              </h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>RS256 JWT + HttpOnly Refresh Cookie</li>
                <li>Backend-Validated Stock & Pricing</li>
                <li>Idempotent Order & Payment Saga</li>
                <li>Shipment Timeline Tracking</li>
                <li>Single Gateway Perimeter (:8080)</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-between border-t border-border/50 pt-8 text-xs text-muted-foreground gap-4">
            <p>© {new Date().getFullYear()} ShopVerse. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link to={ROUTES.CATALOG.ROOT} className="hover:text-foreground transition-colors">
                Catalog
              </Link>
              <Link to={ROUTES.ORDERS.LIST} className="hover:text-foreground transition-colors">
                Orders
              </Link>
              <Link to={ROUTES.AUTH.PROFILE} className="hover:text-foreground transition-colors">
                Account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import { AuthPromotionalPanel } from '@/features/auth/components/AuthPromotionalPanel';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes';

/**
 * Customer Registration Page
 * Responsive split-screen authentication architecture:
 * - Desktop: Promotional onboarding showcase on the left (~58%), focused registration form on the right (~42%).
 * - Mobile: Focused single-column form layout with comfortable touch targets and no horizontal overflow.
 * - Viewport-aware layout eliminates unnecessary vertical scrolling at standard desktop resolutions.
 */
export function RegisterPage() {
  const { isAuthenticated, status } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && status !== 'LOADING') {
      navigate(ROUTES.HOME, { replace: true });
    }
  }, [isAuthenticated, status, navigate]);

  return (
    <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-6 xl:gap-12 py-1">
      {/* 1. Left Promotional / Brand Showcase Panel (~58% on Desktop, Hidden on Mobile) */}
      <div className="hidden lg:flex lg:w-[56%] xl:w-[58%] shrink-0">
        <AuthPromotionalPanel mode="register" />
      </div>

      {/* 2. Right Registration Form Panel (~42% on Desktop, 100% on Mobile) */}
      <div className="w-full lg:w-[44%] xl:w-[42%] max-w-md mx-auto">
        <Card className="border-border/80 shadow-2xl backdrop-blur-sm bg-card/95">
          <CardHeader className="space-y-1 pb-2 sm:pb-3 text-center sm:text-left">
            <CardTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Create an account
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Enter your details to create your ShopVerse account and begin exploring.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <RegisterForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

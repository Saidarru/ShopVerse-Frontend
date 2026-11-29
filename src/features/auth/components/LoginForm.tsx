import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { loginSchema, type LoginFormData } from '../schemas/authSchemas';
import { extractAuthErrorMessage } from '../utils/authErrors';
import { ROUTES } from '@/routes';
import { getSafeRedirectDestination } from '../utils/redirectSanitizer';

export interface LoginFormProps {
  onSuccess?: () => void;
  className?: string;
}

export function LoginForm({ onSuccess, className = '' }: LoginFormProps) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extract safe return path from router location state or query parameter (defaulting to Home)
  const destination = getSafeRedirectDestination(location, ROUTES.HOME);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setErrorMessage(null);
    try {
      await login(data);
      if (onSuccess) {
        onSuccess();
      } else {
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setErrorMessage(
        extractAuthErrorMessage(
          err,
          'Failed to sign in. Please verify your credentials and try again.'
        )
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={`space-y-3 sm:space-y-3.5 ${className}`}
      noValidate
      aria-label="Customer Login Form"
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-2.5 sm:p-3 text-xs sm:text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="leading-tight">{errorMessage}</div>
        </div>
      )}

      <div>
        <label
          htmlFor="login-email"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Email Address
        </label>
        <Input
          id="login-email"
          type="email"
          placeholder="name@example.com"
          autoComplete="email"
          className="h-10 sm:h-11 text-xs sm:text-sm"
          error={errors.email?.message}
          aria-invalid={!!errors.email}
          {...register('email')}
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Password
        </label>
        <Input
          id="login-password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="current-password"
          className="h-10 sm:h-11 text-xs sm:text-sm"
          error={errors.password?.message}
          aria-invalid={!!errors.password}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="p-1 text-muted-foreground transition-colors hover:text-foreground focus:outline-none"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
          {...register('password')}
        />
      </div>

      <Button
        type="submit"
        variant="gradient"
        className="h-10 sm:h-11 w-full text-sm sm:text-base font-semibold shadow-md"
        isLoading={isSubmitting}
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Signing In...' : 'Sign In'}
      </Button>

      <div className="pt-1.5 text-center text-xs sm:text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          to={ROUTES.AUTH.REGISTER}
          className="font-semibold text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded"
        >
          Create an account
        </Link>
      </div>
    </form>
  );
}

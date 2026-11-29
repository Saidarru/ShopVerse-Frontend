import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { authApi } from '../api/authApi';
import { registerSchema, type RegisterFormData } from '../schemas/authSchemas';
import { extractAuthErrorMessage } from '../utils/authErrors';
import { ROUTES } from '@/routes';

export interface RegisterFormProps {
  onSuccess?: () => void;
  className?: string;
}

export function RegisterForm({ onSuccess, className = '' }: RegisterFormProps) {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registeredName, setRegisteredName] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setErrorMessage(null);
    try {
      const response = await authApi.register(data);
      setRegisteredName(response.name || data.name);
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      setErrorMessage(
        extractAuthErrorMessage(
          err,
          'Registration failed. Please check your information and try again.'
        )
      );
    }
  };

  // When registration succeeds, display a clean confirmation with action to sign in
  if (registeredName) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`space-y-4 text-center ${className}`}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-lg sm:text-xl font-bold text-foreground">
            Account Created Successfully!
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Welcome to ShopVerse,{' '}
            <span className="font-semibold text-foreground">{registeredName}</span>.
            Your account is ready. Please sign in to start exploring.
          </p>
        </div>
        <Button
          type="button"
          variant="gradient"
          className="h-10 sm:h-11 w-full text-sm sm:text-base font-semibold shadow-md"
          onClick={() => navigate(ROUTES.AUTH.LOGIN)}
        >
          Proceed to Sign In
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={`space-y-2.5 sm:space-y-3 ${className}`}
      noValidate
      aria-label="Customer Registration Form"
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
          htmlFor="register-name"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Full Name
        </label>
        <Input
          id="register-name"
          type="text"
          placeholder="Jane Doe"
          autoComplete="name"
          className="h-10 sm:h-11 text-xs sm:text-sm"
          error={errors.name?.message}
          aria-invalid={!!errors.name}
          {...register('name')}
        />
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Email Address
        </label>
        <Input
          id="register-email"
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
          htmlFor="register-phone"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Phone Number
        </label>
        <Input
          id="register-phone"
          type="tel"
          placeholder="+1 555 123 4567"
          autoComplete="tel"
          className="h-10 sm:h-11 text-xs sm:text-sm"
          error={errors.phone?.message}
          aria-invalid={!!errors.phone}
          {...register('phone')}
        />
      </div>

      <div>
        <label
          htmlFor="register-password"
          className="mb-1 block text-xs sm:text-sm font-medium text-foreground"
        >
          Password (min. 8 characters)
        </label>
        <Input
          id="register-password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="new-password"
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
        {isSubmitting ? 'Creating Account...' : 'Create Account'}
      </Button>

      <div className="pt-1 text-center text-xs sm:text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          to={ROUTES.AUTH.LOGIN}
          className="font-semibold text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded"
        >
          Sign in
        </Link>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '../api/authApi';
import {
  profileUpdateSchema,
  type ProfileUpdateFormData,
} from '../schemas/authSchemas';
import { extractAuthErrorMessage } from '../utils/authErrors';

export interface ProfileEditFormProps {
  onSuccess?: () => void;
  className?: string;
}

export function ProfileEditForm({ onSuccess, className = '' }: ProfileEditFormProps) {
  const { user, updateUser } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateFormData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  if (!user) {
    return null;
  }

  const onSubmit = async (data: ProfileUpdateFormData) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    // Build update payload containing only dirty/modified fields
    const payload: { name?: string; phone?: string } = {};
    if (data.name !== undefined && data.name.trim() !== '') {
      payload.name = data.name.trim();
    }
    if (data.phone !== undefined) {
      payload.phone = data.phone.trim();
    }

    try {
      const updatedUser = await authApi.updateProfile(user.id, payload);
      updateUser(updatedUser);
      setSuccessMessage('Profile updated successfully.');
      toast.success('Your profile details have been updated.');
      reset({
        name: updatedUser.name,
        phone: updatedUser.phone,
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      const msg = extractAuthErrorMessage(
        err,
        'Failed to update profile. Please verify your entries and try again.'
      );
      setErrorMessage(msg);
      toast.error(msg);
    }
  };

  const handleReset = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    reset({
      name: user.name,
      phone: user.phone,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={`space-y-4 ${className}`}
      noValidate
      aria-label="Customer Profile Edit Form"
    >
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="leading-tight">{errorMessage}</div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3.5 text-sm text-emerald-600 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="leading-tight">{successMessage}</div>
        </div>
      )}

      <div>
        <label
          htmlFor="profile-name"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Full Name
        </label>
        <Input
          id="profile-name"
          type="text"
          placeholder="Your full name"
          autoComplete="name"
          error={errors.name?.message}
          aria-invalid={!!errors.name}
          {...register('name')}
        />
      </div>

      <div>
        <label
          htmlFor="profile-phone"
          className="mb-1.5 block text-sm font-medium text-foreground"
        >
          Contact Phone Number
        </label>
        <Input
          id="profile-phone"
          type="tel"
          placeholder="+1 555 123 4567"
          autoComplete="tel"
          error={errors.phone?.message}
          aria-invalid={!!errors.phone}
          {...register('phone')}
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          variant="gradient"
          className="font-semibold shadow-sm"
          isLoading={isSubmitting}
          disabled={isSubmitting || !isDirty}
        >
          {isSubmitting ? 'Saving Changes...' : 'Save Changes'}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          disabled={isSubmitting || !isDirty}
        >
          Reset
        </Button>
      </div>
    </form>
  );
}

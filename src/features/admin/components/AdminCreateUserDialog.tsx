import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, ShieldAlert, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { useAdminCreateUser } from '../hooks/useAdminUsers';
import {
  adminCreateUserSchema,
  type AdminCreateUserFormValues,
} from '../schemas/adminUserSchemas';
import { parseAdminError } from '../utils/adminErrorParser';

export interface AdminCreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (userId: number) => void;
}

export const AdminCreateUserDialog: React.FC<AdminCreateUserDialogProps> = ({
  open,
  onOpenChange,
  onCreated,
}) => {
  const createUser = useAdminCreateUser();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AdminCreateUserFormValues>({
    resolver: zodResolver(adminCreateUserSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({ name: '', email: '', phone: '', password: '' });
      setServerError(null);
      createUser.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reset]);

  const onSubmit = async (values: AdminCreateUserFormValues) => {
    setServerError(null);
    try {
      const created = await createUser.mutateAsync(values);
      onOpenChange(false);
      onCreated?.(created.id);
    } catch (err) {
      const parsed = parseAdminError(err, 'Could not create customer account.');
      setServerError(parsed.message);
      for (const [field, reason] of Object.entries(parsed.fieldErrors)) {
        if (field === 'name' || field === 'email' || field === 'phone' || field === 'password') {
          setError(field, { type: 'server', message: reason });
        }
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !createUser.isPending && onOpenChange(next)}>
      <DialogContent className="admin-theme bg-white text-foreground border-border sm:max-w-lg">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Create Customer Account
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Provision a new verified ShopVerse customer account via Admin User Service.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
            <ShieldAlert className="h-4 w-4 text-indigo-700 shrink-0 mt-0.5" />
            <span>
              Created accounts are always assigned standard customer (<strong>USER</strong>)
              permissions; role escalation is disabled by platform security policy.
            </span>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="create-user-name" className="text-xs font-semibold text-foreground">
                Full Name
              </label>
              <Input
                id="create-user-name"
                placeholder="Jane Doe"
                disabled={createUser.isPending}
                error={errors.name?.message}
                className="border-slate-300 bg-white"
                {...register('name')}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="create-user-email" className="text-xs font-semibold text-foreground">
                Email Address
              </label>
              <Input
                id="create-user-email"
                type="email"
                placeholder="jane.doe@example.com"
                disabled={createUser.isPending}
                error={errors.email?.message}
                className="border-slate-300 bg-white"
                {...register('email')}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="create-user-phone" className="text-xs font-semibold text-foreground">
                Phone Number
              </label>
              <Input
                id="create-user-phone"
                type="tel"
                placeholder="+15550199283"
                disabled={createUser.isPending}
                error={errors.phone?.message}
                className="border-slate-300 bg-white"
                {...register('phone')}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="create-user-password" className="text-xs font-semibold text-foreground">
                Initial Password
              </label>
              <Input
                id="create-user-password"
                type="password"
                placeholder="Minimum 8 characters"
                disabled={createUser.isPending}
                error={errors.password?.message}
                className="border-slate-300 bg-white"
                {...register('password')}
              />
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
            >
              {serverError}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={createUser.isPending}
              onClick={() => onOpenChange(false)}
              className="bg-white"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Create Customer Account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

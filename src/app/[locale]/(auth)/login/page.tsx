'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Link, useRouter } from '@/i18n/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { createClient } from '@/lib/supabase/client';
import { mapAuthError } from '@/lib/auth-errors';
import { createAuthSchemas, type LoginInput } from '@/lib/validation';

export default function LoginPage() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const schemas = React.useMemo(() => createAuthSchemas((key) => t(key)), [t]);
  const form = useForm<LoginInput>({
    resolver: zodResolver(schemas.loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const rawNext = searchParams.get('next') ?? null;
  const nextPath =
    rawNext && /^\/(ar|en)(\/|$)/.test(rawNext) ? rawNext.slice(3) || '/' : rawNext;

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setServerError(mapAuthError(error.message));
      return;
    }

    toast.success(t('auth.welcomeBack'));
    router.push((nextPath as '/' | undefined) ?? '/');
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('auth.loginTitle')}</CardTitle>
        <CardDescription>{t('auth.loginSubtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        {serverError && (
          <div className="mb-4">
            <Alert variant="error">{serverError}</Alert>
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <div>
            <Label htmlFor="email" required>
              {t('auth.email')}
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              dir="ltr"
              invalid={!!form.formState.errors.email}
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="mt-1 text-xs text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="password" required>
              {t('auth.password')}
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              invalid={!!form.formState.errors.password}
              {...form.register('password')}
            />
            {form.formState.errors.password && (
              <p className="mt-1 text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[hsl(var(--primary))]"
                {...form.register('rememberMe')}
              />
              {t('auth.rememberMe')}
            </label>
            <Link href="/forgot-password" className="text-sm text-primary hover:underline">
              {t('auth.forgotPassword')}
            </Link>
          </div>

          <Button type="submit" loading={form.formState.isSubmitting} className="w-full">
            {t('auth.loginCta')}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="font-medium text-primary hover:underline">
            {t('auth.registerCta')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

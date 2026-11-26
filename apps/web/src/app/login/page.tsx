import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { appConfig } from '@/config/app';
import { privacyConfig } from '@/config/privacy';
import { LoginForm } from '@/features/auth/login-form';
import { initials } from '@/lib/format';

export const metadata: Metadata = { title: 'Inicia Sesión' };

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md rounded-xl border bg-card px-6 py-10 shadow-sm sm:px-10">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span
            className="flex size-14 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
            aria-hidden
          >
            {initials(appConfig.name)}
          </span>
          <p className="text-sm font-medium text-muted-foreground">{appConfig.name}</p>
          <h1 className="text-4xl font-bold tracking-tight">Inicia Sesión</h1>
          <p className="text-sm text-muted-foreground">Ingresa a tu cuenta para continuar</p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          {privacyConfig.loginNotice}{' '}
          <Link
            href="/privacidad"
            className="font-medium text-foreground underline underline-offset-4"
          >
            {privacyConfig.loginNoticeLink}
          </Link>
        </p>
      </div>
    </main>
  );
}

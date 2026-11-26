'use client';

import { CloudOff, Loader2, RotateCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  message?: string;
  /** Acción de "Reintentar". Por defecto vuelve a renderizar la ruta en el servidor. */
  onRetry?: () => void;
  /** Ocupa toda la pantalla (cuando no hay AppShell, por ejemplo si falla el layout). */
  fullScreen?: boolean;
}

/** Estado de error amigable con "Reintentar": API caído, error de una página, etc. */
export function ErrorState({
  title = 'Algo salió mal',
  message = 'Ocurrió un error inesperado. Intenta de nuevo en unos segundos.',
  onRetry,
  fullScreen = false,
}: ErrorStateProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const retry = () => startTransition(() => (onRetry ? onRetry() : router.refresh()));

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 px-6 py-16 text-center',
        fullScreen && 'min-h-svh bg-muted/40',
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <CloudOff className="size-6" aria-hidden />
      </span>
      <div className="grid max-w-md gap-1">
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <Button onClick={retry} disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />}
        Reintentar
      </Button>
    </div>
  );
}

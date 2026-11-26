'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ErrorState } from './error-state';

const POLL_MS = 3_000;
/** Un API en un plan gratuito puede tardar alrededor de un minuto en arrancar. */
const GIVE_UP_MS = 90_000;

/**
 * El API no responde: en lugar de fallar, se asume que puede estar arrancando (por
 * ejemplo un hosting gratuito que lo apaga por inactividad). Consulta la salud cada
 * pocos segundos y recarga sola en cuanto responde; pasado un tiempo muestra el error
 * con "Reintentar".
 */
export function ServerWaking() {
  const router = useRouter();
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [gaveUp, setGaveUp] = useState(false);

  const restart = useCallback(() => {
    setGaveUp(false);
    setStartedAt(Date.now());
  }, []);

  useEffect(() => {
    if (gaveUp) return;
    let cancelled = false;
    const check = async () => {
      const response = await fetch('/api/health', { cache: 'no-store' }).catch(() => null);
      if (cancelled) return;
      if (response?.ok) {
        clearInterval(timer);
        router.refresh();
      } else if (Date.now() - startedAt > GIVE_UP_MS) {
        clearInterval(timer);
        setGaveUp(true);
      }
    };
    const timer = setInterval(() => void check(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [gaveUp, startedAt, router]);

  if (gaveUp) {
    return (
      <ErrorState
        fullScreen
        title="Servidor no disponible"
        message="El servidor no respondió. Revisa tu conexión o intenta de nuevo en unos minutos."
        onRetry={restart}
      />
    );
  }

  return (
    <div
      role="status"
      className="flex min-h-svh flex-col items-center justify-center gap-4 bg-muted/40 px-6 text-center"
    >
      <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
      <div className="grid max-w-md gap-1">
        <h1 className="text-lg font-semibold">Despertando el servidor…</h1>
        <p className="text-sm text-muted-foreground">
          Si estuvo un rato sin uso puede tardar hasta un minuto. La página se actualiza sola en
          cuanto responda.
        </p>
      </div>
    </div>
  );
}

'use client';

import { ErrorState } from '@/components/feedback/error-state';

/**
 * Error de una página del panel. Se muestra dentro del AppShell (el layout sigue en pie).
 * En producción Next oculta el mensaje de los errores de servidor, así que se usa uno genérico.
 */
export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorState
      title="No se pudo cargar esta página"
      message="Puede que el servidor no esté disponible en este momento. Intenta de nuevo en unos segundos."
      onRetry={retry}
    />
  );
}

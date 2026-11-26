'use client';

import './globals.css';
import { ErrorState } from '@/components/feedback/error-state';
import { appConfig } from '@/config/app';

/** Último recurso: errores del layout raíz. Reemplaza al layout, por eso define `<html>` y `<body>`. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es">
      <body className="antialiased">
        <title>{`Error · ${appConfig.name}`}</title>
        <ErrorState
          fullScreen
          title="La aplicación tuvo un problema"
          message="Puede que el servidor no esté disponible en este momento. Intenta de nuevo en unos segundos."
          onRetry={retry}
        />
      </body>
    </html>
  );
}

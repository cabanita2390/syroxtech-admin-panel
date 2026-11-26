import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { ErrorState } from '@/components/feedback/error-state';
import { ApiError } from '@/lib/api/errors';
import { serverApiFetch } from '@/lib/api/server';
import type { SessionUser } from '@/lib/auth/session';

/** Layout de las rutas protegidas: valida la sesión contra el API (`/auth/me`). */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  let user: SessionUser;
  try {
    user = await serverApiFetch<SessionUser>('/auth/me');
  } catch (error) {
    // Token inválido o expirado: se borra la cookie (route handler) y se vuelve al login.
    if (error instanceof ApiError && error.status === 401) redirect('/api/auth/logout');
    // Un error en este layout no lo atrapa `(panel)/error.tsx` (es del mismo segmento):
    // si el API está caído se muestra el estado aquí en vez de tirar abajo la app.
    if (error instanceof ApiError && error.isUnavailable) {
      return <ErrorState fullScreen title="Servidor no disponible" message={error.message} />;
    }
    throw error;
  }

  return <AppShell user={user}>{children}</AppShell>;
}

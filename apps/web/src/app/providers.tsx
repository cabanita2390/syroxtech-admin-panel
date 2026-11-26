'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ApiError } from '@/lib/api/errors';

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Sin reintentos para 4xx ni con el API caído (502/503/504): la tabla muestra su
        // estado de error con "Reintentar" al instante. Otros 5xx o fallas de red: 1 reintento.
        retry: (failureCount, error) =>
          !(error instanceof ApiError && (error.status < 500 || error.isUnavailable)) &&
          failureCount < 1,
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      <Toaster richColors closeButton position="top-right" />
    </QueryClientProvider>
  );
}

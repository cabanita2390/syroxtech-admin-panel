'use client';

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface ApiMutationOptions<TVariables, TData> {
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Toast al terminar bien. Puede depender de la respuesta. */
  successMessage?: string | ((data: TData) => string);
  /** Queries a invalidar (refrescar) al terminar bien. */
  invalidate?: QueryKey[];
}

/**
 * Mutación estándar del panel: toast de éxito e invalidación de queries.
 * Los errores no se muestran aquí: los maneja quien llama (`Form` mapea los errores
 * de validación a cada campo y `ConfirmDialog` muestra el mensaje del 409),
 * para no duplicar avisos.
 */
export function useApiMutation<TVariables, TData = unknown>({
  mutationFn,
  successMessage,
  invalidate = [],
}: ApiMutationOptions<TVariables, TData>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data) => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) {
        toast.success(typeof successMessage === 'function' ? successMessage(data) : successMessage);
      }
    },
  });
}

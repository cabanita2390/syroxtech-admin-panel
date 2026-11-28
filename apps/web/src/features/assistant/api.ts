'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProductInput } from '@/features/products/api';
import type { SaleInput } from '@/features/sales/api';
import { api } from '@/lib/api/client';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ProposalBase {
  summary: string;
}

/** Acción que propone la IA: el panel la muestra y el usuario la revisa y confirma. */
export type AssistantProposal =
  | (ProposalBase & {
      type: 'product';
      payload: Omit<ProductInput, 'imageUrl'>;
      display: {
        brand: { id: string; name: string };
        category: { id: string; name: string } | null;
      };
    })
  | (ProposalBase & {
      type: 'sale';
      payload: SaleInput;
      estimatedTotal: number;
      display: { products: { id: string; name: string; price: number }[] };
    });

export interface AssistantUsage {
  remainingToday: number;
  dailyLimit: number;
}

export interface AssistantChatResponse {
  reply: string;
  proposals: AssistantProposal[];
  usage: AssistantUsage;
}

export interface AssistantStatus {
  enabled: boolean;
  usage: AssistantUsage;
}

const statusKey = ['assistant', 'status'] as const;

/** Si el asistente está habilitado (hay clave en el API) y cuántos mensajes quedan hoy. */
export function useAssistantStatus(enabled: boolean) {
  return useQuery({
    queryKey: statusKey,
    queryFn: () => api.get<AssistantStatus>('/assistant/status'),
    enabled,
    staleTime: 60_000,
  });
}

export function useAssistantChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messages: ChatMessage[]) =>
      api.post<AssistantChatResponse>('/assistant/chat', { messages }),
    onSuccess: (response) => {
      queryClient.setQueryData<AssistantStatus>(statusKey, (prev) =>
        prev ? { ...prev, usage: response.usage } : prev,
      );
    },
  });
}

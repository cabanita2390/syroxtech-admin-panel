'use client';

import { ArrowUp, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, getErrorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import {
  type AssistantProposal,
  type ChatMessage,
  useAssistantChat,
  useAssistantStatus,
} from './api';
import { ProposalCard, type ProposalState } from './proposal-card';
import { SimpleMarkdown } from './simple-markdown';

const SUGGESTIONS = [
  '¿Cómo voy este mes comparado con el anterior?',
  '¿Qué producto debería promocionar?',
  '¿Quiénes son mis mejores clientes?',
  'Crea un producto: Tenis Nube, para mujer, $1,199, marca Adidas',
  'Registra una venta para Ana Torres (ana.torres@example.com): 1 Tenis Runner Pro con tarjeta',
];

/** Mensajes que se envían al API (el servidor igual recorta el historial). */
const HISTORY_SENT = 10;
const MAX_LENGTH = 2000;

interface Entry {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  /** Avisos locales (confirmaciones) que no se envían al modelo. */
  local?: boolean;
  error?: boolean;
  proposals?: { proposal: AssistantProposal; state: ProposalState }[];
}

let nextId = 1;

/**
 * Asistente de IA en un panel lateral. El estado vive fuera del `SheetContent`, así la
 * conversación se conserva al cerrar el panel o navegar entre páginas.
 */
export function AssistantPanel({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState('');
  const status = useAssistantStatus(open);
  const chat = useAssistantChat();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [entries, chat.isPending, open]);

  const disabled = status.data?.enabled === false;
  const remaining = status.data?.usage.remainingToday;

  const send = (text: string) => {
    const content = text.trim();
    if (!content || chat.isPending) return;
    const userEntry: Entry = { id: nextId++, role: 'user', content };
    const history: ChatMessage[] = [...entries, userEntry]
      .filter((entry) => !entry.local && !entry.error)
      .slice(-HISTORY_SENT)
      .map(({ role, content }) => ({ role, content }));
    // El historial debe empezar con un mensaje del usuario.
    while (history.length > 0 && history[0].role !== 'user') history.shift();

    setEntries((prev) => [...prev, userEntry]);
    setDraft('');
    chat.mutate(history, {
      onSuccess: (response) =>
        setEntries((prev) => [
          ...prev,
          {
            id: nextId++,
            role: 'assistant',
            content: response.reply,
            proposals: response.proposals.map((proposal) => ({ proposal, state: 'pending' })),
          },
        ]),
      onError: (error) =>
        setEntries((prev) => [
          ...prev,
          {
            id: nextId++,
            role: 'assistant',
            error: true,
            content:
              error instanceof ApiError && error.status === 429
                ? error.message
                : `No pude responder: ${getErrorMessage(error)}`,
          },
        ]),
    });
  };

  const setProposalState = (entryId: number, index: number, state: ProposalState) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === entryId && entry.proposals
          ? {
              ...entry,
              proposals: entry.proposals.map((p, i) => (i === index ? { ...p, state } : p)),
            }
          : entry,
      ),
    );

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-4" /> Asistente
          </SheetTitle>
          <SheetDescription>
            Pregunta por tus ventas, productos y clientes, o pídele que prepare una venta o un
            producto.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
          {disabled ? (
            <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              El asistente de IA no está disponible en este entorno (falta configurar la clave del
              proveedor). El resto del panel funciona con normalidad.
            </p>
          ) : entries.length === 0 ? (
            <div className="grid gap-2">
              <p className="text-sm text-muted-foreground">Prueba con:</p>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : (
            <ol className="grid gap-4">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className={cn('grid gap-2', entry.role === 'user' && 'justify-items-end')}
                >
                  <div
                    className={cn(
                      'max-w-[90%] rounded-lg px-3 py-2 text-sm leading-relaxed',
                      entry.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : entry.error
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-muted',
                    )}
                  >
                    {entry.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{entry.content}</p>
                    ) : (
                      <SimpleMarkdown text={entry.content} />
                    )}
                  </div>
                  {entry.proposals?.map(({ proposal, state }, index) => (
                    <div key={index} className="max-w-[90%]">
                      <ProposalCard
                        proposal={proposal}
                        state={state}
                        onDiscard={() => setProposalState(entry.id, index, 'discarded')}
                        onConfirmed={(message) => {
                          setProposalState(entry.id, index, 'confirmed');
                          setEntries((prev) => [
                            ...prev,
                            { id: nextId++, role: 'assistant', content: message, local: true },
                          ]);
                        }}
                      />
                    </div>
                  ))}
                </li>
              ))}
              {chat.isPending && (
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Pensando…
                </li>
              )}
            </ol>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={onSubmit} className="grid gap-2 border-t p-4">
          <div className="relative">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Escribe tu pregunta…"
              aria-label="Mensaje para el asistente"
              maxLength={MAX_LENGTH}
              rows={2}
              disabled={disabled}
              className="resize-none pr-12"
            />
            <Button
              type="submit"
              size="icon"
              className="absolute right-2 bottom-2 size-8"
              disabled={disabled || chat.isPending || draft.trim() === ''}
              aria-label="Enviar"
            >
              <ArrowUp className="size-4" />
            </Button>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Respuestas generadas por IA a partir de los datos de tu tienda.</span>
            {entries.length > 0 ? (
              <button
                type="button"
                onClick={() => setEntries([])}
                className="flex shrink-0 items-center gap-1 hover:text-foreground"
              >
                <RotateCcw className="size-3" /> Nueva
              </button>
            ) : (
              remaining !== undefined && <span className="shrink-0">{remaining} restantes hoy</span>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

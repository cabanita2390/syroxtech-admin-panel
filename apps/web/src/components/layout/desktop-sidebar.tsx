'use client';

import { PanelLeftClose, PanelLeftOpen, Pin } from 'lucide-react';
import Link from 'next/link';
import { type FocusEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app';
import { HOME_ROUTE } from '@/config/navigation';
import { cn } from '@/lib/utils';
import { SidebarNav } from './app-sidebar';

const PINNED_KEY = 'sidebar-pinned';
/** Demora antes de abrir con el mouse: evita aperturas al cruzar el menú de pasada. */
const HOVER_OPEN_DELAY = 200;

/** Preferencia "menú fijado abierto", recordada en localStorage (por defecto, fijado). */
function usePinnedPreference() {
  const pinned = useSyncExternalStore(
    (notify) => {
      window.addEventListener('storage', notify);
      return () => window.removeEventListener('storage', notify);
    },
    () => localStorage.getItem(PINNED_KEY) !== '0',
    () => true,
  );
  const setPinned = (value: boolean) => {
    localStorage.setItem(PINNED_KEY, value ? '1' : '0');
    window.dispatchEvent(new StorageEvent('storage', { key: PINNED_KEY }));
  };
  return [pinned, setPinned] as const;
}

/**
 * Sidebar de escritorio. Fijado: ocupa su ancho completo. Colapsado: solo iconos (con tooltip)
 * y, al pasar el mouse o al entrar con el teclado, se abre **encima** del contenido sin moverlo.
 */
export function DesktopSidebar() {
  const [pinned, setPinned] = usePinnedPreference();
  const [peek, setPeek] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const expanded = pinned || peek;

  const cancelTimer = () => window.clearTimeout(timer.current);
  useEffect(() => cancelTimer, []);

  const openSoon = () => {
    if (pinned) return;
    cancelTimer();
    timer.current = window.setTimeout(() => setPeek(true), HOVER_OPEN_DELAY);
  };
  const close = () => {
    cancelTimer();
    setPeek(false);
  };
  // El foco de teclado abre al instante y se cierra cuando el foco sale del menú.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  };

  return (
    // El `aside` reserva el espacio en el layout; el panel interno es el que se ensancha.
    <aside
      className={cn(
        'sticky top-0 z-30 hidden h-svh shrink-0 transition-[width] duration-200 motion-reduce:transition-none md:block',
        pinned ? 'w-64' : 'w-16',
      )}
    >
      <div
        data-expanded={expanded}
        onMouseEnter={openSoon}
        onMouseLeave={close}
        onFocus={() => !pinned && setPeek(true)}
        onBlur={onBlur}
        onKeyDown={(event) => event.key === 'Escape' && close()}
        className={cn(
          'absolute inset-y-0 left-0 flex flex-col overflow-hidden border-r bg-sidebar transition-[width,box-shadow] duration-200 motion-reduce:transition-none',
          expanded ? 'w-64' : 'w-16',
          peek && !pinned && 'shadow-xl',
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b px-4',
            expanded ? 'justify-between' : 'justify-center px-0',
          )}
        >
          {expanded && (
            <Link
              href={HOME_ROUTE}
              className="truncate text-lg font-semibold tracking-tight whitespace-nowrap"
            >
              {appConfig.name}
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            onClick={() => {
              setPinned(!pinned);
              close();
            }}
            aria-label={pinned ? 'Colapsar menú' : 'Fijar menú abierto'}
            aria-pressed={pinned}
            title={pinned ? 'Colapsar menú' : 'Fijar menú abierto'}
          >
            {pinned ? (
              <PanelLeftClose className="size-4" />
            ) : peek ? (
              <Pin className="size-4" />
            ) : (
              <PanelLeftOpen className="size-4" />
            )}
          </Button>
        </div>
        <SidebarNav collapsed={!expanded} />
      </div>
    </aside>
  );
}

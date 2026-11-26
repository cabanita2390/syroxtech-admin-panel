'use client';

import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { appConfig } from '@/config/app';
import { HOME_ROUTE } from '@/config/navigation';
import { cn } from '@/lib/utils';
import { SidebarNav } from './app-sidebar';
import { Breadcrumbs } from './breadcrumbs';
import { type CurrentUser, UserMenu } from './user-menu';

const COLLAPSED_KEY = 'sidebar-collapsed';

/** Preferencia del sidebar colapsado, persistida en localStorage. */
function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(
    (notify) => {
      window.addEventListener('storage', notify);
      return () => window.removeEventListener('storage', notify);
    },
    () => localStorage.getItem(COLLAPSED_KEY) === '1',
    () => false,
  );
  const setCollapsed = (value: boolean) => {
    localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0');
    window.dispatchEvent(new StorageEvent('storage', { key: COLLAPSED_KEY }));
  };
  return [collapsed, setCollapsed] as const;
}

/**
 * Red de seguridad para "atrás" después de salir: si el navegador restaura el panel desde
 * el bfcache, se recarga para que la sesión vuelva a validarse (proxy + `/auth/me`).
 */
function useRevalidateOnBfcacheRestore() {
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
}

/** Estructura del panel: sidebar colapsable (o drawer en móvil), topbar y contenido. */
export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  useRevalidateOnBfcacheRestore();

  return (
    <div className="flex min-h-svh">
      <aside
        className={cn(
          'sticky top-0 hidden h-svh shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 md:flex',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b px-4',
            collapsed ? 'justify-center px-0' : 'justify-between',
          )}
        >
          {!collapsed && (
            <Link href={HOME_ROUTE} className="truncate text-lg font-semibold tracking-tight">
              {appConfig.name}
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </Button>
        </div>
        <SidebarNav collapsed={collapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menú">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetHeader className="h-16 justify-center border-b">
                <SheetTitle>{appConfig.name}</SheetTitle>
              </SheetHeader>
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="min-w-0 flex-1">
            <Breadcrumbs />
          </div>
          <UserMenu user={user} />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

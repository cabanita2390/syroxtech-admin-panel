'use client';

import { Menu, Sparkles } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { appConfig } from '@/config/app';
import { AssistantPanel } from '@/features/assistant/assistant-panel';
import { SidebarNav } from './app-sidebar';
import { Breadcrumbs } from './breadcrumbs';
import { DesktopSidebar } from './desktop-sidebar';
import { ThemeToggle } from './theme-toggle';
import { type CurrentUser, UserMenu } from './user-menu';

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

/** Estructura del panel: sidebar (o drawer en móvil), topbar y contenido. */
export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  useRevalidateOnBfcacheRestore();

  return (
    <div className="flex min-h-svh">
      <DesktopSidebar />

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
          <Button variant="outline" size="sm" onClick={() => setAssistantOpen(true)}>
            <Sparkles className="size-4" />
            <span className="hidden sm:inline">Asistente</span>
          </Button>
          <ThemeToggle />
          <UserMenu user={user} />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8">{children}</main>
        <AssistantPanel open={assistantOpen} onOpenChange={setAssistantOpen} />
      </div>
    </div>
  );
}

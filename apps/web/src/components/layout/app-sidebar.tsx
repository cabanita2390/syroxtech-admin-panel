'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { navigation } from '@/config/navigation';
import { cn } from '@/lib/utils';

/** Navegación del panel, leída de `config/navigation.ts`. El ítem activo sale de la ruta. */
export function SidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal" className="grid gap-1 p-2">
      {navigation.map(({ title, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const link = (
          <Link
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              active && 'bg-sidebar-accent text-sidebar-accent-foreground',
              collapsed && 'justify-center px-0',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className={cn('whitespace-nowrap', collapsed && 'sr-only')}>{title}</span>
          </Link>
        );

        // Estructura estable (siempre con Tooltip): si cambiara al colapsar, el enlace se volvería
        // a montar y perdería el foco. El contenido del tooltip solo existe con el menú colapsado.
        return (
          <Tooltip key={href}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            {collapsed && <TooltipContent side="right">{title}</TooltipContent>}
          </Tooltip>
        );
      })}
    </nav>
  );
}

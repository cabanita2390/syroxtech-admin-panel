'use client';

import { ChevronRight } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import { HOME_ROUTE, navigation, segmentLabels } from '@/config/navigation';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Breadcrumbs automáticos a partir de la ruta y de `config/navigation.ts`. */
export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = segments
    .map((segment, index) => {
      const href = `/${segments.slice(0, index + 1).join('/')}`;
      const label = navigation.find((item) => item.href === href)?.title ?? segmentLabels[segment];
      return label && !UUID.test(segment) ? { href, label } : null;
    })
    .filter((crumb): crumb is { href: string; label: string } => crumb !== null);

  return (
    <nav aria-label="Ruta de navegación" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          {crumbs.length === 0 ? (
            <span aria-current="page" className="font-medium text-foreground">
              Inicio
            </span>
          ) : (
            <Link href={HOME_ROUTE} className="hover:text-foreground">
              Inicio
            </Link>
          )}
        </li>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.href}>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden />
              <li className="truncate">
                {last ? (
                  <span aria-current="page" className="font-medium text-foreground">
                    {crumb.label}
                  </span>
                ) : (
                  <Link href={crumb.href as Route} className="hover:text-foreground">
                    {crumb.label}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

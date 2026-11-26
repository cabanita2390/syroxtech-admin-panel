import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { HOME_ROUTE } from '@/config/navigation';

export const metadata: Metadata = { title: 'Página no encontrada' };

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-muted/40 px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <SearchX className="size-6" aria-hidden />
      </span>
      <div className="grid gap-1">
        <h1 className="text-lg font-semibold">Página no encontrada</h1>
        <p className="text-sm text-muted-foreground">La dirección no existe o fue movida.</p>
      </div>
      <Button asChild>
        <Link href={HOME_ROUTE}>Ir al Inicio</Link>
      </Button>
    </main>
  );
}

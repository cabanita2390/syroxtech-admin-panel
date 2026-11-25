import { ImageOff } from 'lucide-react';
import { formatMoney, initials } from '@/lib/format';

/* Celdas reutilizables para las columnas de DataTable. */

/** Miniatura + título + subtítulo truncado (productos). */
export function MediaCell({
  src,
  title,
  subtitle,
}: {
  src?: string | null;
  title: string;
  subtitle?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
        {src ? (
          // Las URLs de imagen son arbitrarias (las ingresa el usuario): no se usa next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <ImageOff className="size-4 text-muted-foreground" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        {subtitle && <p className="max-w-xs truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}

/** Avatar con iniciales + nombre + subtítulo (clientes). */
export function AvatarCell({ name, subtitle }: { name: string; subtitle?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
        aria-hidden
      >
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}

/** Monto con la moneda configurada + subtítulo opcional (por ejemplo el método de pago). */
export function MoneyCell({ amount, subtitle }: { amount: number; subtitle?: string }) {
  return (
    <div className="text-right">
      <p className="font-medium tabular-nums">{formatMoney(amount)}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

/** Código monoespaciado + subtítulo (número de orden y fecha). */
export function CodeCell({ code, subtitle }: { code: string; subtitle?: string }) {
  return (
    <div>
      <p className="font-mono text-sm font-medium">{code}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

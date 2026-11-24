import { Transform } from 'class-transformer';

/** Recorta espacios en strings; deja pasar otros tipos para que los valide class-validator. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Igual que Trim, pero convierte '' en null (campos opcionales que se pueden vaciar). */
export const TrimToNull = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  });

import { appConfig } from '@/config/app';

/**
 * Formateo centralizado con la configuración de marca blanca (locale y moneda).
 * Ningún componente debe formatear montos o fechas por su cuenta.
 */
const money = new Intl.NumberFormat(appConfig.locale, {
  style: 'currency',
  currency: appConfig.currency,
});

const shortDate = new Intl.DateTimeFormat(appConfig.locale, {
  day: '2-digit',
  month: 'short',
  year: '2-digit',
});

/** Días UTC del API (`YYYY-MM-DD`): se formatean en UTC para que no se corran de fecha. */
const dayMonth = new Intl.DateTimeFormat(appConfig.locale, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const dayMonthYear = new Intl.DateTimeFormat(appConfig.locale, {
  dateStyle: 'long',
  timeZone: 'UTC',
});

const dateTime = new Intl.DateTimeFormat(appConfig.locale, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatMoney = (amount: number) => money.format(amount);

/** Símbolo corto de la moneda configurada ("$" para MXN o USD, "S/" para PEN) para los inputs. */
export const currencySymbol =
  new Intl.NumberFormat(appConfig.locale, {
    style: 'currency',
    currency: appConfig.currency,
    currencyDisplay: 'narrowSymbol',
  })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? appConfig.currency;
export const formatShortDate = (value: string | Date) => shortDate.format(new Date(value));
export const formatDateTime = (value: string | Date) => dateTime.format(new Date(value));
/** "27 nov" para un día `YYYY-MM-DD` (ejes de gráficos). */
export const formatDayMonth = (isoDay: string) => dayMonth.format(new Date(`${isoDay}T00:00:00Z`));
/** "27 de noviembre de 2026" para un día `YYYY-MM-DD`. */
export const formatLongDay = (isoDay: string) =>
  dayMonthYear.format(new Date(`${isoDay}T00:00:00Z`));

/** Iniciales para avatares: "Laura Martínez" → "LM". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part.charAt(0).toUpperCase()).join('') || '?';
}

/**
 * Configuración pública del panel (marca blanca y formato).
 * Es el único lugar donde se leen estas variables: el resto de la app importa `appConfig`.
 * Las NEXT_PUBLIC_* se referencian de forma literal para que Next las incruste en el bundle.
 */
export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || 'Admin Panel',
  locale: process.env.NEXT_PUBLIC_LOCALE || 'en-US',
  currency: process.env.NEXT_PUBLIC_CURRENCY || 'USD',
} as const;

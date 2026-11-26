import { appConfig } from './app';
import { SESSION_COOKIE } from './session';

/**
 * Textos del aviso de cookies y de la página /privacidad. Cada cliente puede reemplazarlos
 * por su propio texto legal sin tocar componentes.
 *
 * Duración: debe coincidir con `JWT_EXPIRES_IN` del API (1 día por defecto).
 */
const sessionDuration = '1 día';

export interface PrivacySection {
  title: string;
  paragraphs: string[];
}

export const privacyConfig = {
  /** Línea bajo el formulario de login. */
  loginNotice:
    'Usamos una única cookie, necesaria para mantener tu sesión. Sin cookies de seguimiento.',
  loginNoticeLink: 'Más información',
  title: 'Privacidad y cookies',
  intro: `${appConfig.name} es un panel de administración interno. Esta página explica qué datos guarda en tu navegador y por qué.`,
  sections: [
    {
      title: 'Qué guardamos',
      paragraphs: [
        `Una sola cookie llamada "${SESSION_COOKIE}" con el token de tu sesión. Es una cookie httpOnly: el código de la página no puede leerla, solo viaja al servidor del panel.`,
        'No guardamos tu contraseña en el navegador.',
      ],
    },
    {
      title: 'Para qué',
      paragraphs: [
        'Para saber que ya iniciaste sesión y no pedirte la contraseña en cada página. Es una cookie estrictamente necesaria: sin ella el panel no puede funcionar.',
      ],
    },
    {
      title: 'Cuánto dura',
      paragraphs: [
        `Sin "Mantener sesión iniciada": se borra al cerrar el navegador (y como máximo dura ${sessionDuration}).`,
        `Con "Mantener sesión iniciada": se conserva aunque cierres el navegador, hasta que vence la sesión (${sessionDuration}).`,
      ],
    },
    {
      title: 'Cómo se borra',
      paragraphs: [
        'Al pulsar "Salir" en el menú de usuario la cookie se elimina de inmediato. También puedes borrarla desde la configuración de cookies de tu navegador.',
      ],
    },
    {
      title: 'Lo que no usamos',
      paragraphs: [
        'No hay cookies de analítica, publicidad ni seguimiento, y no compartimos datos con terceros. Por eso no pedimos un consentimiento: solo informamos.',
        'Preferencias de interfaz como el tema claro u oscuro y el estado del menú lateral se guardan en el almacenamiento local del navegador, no en cookies, y nunca salen de tu equipo.',
      ],
    },
  ] satisfies PrivacySection[],
} as const;

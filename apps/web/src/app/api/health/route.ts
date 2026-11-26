import { NextResponse } from 'next/server';
import { serverConfig } from '@/config/server';

export const dynamic = 'force-dynamic';

/**
 * Salud del API vista desde el BFF (pública, sin datos). La usan el login, para
 * "despertar" el API mientras el usuario escribe, y la pantalla de "Despertando el
 * servidor…", para saber cuándo reintentar. Solo cuenta como arriba una respuesta JSON
 * correcta: un hosting que todavía está levantando el servicio puede devolver HTML.
 */
export async function GET() {
  const upstream = await fetch(`${serverConfig.apiUrl}/health`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);

  const up =
    upstream?.ok === true &&
    (upstream.headers.get('Content-Type') ?? '').includes('application/json');
  return NextResponse.json({ status: up ? 'ok' : 'unavailable' }, { status: up ? 200 : 503 });
}

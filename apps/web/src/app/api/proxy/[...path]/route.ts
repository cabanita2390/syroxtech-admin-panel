import { NextResponse, type NextRequest } from 'next/server';
import { serverConfig } from '@/config/server';
import { clearSessionCookie, getSessionToken } from '@/lib/auth/session';
import { SERVER_UNREACHABLE } from '@/lib/api/errors';

/**
 * BFF: reenvía las llamadas del navegador al API agregando `Authorization: Bearer`
 * desde la cookie httpOnly. Así el token nunca queda expuesto al JavaScript del cliente.
 * Si el API responde 401, la cookie se borra y el cliente redirige al login.
 */
async function forward(request: NextRequest, ctx: RouteContext<'/api/proxy/[...path]'>) {
  const { path } = await ctx.params;
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json(
      { statusCode: 401, error: 'UNAUTHORIZED', message: 'Sesión no iniciada' },
      { status: 401 },
    );
  }

  const target = `${serverConfig.apiUrl}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const hasBody = !['GET', 'HEAD'].includes(request.method);

  const upstream = await fetch(target, {
    method: request.method,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    },
    body: hasBody ? await request.text() : undefined,
    cache: 'no-store',
  }).catch(() => null);

  if (!upstream) {
    return NextResponse.json(
      { statusCode: 503, error: 'SERVICE_UNAVAILABLE', message: SERVER_UNREACHABLE },
      { status: 503 },
    );
  }

  const headers = new Headers({
    'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json',
  });
  // Descargas (CSV): conserva el nombre de archivo que propone el API.
  const disposition = upstream.headers.get('Content-Disposition');
  if (disposition) headers.set('Content-Disposition', disposition);

  const response = new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
  if (upstream.status === 401) clearSessionCookie(response);
  return response;
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };

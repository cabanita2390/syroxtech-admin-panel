import { NextResponse, type NextRequest } from 'next/server';
import { serverConfig } from '@/config/server';
import { setSessionCookie, type SessionUser } from '@/lib/auth/session';

interface LoginBody {
  email?: unknown;
  password?: unknown;
  remember?: unknown;
}

/** Login del BFF: valida contra el API y guarda el JWT en una cookie httpOnly. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as LoginBody;

  const upstream = await fetch(`${serverConfig.apiUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: body.email, password: body.password }),
    cache: 'no-store',
  }).catch(() => null);

  if (!upstream) {
    return NextResponse.json(
      { statusCode: 503, error: 'SERVICE_UNAVAILABLE', message: 'El API no está disponible' },
      { status: 503 },
    );
  }
  if (!upstream.ok) {
    return NextResponse.json(await upstream.json(), { status: upstream.status });
  }

  const { accessToken, user } = (await upstream.json()) as {
    accessToken: string;
    user: SessionUser;
  };
  const response = NextResponse.json({ user });
  setSessionCookie(response, accessToken, body.remember === true);
  return response;
}

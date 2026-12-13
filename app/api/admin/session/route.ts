import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, createToken, panelConfigurado, passwordOk, verifyToken } from '@/lib/auth';
import { storageMode } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthed(request: Request): boolean {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${ADMIN_COOKIE}=([^;]+)`));
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined);
}

export async function GET(request: Request) {
  return NextResponse.json({
    autenticado: isAuthed(request),
    configurado: panelConfigurado(),
    armazenamento: storageMode(),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { senha?: string };
    if (!panelConfigurado()) {
      return NextResponse.json(
        { error: 'Painel bloqueado: defina a variável ADMIN_PASSWORD na Vercel.' },
        { status: 503 },
      );
    }
    if (!passwordOk(String(body.senha ?? ''))) {
      await new Promise((r) => setTimeout(r, 400));
      return NextResponse.json({ error: 'Senha incorreta.' }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: ADMIN_COOKIE,
      value: createToken(),
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Falha ao entrar.' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ name: ADMIN_COOKIE, value: '', path: '/', maxAge: 0 });
  return response;
}

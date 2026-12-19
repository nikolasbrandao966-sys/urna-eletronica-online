import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyToken } from '@/lib/auth';
import { getEleicaoView, setEleicaoConfig } from '@/lib/eleicao';
import { resetEleitores } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthed(request: Request): boolean {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${ADMIN_COOKIE}=([^;]+)`));
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined);
}

function dataValida(valor: unknown): string | null | undefined {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor !== 'string') return undefined;
  const t = new Date(valor).getTime();
  if (Number.isNaN(t)) return undefined;
  return new Date(t).toISOString();
}

export async function GET(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: 'Sessão expirada. Entre novamente.' }, { status: 401 });
  }
  try {
    return NextResponse.json({ eleicao: await getEleicaoView() });
  } catch (error) {
    console.error('GET /api/admin/eleicao', error);
    return NextResponse.json({ error: 'Não foi possível carregar o período.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: 'Sessão expirada. Entre novamente.' }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => ({}))) as {
      aberta?: unknown;
      abreEm?: unknown;
      fechaEm?: unknown;
      novoTurno?: unknown;
    };
    if (typeof body.aberta !== 'boolean') {
      return NextResponse.json({ error: 'Informe se a urna está aberta ou fechada.' }, { status: 400 });
    }
    const abreEm = dataValida(body.abreEm);
    const fechaEm = dataValida(body.fechaEm);
    if (abreEm === undefined || fechaEm === undefined) {
      return NextResponse.json({ error: 'Data ou hora inválida.' }, { status: 400 });
    }
    if (abreEm && fechaEm && new Date(fechaEm).getTime() <= new Date(abreEm).getTime()) {
      return NextResponse.json(
        { error: 'A hora de fechar precisa ser depois da hora de abrir.' },
        { status: 400 },
      );
    }
    const atual = await getEleicaoView();
    const novoTurno = body.novoTurno === true;
    if (novoTurno) await resetEleitores();
    const turno = novoTurno ? atual.turno + 1 : atual.turno;
    const eleicao = await setEleicaoConfig({ aberta: body.aberta, abreEm, fechaEm, turno });
    return NextResponse.json({ ok: true, eleicao });
  } catch (error) {
    console.error('POST /api/admin/eleicao', error);
    return NextResponse.json({ error: 'Não foi possível salvar o período.' }, { status: 500 });
  }
}

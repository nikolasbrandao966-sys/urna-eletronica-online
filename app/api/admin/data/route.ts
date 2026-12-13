import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyToken } from '@/lib/auth';
import { listCandidates, listVotes, resetVotes, storageMode } from '@/lib/store';
import { getEleicaoView } from '@/lib/eleicao';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthed(request: Request): boolean {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${ADMIN_COOKIE}=([^;]+)`));
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined);
}

export async function GET(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: 'Sessão expirada. Entre novamente.' }, { status: 401 });
  }
  try {
    const [candidates, votes, eleicao] = await Promise.all([listCandidates(), listVotes(10000), getEleicaoView()]);
    return NextResponse.json({ candidates, votes, armazenamento: storageMode(), eleicao });
  } catch (error) {
    console.error('GET /api/admin/data', error);
    return NextResponse.json({ error: 'Não foi possível carregar os dados.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: 'Sessão expirada. Entre novamente.' }, { status: 401 });
  }
  try {
    await resetVotes();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/admin/data', error);
    return NextResponse.json({ error: 'Não foi possível zerar os votos.' }, { status: 500 });
  }
}

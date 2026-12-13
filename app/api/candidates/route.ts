import { NextResponse } from 'next/server';
import { listCandidates } from '@/lib/store';
import { getEleicaoView } from '@/lib/eleicao';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [candidates, eleicao] = await Promise.all([listCandidates(), getEleicaoView()]);
    return NextResponse.json({ candidates, eleicao });
  } catch (error) {
    console.error('GET /api/candidates', error);
    return NextResponse.json({ error: 'Não foi possível carregar os candidatos.' }, { status: 500 });
  }
}

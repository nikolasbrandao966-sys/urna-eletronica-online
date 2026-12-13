import { NextResponse } from 'next/server';
import { listCandidates } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const candidates = await listCandidates();
    return NextResponse.json({ candidates });
  } catch (error) {
    console.error('GET /api/candidates', error);
    return NextResponse.json({ error: 'Não foi possível carregar os candidatos.' }, { status: 500 });
  }
}

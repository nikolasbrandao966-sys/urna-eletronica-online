import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { castVotes, votoJaExiste } from '@/lib/store';
import { getEleicaoView } from '@/lib/eleicao';
import { CARGOS, DIGITS_POR_CARGO, type Cargo, type NewVoteInput, type TipoVoto } from '@/lib/types';
import { UF_CODES } from '@/lib/ufs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SECRET = process.env.AUTH_SECRET || 'urna-ip';

function hashIp(value: string): string {
  return crypto.createHash('sha256').update(`${SECRET}::${value}`).digest('hex').slice(0, 16);
}

type Body = {
  uf?: string;
  cidade?: string;
  aparelho?: string;
  votos?: Array<{ cargo?: string; numero?: string | null; tipo?: string }>;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const uf = String(body.uf ?? '').toUpperCase();
    const cidade = String(body.cidade ?? '').trim();

    if (!UF_CODES.includes(uf)) {
      return NextResponse.json({ error: 'Selecione um estado válido.' }, { status: 400 });
    }
    if (cidade.length < 2 || cidade.length > 80) {
      return NextResponse.json({ error: 'Informe a cidade onde você está votando.' }, { status: 400 });
    }
    if (!Array.isArray(body.votos) || body.votos.length === 0 || body.votos.length > 6) {
      return NextResponse.json({ error: 'Voto inválido.' }, { status: 400 });
    }

    const votos: NewVoteInput[] = [];
    for (const item of body.votos) {
      const cargo = item.cargo as Cargo;
      const tipo = item.tipo as TipoVoto;
      if (!CARGOS.includes(cargo)) {
        return NextResponse.json({ error: 'Cargo inválido.' }, { status: 400 });
      }
      if (tipo !== 'valido' && tipo !== 'branco' && tipo !== 'nulo') {
        return NextResponse.json({ error: 'Tipo de voto inválido.' }, { status: 400 });
      }
      const numero = item.numero ? String(item.numero).replace(/\D/g, '') : null;
      if (tipo === 'valido' && (!numero || numero.length !== DIGITS_POR_CARGO[cargo])) {
        return NextResponse.json({ error: 'Número do candidato ausente.' }, { status: 400 });
      }
      votos.push({ cargo, numero, tipo });
    }

    const eleicao = await getEleicaoView();
    if (!eleicao.abertaAgora) {
      return NextResponse.json({ error: 'A votação está fechada no momento.' }, { status: 403 });
    }

    const aparelhoRaw = String(body.aparelho ?? '').trim();
    const aparelhoHash = aparelhoRaw
      ? crypto.createHash('sha256').update(`${SECRET}::aparelho::${aparelhoRaw}`).digest('hex').slice(0, 32)
      : '';
    if (aparelhoHash && (await votoJaExiste(aparelhoHash))) {
      return NextResponse.json({ error: 'Este aparelho já votou. Cada aparelho pode votar uma vez.' }, { status: 403 });
    }

    const forwarded = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'local';
    const ipHash = hashIp(forwarded.split(',')[0].trim());

    await castVotes(votos, { uf, cidade, ipHash, aparelhoHash });
    return NextResponse.json({ ok: true, registrados: votos.length });
  } catch (error) {
    console.error('POST /api/votes', error);
    return NextResponse.json({ error: 'Não foi possível registrar o voto.' }, { status: 500 });
  }
}

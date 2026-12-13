import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyToken } from '@/lib/auth';
import { createCandidate, deleteCandidate, listCandidates, updateCandidate } from '@/lib/store';
import { CARGOS, DIGITS_POR_CARGO, type Cargo } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthed(request: Request): boolean {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp(`${ADMIN_COOKIE}=([^;]+)`));
  return verifyToken(match ? decodeURIComponent(match[1]) : undefined);
}

function unauthorized() {
  return NextResponse.json({ error: 'Sessão expirada. Entre novamente.' }, { status: 401 });
}

function normalizeNumero(cargo: Cargo, value: unknown): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  const len = DIGITS_POR_CARGO[cargo];
  return digits.padStart(len, '0').slice(-len);
}

export async function GET(request: Request) {
  if (!isAuthed(request)) return unauthorized();
  return NextResponse.json({ candidates: await listCandidates() });
}

export async function POST(request: Request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const cargo = body.cargo as Cargo;
    const nome = String(body.nome ?? '').trim();
    const partido = String(body.partido ?? '').trim();
    const vice = String(body.vice ?? '').trim();
    const foto = String(body.foto ?? '').trim();

    if (!CARGOS.includes(cargo)) {
      return NextResponse.json({ error: 'Cargo inválido.' }, { status: 400 });
    }
    if (nome.length < 2 || nome.length > 80) {
      return NextResponse.json({ error: 'Nome deve ter entre 2 e 80 caracteres.' }, { status: 400 });
    }
    if (partido.length < 2 || partido.length > 80) {
      return NextResponse.json({ error: 'Partido deve ter entre 2 e 80 caracteres.' }, { status: 400 });
    }
    if (foto && !/^https?:\/\//i.test(foto)) {
      return NextResponse.json({ error: 'A foto deve ser uma URL http(s).' }, { status: 400 });
    }

    const numero = normalizeNumero(cargo, body.numero);
    const existing = await listCandidates();
    if (existing.some((c) => c.cargo === cargo && c.numero === numero)) {
      return NextResponse.json({ error: `O número ${numero} já está em uso em ${cargo}.` }, { status: 409 });
    }

    const candidate = await createCandidate({
      numero,
      nome,
      partido,
      cargo,
      vice: vice || null,
      foto: foto || null,
    });
    return NextResponse.json({ candidate }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/candidates', error);
    return NextResponse.json({ error: 'Não foi possível salvar o candidato.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isAuthed(request)) return unauthorized();
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = String(body.id ?? '');
    if (!id) return NextResponse.json({ error: 'Candidato não informado.' }, { status: 400 });

    const cargo = body.cargo as Cargo | undefined;
    if (cargo && !CARGOS.includes(cargo)) {
      return NextResponse.json({ error: 'Cargo inválido.' }, { status: 400 });
    }
    const updated = await updateCandidate(id, {
      ...(cargo ? { cargo } : {}),
      ...(body.nome !== undefined ? { nome: String(body.nome).trim() } : {}),
      ...(body.partido !== undefined ? { partido: String(body.partido).trim() } : {}),
      ...(body.numero !== undefined && cargo ? { numero: normalizeNumero(cargo, body.numero) } : {}),
      ...(body.vice !== undefined ? { vice: String(body.vice ?? '').trim() } : {}),
      ...(body.foto !== undefined ? { foto: String(body.foto ?? '').trim() } : {}),
    });
    if (!updated) return NextResponse.json({ error: 'Candidato não encontrado.' }, { status: 404 });
    return NextResponse.json({ candidate: updated });
  } catch (error) {
    console.error('PATCH /api/admin/candidates', error);
    return NextResponse.json({ error: 'Não foi possível atualizar o candidato.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isAuthed(request)) return unauthorized();
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Candidato não informado.' }, { status: 404 });
  const removed = await deleteCandidate(id);
  if (!removed) return NextResponse.json({ error: 'Candidato não encontrado.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

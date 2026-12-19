import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { CARGOS, type Cargo, type Candidate, type NewVoteInput, type TipoVoto, type Vote } from './types';

const DATABASE_URL = process.env.DATABASE_URL?.trim();
const usePostgres = Boolean(DATABASE_URL);
const sql = usePostgres ? neon(DATABASE_URL as string) : null;

let dataDirCache: string | null = null;

/** Pasta de dados. Se o disco for somente leitura (Vercel), usa a pasta temporária. */
async function dataDir(): Promise<string> {
  if (dataDirCache) return dataDirCache;
  const preferred = process.env.URNA_DATA_DIR || path.join(process.cwd(), '.data');
  try {
    await fs.mkdir(preferred, { recursive: true });
    dataDirCache = preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'urna-data');
    await fs.mkdir(fallback, { recursive: true });
    dataDirCache = fallback;
  }
  return dataDirCache;
}

async function dataFile(): Promise<string> {
  return path.join(await dataDir(), 'db.json');
}

type FileDB = { candidates: Candidate[]; votes: Vote[]; eleicao?: unknown; eleitores?: string[] };

let schemaReady: Promise<void> | null = null;
let writeLock: Promise<unknown> = Promise.resolve();

function newId() {
  return crypto.randomUUID();
}

function now() {
  return new Date().toISOString();
}

/* ------------------------------------------------------------------ */
/* Seed                                                                */
/* ------------------------------------------------------------------ */

const SEED: Array<Omit<Candidate, 'id' | 'createdAt'>> = [
  { numero: '12', nome: 'Marina Alencar', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Presidente', uf: null, vice: 'João Bittencourt', foto: null },
  { numero: '45', nome: 'Rafael Duarte', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Presidente', uf: null, vice: 'Helena Prado', foto: null },
  { numero: '13', nome: 'Clara Monteiro', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Presidente', uf: null, vice: 'Otávio Lins', foto: null },
  { numero: '12', nome: 'Beatriz Fontes', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Governador', uf: 'SP', vice: 'Luís Camargo', foto: null },
  { numero: '45', nome: 'Eduardo Salles', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Governador', uf: 'SP', vice: 'Renata Braga', foto: null },
  { numero: '13', nome: 'Sônia Vasconcelos', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Governador', uf: 'BA', vice: 'Caio Rezende', foto: null },
  { numero: '121', nome: 'Paulo Tavares', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Senador', uf: 'SP', vice: 'Marta Neves', foto: null },
  { numero: '456', nome: 'Luciana Rocha', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Senador', uf: 'BA', vice: 'Fábio Antunes', foto: null },
  { numero: '131', nome: 'André Basto', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Senador', uf: 'RJ', vice: 'Tereza Melo', foto: null },
  { numero: '1234', nome: 'Diego Matos', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Deputado Federal', uf: null, vice: null, foto: null },
  { numero: '4567', nome: 'Priscila Andrade', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Deputado Federal', uf: null, vice: null, foto: null },
  { numero: '1313', nome: 'Rogério Pinho', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Deputado Federal', uf: null, vice: null, foto: null },
  { numero: '1201', nome: 'Fernanda Lima', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Deputado Estadual', uf: 'SP', vice: null, foto: null },
  { numero: '4504', nome: 'Bruno Carvalho', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Deputado Estadual', uf: 'BA', vice: null, foto: null },
  { numero: '1301', nome: 'Juliana Freitas', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Deputado Estadual', uf: 'RJ', vice: null, foto: null },
];

async function seedCandidates(): Promise<Candidate[]> {
  const created = SEED.map((item) => ({
    ...item,
    id: newId(),
    createdAt: now(),
  }));
  if (usePostgres && sql) {
    for (const c of created) {
      await sql`
        INSERT INTO candidates (id, numero, nome, partido, cargo, uf, vice, foto, created_at)
        VALUES (${c.id}, ${c.numero}, ${c.nome}, ${c.partido}, ${c.cargo}, ${c.uf}, ${c.vice}, ${c.foto}, ${c.createdAt})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  } else {
    const db = await readFileDb();
    db.candidates = created;
    await writeFileDb(db);
  }
  return created;
}

/* ------------------------------------------------------------------ */
/* Schema / arquivo                                                    */
/* ------------------------------------------------------------------ */

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      if (usePostgres && sql) {
        await sql`CREATE TABLE IF NOT EXISTS candidates (
          id TEXT PRIMARY KEY,
          numero TEXT NOT NULL,
          nome TEXT NOT NULL,
          partido TEXT NOT NULL,
          cargo TEXT NOT NULL,
          uf TEXT,
          vice TEXT,
          foto TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
        await sql`ALTER TABLE candidates ADD COLUMN IF NOT EXISTS uf TEXT`;
        await sql`CREATE TABLE IF NOT EXISTS votes (
          id TEXT PRIMARY KEY,
          cargo TEXT NOT NULL,
          tipo TEXT NOT NULL,
          numero TEXT,
          candidate_nome TEXT,
          partido TEXT,
          uf TEXT NOT NULL,
          cidade TEXT NOT NULL,
          ip_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
        await sql`CREATE TABLE IF NOT EXISTS eleitores (
          aparelho_hash TEXT PRIMARY KEY,
          quantidade INT NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
        await sql`ALTER TABLE eleitores ADD COLUMN IF NOT EXISTS quantidade INT NOT NULL DEFAULT 1`;
        const rows = (await sql`SELECT COUNT(*)::int AS total FROM candidates`) as Array<{ total: number }>;
        if (!rows[0]?.total) await seedCandidates();
      } else {
        await fs.mkdir(await dataDir(), { recursive: true });
        const db = await readFileDb();
        if (db.candidates.length === 0) await seedCandidates();
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

async function readFileDb(): Promise<FileDB> {
  try {
    const raw = await fs.readFile(await dataFile(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<FileDB>;
    return {
      candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
      votes: Array.isArray(parsed.votes) ? parsed.votes : [],
      eleicao: parsed.eleicao,
      eleitores: Array.isArray(parsed.eleitores) ? parsed.eleitores : [],
    };
  } catch {
    return { candidates: [], votes: [], eleitores: [] };
  }
}

async function writeFileDb(db: FileDB): Promise<void> {
  const run = async () => {
    await fs.mkdir(await dataDir(), { recursive: true });
    const file = await dataFile();
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmp, file);
  };
  writeLock = writeLock.then(run, run);
  await writeLock;
}

/* ------------------------------------------------------------------ */
/* Candidates                                                          */
/* ------------------------------------------------------------------ */

function rowToCandidate(row: Record<string, unknown>): Candidate {
  return {
    id: String(row.id),
    numero: String(row.numero),
    nome: String(row.nome),
    partido: String(row.partido),
    cargo: String(row.cargo) as Cargo,
    uf: row.uf ? String(row.uf) : null,
    vice: row.vice ? String(row.vice) : null,
    foto: row.foto ? String(row.foto) : null,
    createdAt: new Date(row.created_at as string).toISOString(),
  };
}

export async function listCandidates(): Promise<Candidate[]> {
  await ensureSchema();
  if (usePostgres && sql) {
    const rows = (await sql`SELECT * FROM candidates ORDER BY cargo ASC, numero ASC`) as Array<Record<string, unknown>>;
    const list = rows.map(rowToCandidate);
    const order = CARGOS as readonly string[];
    return list.sort((a, b) => order.indexOf(a.cargo) - order.indexOf(b.cargo) || a.numero.localeCompare(b.numero));
  }
  const db = await readFileDb();
  const order = CARGOS as readonly string[];
  return [...db.candidates].sort((a, b) => order.indexOf(a.cargo) - order.indexOf(b.cargo) || a.numero.localeCompare(b.numero));
}

export type CandidateInput = {
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  uf?: string | null;
  vice?: string | null;
  foto?: string | null;
};

export async function createCandidate(input: CandidateInput): Promise<Candidate> {
  await ensureSchema();
  const candidate: Candidate = {
    id: newId(),
    numero: input.numero,
    nome: input.nome,
    partido: input.partido,
    cargo: input.cargo,
    uf: input.uf ? String(input.uf).toUpperCase() : null,
    vice: input.vice || null,
    foto: input.foto || null,
    createdAt: now(),
  };
  if (usePostgres && sql) {
    await sql`
      INSERT INTO candidates (id, numero, nome, partido, cargo, uf, vice, foto, created_at)
      VALUES (${candidate.id}, ${candidate.numero}, ${candidate.nome}, ${candidate.partido}, ${candidate.cargo}, ${candidate.uf}, ${candidate.vice}, ${candidate.foto}, ${candidate.createdAt})
    `;
  } else {
    const db = await readFileDb();
    db.candidates.push(candidate);
    await writeFileDb(db);
  }
  return candidate;
}

export async function updateCandidate(id: string, input: Partial<CandidateInput>): Promise<Candidate | null> {
  await ensureSchema();
  if (usePostgres && sql) {
    const rows = (await sql`SELECT * FROM candidates WHERE id = ${id}`) as Array<Record<string, unknown>>;
    if (!rows[0]) return null;
    const current = rowToCandidate(rows[0]);
    const next: Candidate = {
      ...current,
      numero: input.numero ?? current.numero,
      nome: input.nome ?? current.nome,
      partido: input.partido ?? current.partido,
      cargo: input.cargo ?? current.cargo,
      uf: input.uf !== undefined ? (input.uf ? String(input.uf).toUpperCase() : null) : current.uf,
      vice: input.vice !== undefined ? input.vice || null : current.vice,
      foto: input.foto !== undefined ? input.foto || null : current.foto,
    };
    await sql`
      UPDATE candidates SET numero = ${next.numero}, nome = ${next.nome}, partido = ${next.partido},
        cargo = ${next.cargo}, uf = ${next.uf}, vice = ${next.vice}, foto = ${next.foto}
      WHERE id = ${id}
    `;
    return next;
  }
  const db = await readFileDb();
  const index = db.candidates.findIndex((c) => c.id === id);
  if (index < 0) return null;
  db.candidates[index] = {
    ...db.candidates[index],
    ...input,
    uf: input.uf !== undefined ? (input.uf ? String(input.uf).toUpperCase() : null) : db.candidates[index].uf ?? null,
    vice: input.vice ?? db.candidates[index].vice,
    foto: input.foto ?? db.candidates[index].foto,
  };
  await writeFileDb(db);
  return db.candidates[index];
}

export async function deleteCandidate(id: string): Promise<boolean> {
  await ensureSchema();
  if (usePostgres && sql) {
    const rows = (await sql`DELETE FROM candidates WHERE id = ${id} RETURNING id`) as Array<{ id: string }>;
    return rows.length > 0;
  }
  const db = await readFileDb();
  const before = db.candidates.length;
  db.candidates = db.candidates.filter((c) => c.id !== id);
  await writeFileDb(db);
  return db.candidates.length < before;
}

/* ------------------------------------------------------------------ */
/* Votes                                                               */
/* ------------------------------------------------------------------ */

function rowToVote(row: Record<string, unknown>): Vote {
  return {
    id: String(row.id),
    cargo: String(row.cargo) as Cargo,
    tipo: String(row.tipo) as TipoVoto,
    numero: row.numero ? String(row.numero) : null,
    candidateNome: row.candidate_nome ? String(row.candidate_nome) : null,
    partido: row.partido ? String(row.partido) : null,
    uf: String(row.uf),
    cidade: String(row.cidade),
    ipHash: String(row.ip_hash ?? ''),
    createdAt: new Date(row.created_at as string).toISOString(),
  };
}

export async function votoJaExiste(aparelhoHash: string): Promise<number> {
  if (!aparelhoHash) return 0;
  await ensureSchema();
  if (usePostgres && sql) {
    const rows = (await sql`SELECT quantidade FROM eleitores WHERE aparelho_hash = ${aparelhoHash}`) as Array<{ quantidade: number }>;
    return rows[0]?.quantidade ?? 0;
  }
  const db = await readFileDb();
  return (db.eleitores ?? []).filter((h) => h === aparelhoHash).length;
}

export async function castVotes(
  inputs: NewVoteInput[],
  ctx: { uf: string; cidade: string; ipHash: string; aparelhoHash: string },
): Promise<void> {
  await ensureSchema();
  const list = await listCandidates();
  const records: Vote[] = inputs.map((input) => {
    const match =
      input.tipo === 'valido' && input.numero
        ? list.find((c) => c.cargo === input.cargo && c.numero === input.numero && (!c.uf || c.uf === ctx.uf))
        : undefined;
    const tipo: TipoVoto = input.tipo === 'valido' && match ? 'valido' : input.tipo === 'branco' ? 'branco' : 'nulo';
    return {
      id: newId(),
      cargo: input.cargo,
      tipo,
      numero: input.numero,
      candidateNome: tipo === 'valido' && match ? match.nome : null,
      partido: tipo === 'valido' && match ? match.partido : null,
      uf: ctx.uf,
      cidade: ctx.cidade,
      ipHash: ctx.ipHash,
      createdAt: now(),
    };
  });

  if (usePostgres && sql) {
    for (const v of records) {
      await sql`
        INSERT INTO votes (id, cargo, tipo, numero, candidate_nome, partido, uf, cidade, ip_hash, created_at)
        VALUES (${v.id}, ${v.cargo}, ${v.tipo}, ${v.numero}, ${v.candidateNome}, ${v.partido}, ${v.uf}, ${v.cidade}, ${v.ipHash}, ${v.createdAt})
      `;
      if (v.id === records[records.length - 1].id && ctx.aparelhoHash) {
        await sql`INSERT INTO eleitores (aparelho_hash, quantidade) VALUES (${ctx.aparelhoHash}, 1) ON CONFLICT (aparelho_hash) DO UPDATE SET quantidade = eleitores.quantidade + 1`;
      }
    }
  } else {
    const db = await readFileDb();
    db.votes.push(...records);
    db.eleitores = db.eleitores ?? [];
    if (ctx.aparelhoHash) db.eleitores.push(ctx.aparelhoHash);
    await writeFileDb(db);
  }
}

export async function listVotes(limit = 5000): Promise<Vote[]> {
  await ensureSchema();
  if (usePostgres && sql) {
    const rows = (await sql`SELECT * FROM votes ORDER BY created_at DESC LIMIT ${limit}`) as Array<Record<string, unknown>>;
    return rows.map(rowToVote);
  }
  const db = await readFileDb();
  return [...db.votes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

export async function resetVotes(): Promise<void> {
  await ensureSchema();
  if (usePostgres && sql) {
    await sql`DELETE FROM votes`;
    await sql`DELETE FROM eleitores`;
  } else {
    const db = await readFileDb();
    db.votes = [];
    db.eleitores = [];
    await writeFileDb(db);
  }
}

export async function resetEleitores(): Promise<void> {
  await ensureSchema();
  if (usePostgres && sql) {
    await sql`DELETE FROM eleitores`;
  } else {
    const db = await readFileDb();
    db.eleitores = [];
    await writeFileDb(db);
  }
}

export const PONTOS_POR_VOTO = 1000;

export function storageMode(): 'postgres' | 'arquivo' {
  return usePostgres ? 'postgres' : 'arquivo';
}

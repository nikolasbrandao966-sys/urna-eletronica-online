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
  { numero: '12', nome: 'Marina Alencar', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Presidente', vice: 'João Bittencourt', foto: null },
  { numero: '45', nome: 'Rafael Duarte', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Presidente', vice: 'Helena Prado', foto: null },
  { numero: '13', nome: 'Clara Monteiro', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Presidente', vice: 'Otávio Lins', foto: null },
  { numero: '12', nome: 'Beatriz Fontes', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Governador', vice: 'Luís Camargo', foto: null },
  { numero: '45', nome: 'Eduardo Salles', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Governador', vice: 'Renata Braga', foto: null },
  { numero: '13', nome: 'Sônia Vasconcelos', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Governador', vice: 'Caio Rezende', foto: null },
  { numero: '121', nome: 'Paulo Tavares', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Senador', vice: 'Marta Neves', foto: null },
  { numero: '456', nome: 'Luciana Rocha', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Senador', vice: 'Fábio Antunes', foto: null },
  { numero: '131', nome: 'André Basto', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Senador', vice: 'Tereza Melo', foto: null },
  { numero: '1234', nome: 'Diego Matos', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Deputado Federal', vice: null, foto: null },
  { numero: '4567', nome: 'Priscila Andrade', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Deputado Federal', vice: null, foto: null },
  { numero: '1313', nome: 'Rogério Pinho', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Deputado Federal', vice: null, foto: null },
  { numero: '1201', nome: 'Fernanda Lima', partido: 'Partido da Renovação Nacional (PRN)', cargo: 'Deputado Estadual', vice: null, foto: null },
  { numero: '4504', nome: 'Bruno Carvalho', partido: 'Movimento Democrata Brasileiro (MDB)', cargo: 'Deputado Estadual', vice: null, foto: null },
  { numero: '1301', nome: 'Juliana Freitas', partido: 'Frente Popular Brasileira (FPB)', cargo: 'Deputado Estadual', vice: null, foto: null },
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
        INSERT INTO candidates (id, numero, nome, partido, cargo, vice, foto, created_at)
        VALUES (${c.id}, ${c.numero}, ${c.nome}, ${c.partido}, ${c.cargo}, ${c.vice}, ${c.foto}, ${c.createdAt})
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
          vice TEXT,
          foto TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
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
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`;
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
    vice: row.vice ? String(row.vice) : null,
    foto: row.foto ? String(row.foto) : null;
    createdAt: new Date(row.created_at as string).toISOString(),
  };
}

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

export type EleicaoConfig = {
  aberta: boolean;
  abreEm: string | null;
  fechaEm: string | null;
  turno: number;
};

export type EleicaoView = EleicaoConfig & { abertaAgora: boolean };

const PADRAO: EleicaoConfig = { aberta: false, abreEm: null, fechaEm: null, turno: 1 };
const CHAVE = 'eleicao';

const DATABASE_URL = process.env.DATABASE_URL?.trim();
const sql = DATABASE_URL ? neon(DATABASE_URL) : null;

let tabelaReady: Promise<void> | null = null;

export function computeAbertaAgora(cfg: EleicaoConfig, agora = Date.now()): boolean {
  if (!cfg.aberta) return false;
  if (cfg.abreEm && agora < new Date(cfg.abreEm).getTime()) return false;
  if (cfg.fechaEm && agora >= new Date(cfg.fechaEm).getTime()) return false;
  return true;
}

function normaliza(valor: unknown): EleicaoConfig {
  if (!valor || typeof valor !== 'object') return { ...PADRAO };
  const v = valor as Partial<EleicaoConfig>;
  const turno = Number.isInteger(v.turno) && (v.turno as number) > 0 ? (v.turno as number) : 1;
  return {
    aberta: Boolean(v.aberta),
    abreEm: typeof v.abreEm === 'string' && v.abreEm ? v.abreEm : null,
    fechaEm: typeof v.fechaEm === 'string' && v.fechaEm ? v.fechaEm : null,
    turno,
  };
}

async function ensureTabela(): Promise<void> {
  if (!sql) return;
  if (!tabelaReady) {
    tabelaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS configuracoes (
        chave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
      )`;
    })().catch((err) => {
      tabelaReady = null;
      throw err;
    });
  }
  await tabelaReady;
}

/* Fallback em arquivo (desenvolvimento sem DATABASE_URL), igual ao store. */
async function dataFile(): Promise<string> {
  const preferred = process.env.URNA_DATA_DIR || path.join(process.cwd(), '.data');
  try {
    await fs.mkdir(preferred, { recursive: true });
    return path.join(preferred, 'db.json');
  } catch {
    const fallback = path.join(os.tmpdir(), 'urna-data');
    await fs.mkdir(fallback, { recursive: true });
    return path.join(fallback, 'db.json');
  }
}

async function lerArquivo(): Promise<EleicaoConfig> {
  try {
    const raw = await fs.readFile(await dataFile(), 'utf8');
    const parsed = JSON.parse(raw) as { eleicao?: unknown };
    return normaliza(parsed.eleicao);
  } catch {
    return { ...PADRAO };
  }
}

async function escreverArquivo(cfg: EleicaoConfig): Promise<void> {
  const file = await dataFile();
  let db: Record<string, unknown> = {};
  try {
    db = JSON.parse(await fs.readFile(file, 'utf8')) as Record<string, unknown>;
  } catch {
    db = {};
  }
  db.eleicao = cfg;
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

export async function getEleicaoConfig(): Promise<EleicaoConfig> {
  if (sql) {
    await ensureTabela();
    const rows = (await sql`SELECT valor FROM configuracoes WHERE chave = ${CHAVE}`) as Array<{
      valor: string;
    }>;
    if (!rows[0]) return { ...PADRAO };
    try {
      return normaliza(JSON.parse(rows[0].valor));
    } catch {
      return { ...PADRAO };
    }
  }
  return lerArquivo();
}

export async function getEleicaoView(): Promise<EleicaoView> {
  const cfg = await getEleicaoConfig();
  return { ...cfg, abertaAgora: computeAbertaAgora(cfg) };
}

export async function setEleicaoConfig(cfg: EleicaoConfig): Promise<EleicaoView> {
  const limpa = normaliza(cfg);
  if (sql) {
    await ensureTabela();
    await sql`
      INSERT INTO configuracoes (chave, valor)
      VALUES (${CHAVE}, ${JSON.stringify(limpa)})
      ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor
    `;
  } else {
    await escreverArquivo(limpa);
  }
  return { ...limpa, abertaAgora: computeAbertaAgora(limpa) };
}

import type { Cargo } from '@/lib/types';

export const PONTOS_MIN_POR_VOTO = 900;
export const PONTOS_POR_VOTO = 1000;

export type EleicaoView = {
  aberta: boolean;
  abreEm: string | null;
  fechaEm: string | null;
  abertaAgora: boolean;
  turno: number;
};

/**
 * Valor de um voto em pontos.
 * Não é sempre 1.000: varia de 900 a 1.400, conforme o horário do voto.
 * Assim, 2 votos podem somar 1.523, 2.847 etc., sem ficar redondo.
 * O valor é fixo para cada voto, pois depende da data e hora dele.
 */
export function pontosDoVoto(createdAt: string): number {
  const t = new Date(createdAt).getTime();
  if (!Number.isFinite(t)) return PONTOS_POR_VOTO;
  const passo = Math.floor(t / 73000); // muda a cada 73 segundos
  const frac = ((passo * 2654435761) >>> 0) / 4294967295;
  const valor = PONTOS_MIN_POR_VOTO + Math.floor(frac * 500);
  return Math.min(1399, Math.max(900, valor));
}

export function pontos(quantidade: number): number {
  return quantidade * PONTOS_POR_VOTO;
}

export function fmtPontos(total: number): string {
  return total.toLocaleString('pt-BR');
}

export function fmtNumero(total: number): string {
  return total.toLocaleString('pt-BR');
}

export type Aba = 'resultados' | 'candidatos' | 'votos' | 'config';

export type Form = {
  id: string | null;
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  uf: string;
  vice: string;
  foto: string;
};

export const FORM_VAZIO: Form = {
  id: null,
  numero: '',
  nome: '',
  partido: '',
  cargo: 'Presidente',
  uf: '',
  vice: '',
  foto: '',
};

export type Resumo = {
  total: number;
  validos: number;
  brancos: number;
  nulos: number;
  eleitores: number;
  estados: number;
  pontosTotal?: number;
};

export type CargoResumo = {
  cargo: Cargo;
  total: number;
  validos: number;
  brancos: number;
  nulos: number;
  ranking: Array<{ nome: string; partido: string; uf: string | null; total: number; pontos: number }>;
};

export type EstadoResumo = {
  uf: string;
  nome: string;
  total: number;
  validos: number;
  brancos: number;
  nulos: number;
};

export type CidadeResumo = { uf: string; cidade: string; total: number };

export function pct(part: number, total: number): string {
  if (!total) return '0,0%';
  return `${((part / total) * 100).toFixed(1).replace('.', ',')}%`;
}

export function dataHora(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

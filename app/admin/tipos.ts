import type { Cargo } from '@/lib/types';

export const PONTOS_POR_VOTO = 1000;

export type EleicaoView = {
  aberta: boolean;
  abreEm: string | null;
  fechaEm: string | null;
  abertaAgora: boolean;
};

export function pontos(quantidade: number): number {
  return quantidade * PONTOS_POR_VOTO;
}

export function fmtPontos(quantidade: number): string {
  return pontos(quantidade).toLocaleString('pt-BR');
}

export type Aba = 'resultados' | 'candidatos' | 'votos' | 'config';

export type Form = {
  id: string | null;
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  vice: string;
  foto: string;
};

export const FORM_VAZIO: Form = {
  id: null,
  numero: '',
  nome: '',
  partido: '',
  cargo: 'Presidente',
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
  ranking: Array<{ nome: string; partido: string; total: number }>;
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

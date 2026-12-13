export const CARGOS = [
  'Presidente',
  'Governador',
  'Senador',
  'Deputado Federal',
] as const;

export type Cargo = (typeof CARGOS)[number];

export type TipoVoto = 'valido' | 'branco' | 'nulo';

export type Candidate = {
  id: string;
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  vice: string | null;
  foto: string | null;
  createdAt: string;
};

export type Vote = {
  id: string;
  cargo: Cargo;
  tipo: TipoVoto;
  numero: string | null;
  candidateNome: string | null;
  partido: string | null;
  uf: string;
  cidade: string;
  ipHash: string;
  createdAt: string;
};

export type NewVoteInput = {
  cargo: Cargo;
  numero: string | null;
  tipo: TipoVoto;
};

export function cargoViceLabel(cargo: Cargo): string {
  if (cargo === 'Presidente') return 'VICE-PRESIDENTE';
  if (cargo === 'Governador') return 'VICE-GOVERNADOR';
  if (cargo === 'Senador') return '1º SUPLENTE';
  return 'SUPLENTE';
}

export const CARGOS = [
  'Presidente',
  'Governador',
  'Senador',
  'Deputado Federal',
  'Deputado Estadual',
] as const;

export type Cargo = (typeof CARGOS)[number];

/** Quantos números cada cargo pede na urna. */
export const DIGITS_POR_CARGO: Record<Cargo, number> = {
  Presidente: 2,
  Governador: 2,
  Senador: 3,
  'Deputado Federal': 4,
  'Deputado Estadual': 4,
};

/** Cargos escolhidos dentro de um estado. Na urna, só aparecem os candidatos do estado que o eleitor escolheu. */
export const CARGOS_DE_ESTADO: readonly Cargo[] = ['Governador', 'Senador', 'Deputado Federal', 'Deputado Estadual'];

export function cargoDeEstado(cargo: Cargo): boolean {
  return CARGOS_DE_ESTADO.includes(cargo);
}

export type TipoVoto = 'valido' | 'branco' | 'nulo';

export type Candidate = {
  id: string;
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  /** Estado (UF) do candidato. Vazio = vale para todos os estados (Presidente e candidatos antigos sem estado). */
  uf: string | null;
  vice: string | null;
  foto: string | null;
  createdAt: string;
};

/**
 * O candidato aparece na urna do eleitor deste estado?
 * Cargos de estado (Governador, Senador, Deputado Federal, Deputado Estadual): só com o mesmo estado.
 * Cargo nacional (Presidente): qualquer estado, sem estado ligado.
 */
export function apareceNoEstado(candidate: Pick<Candidate, 'uf' | 'cargo'>, uf: string): boolean {
  if (!uf) return false;
  if (cargoDeEstado(candidate.cargo)) return candidate.uf === uf.toUpperCase();
  return !candidate.uf || candidate.uf === uf.toUpperCase();
}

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

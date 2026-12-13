// Estados brasileiros disponíveis na votação (apenas 8).
// Cada estado tem cidades próprias para escolher na urna.
export type UF = {
  uf: string;
  nome: string;
  cidades: string[];
};

export const UFS: UF[] = [
  { uf: 'BA', nome: 'Bahia', cidades: ['Salvador', 'Feira de Santana', 'Vitória da Conquista', 'Camaçari', 'Juazeiro', 'Ilhéus'] },
  { uf: 'DF', nome: 'Distrito Federal', cidades: ['Brasília', 'Ceilândia', 'Taguatinga', 'Planaltina', 'Samambaia'] },
  { uf: 'MG', nome: 'Minas Gerais', cidades: ['Belo Horizonte', 'Uberlândia', 'Contagem', 'Juiz de Fora', 'Betim', 'Montes Claros', 'Uberaba'] },
  { uf: 'PR', nome: 'Paraná', cidades: ['Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel', 'Foz do Iguaçu'] },
  { uf: 'PE', nome: 'Pernambuco', cidades: ['Recife', 'Jaboatão dos Guararapes', 'Olinda', 'Caruaru', 'Petrolina'] },
  { uf: 'RS', nome: 'Rio Grande do Sul', cidades: ['Porto Alegre', 'Caxias do Sul', 'Pelotas', 'Canoas', 'Santa Maria', 'Novo Hamburgo'] },
  { uf: 'RJ', nome: 'Rio de Janeiro', cidades: ['Rio de Janeiro', 'São Gonçalo', 'Duque de Caxias', 'Nova Iguaçu', 'Niterói', 'Campos dos Goytacazes'] },
  { uf: 'SP', nome: 'São Paulo', cidades: ['São Paulo', 'Guarulhos', 'Campinas', 'São Bernardo do Campo', 'Santo André', 'Santos', 'Ribeirão Preto', 'Sorocaba'] },
];

export const UF_CODES = UFS.map((u) => u.uf);

export function ufInfo(code: string): UF | undefined {
  return UFS.find((u) => u.uf === code.toUpperCase());
}

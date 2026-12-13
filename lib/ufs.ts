// Zonas fictícias da votação (não são estados brasileiros).
// Cada zona tem cidades próprias para escolher na urna.
export type UF = {
  uf: string;
  nome: string;
  cidades: string[];
};

export const UFS: UF[] = [
  { uf: 'VV', nome: 'Vale Verde', cidades: ['Brookhaven', 'Vila Aurora', 'Campo Belo', 'Lago Azul', 'Monte Claro'] },
  { uf: 'PS', nome: 'Porto do Sol', cidades: ['Porto Sol', 'Baía Serena', 'Vila do Mar', 'Maré Alta', 'Farol Alto'] },
  { uf: 'SA', nome: 'Serras Azuis', cidades: ['Serra Alta', 'Pedra Branca', 'Alto Mirante', 'Vale da Névoa', 'Pico do Céu'] },
  { uf: 'DV', nome: 'Deserto Vermelho', cidades: ['Duna Alta', 'Vila Seca', 'Cidade do Sal', 'Pedra Rubra', 'Poço Fundo'] },
  { uf: 'FD', nome: 'Floresta Densa', cidades: ['Mataíva', 'Bruma Alta', 'Vila das Folhas', 'Lago Escuro', 'Porto Raiz'] },
  { uf: 'IC', nome: 'Ilha Coral', cidades: ['Ilha Coral', 'Vila das Conchas', 'Farol Sul', 'Baía do Sul', 'Coralina'] },
];

export const UF_CODES = UFS.map((u) => u.uf);

export function ufInfo(code: string): UF | undefined {
  return UFS.find((u) => u.uf === code.toUpperCase());
}

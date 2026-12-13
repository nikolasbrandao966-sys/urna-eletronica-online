import { CARGOS, type Candidate, type Vote } from '@/lib/types';
import { ufInfo } from '@/lib/ufs';
import {
  pontosDoVoto,
  type CargoResumo,
  type CidadeResumo,
  type EstadoResumo,
  type Resumo,
} from './tipos';

export function calcResumo(votes: Vote[]): Resumo {
  const total = votes.length;
  const validos = votes.filter((v) => v.tipo === 'valido').length;
  const brancos = votes.filter((v) => v.tipo === 'branco').length;
  const nulos = votes.filter((v) => v.tipo === 'nulo').length;
  const eleitores = new Set(votes.map((v) => v.ipHash)).size;
  const estados = new Set(votes.map((v) => v.uf)).size;
  const pontosTotal = votes.reduce((soma, v) => soma + pontosDoVoto(v.createdAt), 0);
  return { total, validos, brancos, nulos, eleitores, estados, pontosTotal };
}

export function calcPorCargo(votes: Vote[], candidates: Candidate[]): CargoResumo[] {
  return CARGOS.map((cargo) => {
    const doCargo = votes.filter((v) => v.cargo === cargo);
    const soma = (tipo: 'valido' | 'branco' | 'nulo') =>
      doCargo
        .filter((v) => v.tipo === tipo)
        .reduce((s, v) => s + pontosDoVoto(v.createdAt), 0);
    const mapa = new Map<string, { nome: string; partido: string; uf: string | null; total: number; pontos: number }>();
    for (const v of doCargo) {
      if (v.tipo !== 'valido' || !v.candidateNome) continue;
      const dono = candidates.find((x) => x.cargo === cargo && x.nome === v.candidateNome);
      const uf = dono?.uf ?? (cargo === 'Governador' || cargo === 'Senador' || cargo === 'Deputado Estadual' ? v.uf : null);
      const chave = `${v.candidateNome}|${uf ?? ''}`;
      const atual = mapa.get(chave) ?? {
        nome: v.candidateNome,
        partido: v.partido ?? '',
        uf,
        total: 0,
        pontos: 0,
      };
      atual.total += 1;
      atual.pontos += pontosDoVoto(v.createdAt);
      mapa.set(chave, atual);
    }
    for (const c of candidates.filter((x) => x.cargo === cargo)) {
      const chave = `${c.nome}|${c.uf ?? ''}`;
      if (!mapa.has(chave)) mapa.set(chave, { nome: c.nome, partido: c.partido, uf: c.uf ?? null, total: 0, pontos: 0 });
    }
    const ranking = [...mapa.values()].sort((a, b) => b.pontos - a.pontos);
    return {
      cargo,
      total: doCargo.reduce((s, v) => s + pontosDoVoto(v.createdAt), 0),
      validos: soma('valido'),
      brancos: soma('branco'),
      nulos: soma('nulo'),
      ranking,
    };
  });
}

export function calcPorEstado(votes: Vote[]): EstadoResumo[] {
  const mapa = new Map<string, EstadoResumo>();
  for (const v of votes) {
    const atual =
      mapa.get(v.uf) ??
      { uf: v.uf, nome: ufInfo(v.uf)?.nome ?? v.uf, total: 0, validos: 0, brancos: 0, nulos: 0 };
    const p = pontosDoVoto(v.createdAt);
    atual.total += p;
    if (v.tipo === 'valido') atual.validos += p;
    if (v.tipo === 'branco') atual.brancos += p;
    if (v.tipo === 'nulo') atual.nulos += p;
    mapa.set(v.uf, atual);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total);
}

export function calcPorCidade(votes: Vote[]): CidadeResumo[] {
  const mapa = new Map<string, CidadeResumo>();
  for (const v of votes) {
    const key = `${v.uf}|${v.cidade}`;
    const atual = mapa.get(key) ?? { uf: v.uf, cidade: v.cidade, total: 0 };
    atual.total += pontosDoVoto(v.createdAt);
    mapa.set(key, atual);
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total).slice(0, 12);
}

export function filtrarVotos(
  votes: Vote[],
  filtroUf: string,
  filtroCargo: string,
  busca: string,
): Vote[] {
  const termo = busca.trim().toLowerCase();
  return votes.filter((v) => {
    if (filtroUf && v.uf !== filtroUf) return false;
    if (filtroCargo && v.cargo !== filtroCargo) return false;
    if (!termo) return true;
    return (
      (v.candidateNome ?? '').toLowerCase().includes(termo) ||
      v.cidade.toLowerCase().includes(termo) ||
      (v.numero ?? '').includes(termo) ||
      v.uf.toLowerCase().includes(termo)
    );
  });
}

export function csvDosVotos(lista: Vote[]): string {
  const linhas = [
    ['data_hora', 'uf', 'cidade', 'cargo', 'tipo', 'numero', 'candidato', 'partido', 'ip_hash'],
    ...lista.map((v) => [
      new Date(v.createdAt).toISOString(),
      v.uf,
      v.cidade,
      v.cargo,
      v.tipo,
      v.numero ?? '',
      v.candidateNome ?? '',
      v.partido ?? '',
      v.ipHash,
    ]),
  ];
  return linhas
    .map((linha) => linha.map((campo) => `"${String(campo).replace(/"/g, '""')}"`).join(';'))
    .join('\n');
}

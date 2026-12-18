'use client';

import { CARGOS, type Vote } from '@/lib/types';
import { UFS } from '@/lib/ufs';
import { dataHora, pontosDoVoto } from './tipos';
import { fmtPontos } from './tipos';

type Props = {
  votosFiltrados: Vote[];
  total: number;
  filtroUf: string;
  setFiltroUf: (valor: string) => void;
  filtroCargo: string;
  setFiltroCargo: (valor: string) => void;
  busca: string;
  setBusca: (valor: string) => void;
  exportarCsv: () => void;
};

export default function Votos({
  votosFiltrados,
  total,
  filtroUf,
  setFiltroUf,
  filtroCargo,
  setFiltroCargo,
  busca,
  setBusca,
  exportarCsv,
}: Props) {
  const pontosFiltrados = votosFiltrados.reduce((s, v) => s + pontosDoVoto(v.createdAt), 0);
  const validos = votosFiltrados.filter((v) => v.tipo === 'valido').length;
  const brancos = votosFiltrados.filter((v) => v.tipo === 'branco').length;
  const nulos = votosFiltrados.filter((v) => v.tipo === 'nulo').length;

  return (
    <section className="stack">
      <div className="filters">
        <label className="field field-inline">
          <span>Estado</span>
          <select value={filtroUf} onChange={(e) => setFiltroUf(e.target.value)}>
            <option value="">Todas as UF</option>
            {UFS.map((u) => (
              <option key={u.uf} value={u.uf}>
                {u.uf} — {u.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="field field-inline">
          <span>Cargo</span>
          <select value={filtroCargo} onChange={(e) => setFiltroCargo(e.target.value)}>
            <option value="">Todos os cargos</option>
            {CARGOS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field field-inline field-grow">
          <span>Buscar</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Candidato, cidade, número, UF…"
          />
        </label>
        <button className="btn-ghost" onClick={exportarCsv} disabled={votosFiltrados.length === 0}>
          Exportar CSV
        </button>
      </div>

      <article className="card">
        <header className="card-head">
          <h2>Votos individuais</h2>
          <span>
            {votosFiltrados.length} de {total} votos · {fmtPontos(pontosFiltrados)} pontos
          </span>
        </header>

        {votosFiltrados.length > 0 && (
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12, fontSize: 12.5, color: '#52604e' }}>
            <span><b style={{ color: '#14532d' }}>Válidos:</b> {validos}</span>
            <span><b>Brancos:</b> {brancos}</span>
            <span><b style={{ color: '#8c1d14' }}>Nulos:</b> {nulos}</span>
            <span><b>Estados:</b> {new Set(votosFiltrados.map((v) => v.uf)).size}</span>
          </div>
        )}

        {votosFiltrados.length === 0 ? (
          <p className="muted">Nenhum voto encontrado com estes filtros.</p>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Data / hora</th>
                  <th>UF</th>
                  <th>Cidade</th>
                  <th>Cargo</th>
                  <th>Voto</th>
                  <th className="num">Número</th>
                  <th>Tipo</th>
                  <th>Aparelho</th>
                </tr>
              </thead>
              <tbody>
                {votosFiltrados.slice(0, 400).map((v) => (
                  <tr key={v.id}>
                    <td className="mono">{dataHora(v.createdAt)}</td>
                    <td>{v.uf}</td>
                    <td>{v.cidade}</td>
                    <td>{v.cargo}</td>
                    <td>{v.candidateNome ?? (v.tipo === 'branco' ? 'BRANCO' : 'NULO')}</td>
                    <td className="num mono">{v.numero ?? '—'}</td>
                    <td>
                      <span className={`tag tag-${v.tipo}`}>
                        {v.tipo === 'valido' ? 'válido' : v.tipo}
                      </span>
                    </td>
                    <td className="mono muted">{v.ipHash.slice(0, 8)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {votosFiltrados.length > 400 && (
          <p className="muted" style={{ marginTop: 10 }}>
            Mostrando os 400 votos mais recentes. Use o CSV para a lista completa.
          </p>
        )}
      </article>
    </section>
  );
}
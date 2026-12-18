'use client';

import { fmtPontos, fmtNumero, pct, type CargoResumo, type CidadeResumo, type EstadoResumo, type Resumo } from './tipos';
import { CARGOS, type Candidate } from '@/lib/types';
import Periodo from './Periodo';

type Props = {
  resumo: Resumo;
  porCargo: CargoResumo[];
  porEstado: EstadoResumo[];
  porCidade: CidadeResumo[];
  candidates?: Candidate[];
};

function Kpi({ titulo, valor, sub }: { titulo: string; valor: number | string; sub?: string }) {
  return (
    <div className="kpi">
      <span>{titulo}</span>
      <strong>{valor}</strong>
      {sub && <span style={{ fontSize: 11, textTransform: 'none', letterSpacing: 0, fontWeight: 500, color: '#7a8778' }}>{sub}</span>}
    </div>
  );
}

export default function Resultados({ resumo, porCargo, porEstado, porCidade, candidates }: Props) {
  const totalPontos = resumo.pontosTotal ?? resumo.total;
  const validosTotal = porCargo.reduce((s, c) => s + c.validos, 0);
  const brancosTotal = porCargo.reduce((s, c) => s + c.brancos, 0);
  const nulosTotal = porCargo.reduce((s, c) => s + c.nulos, 0);

  return (
    <section className="stack">
      <Periodo />

      <div className="kpis">
        <Kpi titulo="Pontos totais" valor={fmtPontos(totalPontos)} sub={`${fmtNumero(resumo.total)} votos registrados`} />
        <Kpi titulo="Votos válidos" valor={fmtPontos(validosTotal)} sub={`${pct(validosTotal, totalPontos)} do total`} />
        <Kpi titulo="Votos em branco" valor={fmtPontos(brancosTotal)} sub={`${pct(brancosTotal, totalPontos)} do total`} />
        <Kpi titulo="Votos nulos" valor={fmtPontos(nulosTotal)} sub={`${pct(nulosTotal, totalPontos)} do total`} />
        <Kpi titulo="Eleitores (aparelhos)" valor={resumo.eleitores} sub="aparelhos únicos" />
        <Kpi titulo="Estados atingidos" valor={`${resumo.estados} / 8`} sub="dos 8 estados" />
        <Kpi titulo="Cargos votados" valor={porCargo.filter((c) => c.total > 0).length} sub={`de ${CARGOS.length} cargos`} />
      </div>

      {resumo.total === 0 && (
        <div className="empty">
          Nenhum voto ainda. Abra a urna no painel de configuração, vote e os resultados aparecem aqui automaticamente.
        </div>
      )}

      <div className="grid-2">
        {porCargo.map((item) => {
          const totalCargo = item.total || 1;
          const maisVotado = item.ranking.reduce((a, b) => (b.pontos > a.pontos ? b : a), item.ranking[0]);
          return (
            <article className="card" key={item.cargo}>
              <header className="card-head">
                <h2>{item.cargo}</h2>
                <span>{fmtPontos(item.total)} pontos · {item.ranking.filter((r) => r.total > 0).length} candidatos com votos</span>
              </header>
              {item.ranking.length === 0 && <p className="muted">Sem candidatos neste cargo.</p>}
              <div className="ranking">
                {item.ranking.map((cand, i) => {
                  const maxPontos = item.ranking[0]?.pontos || 1;
                  const pctCargo = item.total > 0 ? (cand.pontos / item.total) * 100 : 0;
                  return (
                    <div className="rank-row" key={`${cand.nome}-${cand.uf ?? ''}`}>
                      <span className="rank-pos">{i + 1}º</span>
                      <div className="rank-info">
                        <div className="rank-top">
                          <span className="rank-name">
                            {cand.nome}{cand.uf ? ` — ${cand.uf}` : ''}
                          </span>
                          <span className="rank-num">
                            {fmtPontos(cand.pontos)} · {pctCargo.toFixed(1).replace('.', ',')}%
                          </span>
                        </div>
                        <div className="bar">
                          <span style={{ width: `${maxPontos ? (cand.pontos / maxPontos) * 100 : 0}%` }} />
                        </div>
                        <span className="rank-party">
                          {cand.partido} · {fmtNumero(cand.total)} voto{cand.total === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <footer className="card-foot">
                <span>Válidos: {fmtPontos(item.validos)}</span>
                <span>Brancos: {fmtPontos(item.brancos)}</span>
                <span>Nulos: {fmtPontos(item.nulos)}</span>
                <span>Total: {fmtPontos(item.total)}</span>
              </footer>
            </article>
          );
        })}
      </div>

      {candidates && candidates.length > 0 && (
        <article className="card">
          <header className="card-head">
            <h2>Detalhamento de todos os candidatos</h2>
            <span>{candidates.length} candidatos cadastrados</span>
          </header>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Cargo</th>
                  <th className="num">Nº</th>
                  <th>Nome</th>
                  <th>Partido</th>
                  <th>Estado</th>
                  <th className="num">Votos</th>
                  <th className="num">Pontos</th>
                  <th className="num">%</th>
                </tr>
              </thead>
              <tbody>
                {CARGOS.flatMap((cargo) => candidates.filter((c) => c.cargo === cargo)).map((c) => {
                  const res = porCargo.find((p) => p.cargo === c.cargo);
                  const rank = res?.ranking.find((r) => r.nome === c.nome && (r.uf ?? null) === (c.uf ?? null));
                  const votos = rank?.total ?? 0;
                  const pontos = rank?.pontos ?? 0;
                  const totalCargo = res?.total ?? 0;
                  const porcentagem = totalCargo > 0 ? (pontos / totalCargo) * 100 : 0;
                  return (
                    <tr key={c.id}>
                      <td>{c.cargo}</td>
                      <td className="num mono">{c.numero}</td>
                      <td>{c.nome}</td>
                      <td>{c.partido}</td>
                      <td>{c.uf ?? 'Todos'}</td>
                      <td className="num">{fmtNumero(votos)}</td>
                      <td className="num">{fmtPontos(pontos)}</td>
                      <td className="num">{porcentagem.toFixed(1).replace('.', ',')}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      )}

      <div className="grid-2">
        <article className="card">
          <header className="card-head">
            <h2>Votos por estado</h2>
            <span>{porEstado.length} estados com votos</span>
          </header>
          {porEstado.length === 0 ? (
            <p className="muted">Sem dados.</p>
          ) : (
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>UF</th>
                    <th>Estado</th>
                    <th className="num">Pontos</th>
                    <th className="num">%</th>
                    <th className="num">Válidos</th>
                    <th className="num">Brancos</th>
                    <th className="num">Nulos</th>
                  </tr>
                </thead>
                <tbody>
                  {porEstado.map((estado) => (
                    <tr key={estado.uf}>
                      <td>
                        <span className="uf-chip">{estado.uf}</span>
                      </td>
                      <td>{estado.nome}</td>
                      <td className="num">{fmtPontos(estado.total)}</td>
                      <td className="num">{pct(estado.total, totalPontos)}</td>
                      <td className="num">{fmtPontos(estado.validos)}</td>
                      <td className="num">{fmtPontos(estado.brancos)}</td>
                      <td className="num">{fmtPontos(estado.nulos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="card">
          <header className="card-head">
            <h2>Cidades com mais votos</h2>
            <span>top {porCidade.length}</span>
          </header>
          {porCidade.length === 0 ? (
            <p className="muted">Sem dados.</p>
          ) : (
            <div className="ranking">
              {porCidade.map((cidade, i) => {
                const max = porCidade[0]?.total || 1;
                return (
                  <div className="rank-row" key={`${cidade.uf}-${cidade.cidade}`}>
                    <span className="rank-pos">{i + 1}º</span>
                    <div className="rank-info">
                      <div className="rank-top">
                        <span className="rank-name">
                          {cidade.cidade} — {cidade.uf}
                        </span>
                        <span className="rank-num">{fmtPontos(cidade.total)}</span>
                      </div>
                      <div className="bar">
                        <span style={{ width: `${(cidade.total / max) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
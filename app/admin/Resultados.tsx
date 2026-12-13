'use client';

import { fmtPontos, fmtNumero, pct, type CargoResumo, type CidadeResumo, type EstadoResumo, type Resumo } from './tipos';
import Periodo from './Periodo';

type Props = {
  resumo: Resumo;
  porCargo: CargoResumo[];
  porEstado: EstadoResumo[];
  porCidade: CidadeResumo[];
};

function Kpi({ titulo, valor }: { titulo: string; valor: number | string }) {
  return (
    <div className="kpi">
      <span>{titulo}</span>
      <strong>{valor}</strong>
    </div>
  );
}

export default function Resultados({ resumo, porCargo, porEstado, porCidade }: Props) {
  const validosPts = porCargo.reduce((s, c) => s + c.validos, 0);
  const brancosPts = porCargo.reduce((s, c) => s + c.brancos, 0);
  const nulosPts = porCargo.reduce((s, c) => s + c.nulos, 0);
  return (
    <section className="stack">
      <Periodo />
      <div className="kpis">
        <Kpi titulo="Pontos registrados" valor={fmtPontos(resumo.pontosTotal ?? resumo.total)} />
        <Kpi titulo="Detalhes dos votos" valor={`${fmtNumero(resumo.total)} votos`} />
        <Kpi titulo="Votos válidos (pontos)" valor={fmtPontos(validosPts)} />
        <Kpi titulo="Brancos (pontos)" valor={fmtPontos(brancosPts)} />
        <Kpi titulo="Nulos (pontos)" valor={fmtPontos(nulosPts)} />
        <Kpi titulo="Eleitores (aparelhos)" valor={resumo.eleitores} />
        <Kpi titulo="Estados atingidos" valor={`${resumo.estados} / 27`} />
      </div>

      {resumo.total === 0 && (
        <div className="empty">
          Nenhum voto ainda. Abra a urna, vote e os resultados aparecem aqui automaticamente.
        </div>
      )}

      <div className="grid-2">
        {porCargo.map((item) => (
          <article className="card" key={item.cargo}>
            <header className="card-head">
              <h2>{item.cargo}</h2>
              <span>{fmtPontos(item.total)} pontos</span>
            </header>
            {item.ranking.length === 0 && <p className="muted">Sem candidatos neste cargo.</p>}
            <div className="ranking">
              {item.ranking.map((cand, i) => (
                <div className="rank-row" key={cand.nome}>
                  <span className="rank-pos">{i + 1}º</span>
                  <div className="rank-info">
                    <div className="rank-top">
                      <span className="rank-name">{cand.nome}</span>
                      <span className="rank-num">
                        {fmtPontos(cand.pontos)} · {pct(cand.total, item.ranking.reduce((s, r) => s + r.total, 0))}
                      </span>
                    </div>
                    <div className="bar">
                      <span style={{ width: `${item.ranking[0]?.pontos ? (cand.pontos / item.ranking[0].pontos) * 100 : 0}%` }} />
                    </div>
                    <span className="rank-party">{cand.partido}</span>
                  </div>
                </div>
              ))}
            </div>
            <footer className="card-foot">
              <span>Brancos: {fmtPontos(item.brancos)}</span>
              <span>Nulos: {fmtPontos(item.nulos)}</span>
              <span>Válidos: {fmtPontos(item.validos)}</span>
            </footer>
          </article>
        ))}
      </div>

      <div className="grid-2">
        <article className="card">
          <header className="card-head">
            <h2>Votos por estado</h2>
            <span>{porEstado.length} UFs</span>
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
                    <th className="num">Votos</th>
                    <th className="num">%</th>
                    <th className="num">Brancos</th>
                    <th className="num">Nulos</th>
                  </tr>
                </thead>
                <tbody>
                  {porEstado.map((estado) => (
                    <tr key={estado.uf}>
                      <td>
                        <span
                          className="uf-chip"
                          style={{
                            opacity: Math.min(
                              1,
                              0.35 + (estado.total / (porEstado[0]?.total || 1)) * 0.65,
                            ),
                          }}
                        >
                          {estado.uf}
                        </span>
                      </td>
                      <td>{estado.nome}</td>
                      <td className="num">{fmtPontos(estado.total)}</td>
                      <td className="num">{pct(estado.total, resumo.pontosTotal ?? resumo.total)}</td>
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
              {porCidade.map((cidade, i) => (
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
                      <span style={{ width: `${(cidade.total / (porCidade[0]?.total || 1)) * 100}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}

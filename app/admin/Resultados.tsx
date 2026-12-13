'use client';

import { pct, type CargoResumo, type CidadeResumo, type EstadoResumo, type Resumo } from './tipos';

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
  return (
    <section className="stack">
      <div className="kpis">
        <Kpi titulo="Votos registrados" valor={resumo.total} />
        <Kpi titulo="Votos válidos" valor={resumo.validos} />
        <Kpi titulo="Brancos" valor={resumo.brancos} />
        <Kpi titulo="Nulos" valor={resumo.nulos} />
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
              <span>{item.total} votos</span>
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
                        {cand.total} · {pct(cand.total, item.validos)}
                      </span>
                    </div>
                    <div className="bar">
                      <span
                        style={{ width: `${item.validos ? (cand.total / item.validos) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="rank-party">{cand.partido}</span>
                  </div>
                </div>
              ))}
            </div>
            <footer className="card-foot">
              <span>Brancos: {item.brancos}</span>
              <span>Nulos: {item.nulos}</span>
              <span>Válidos: {item.validos}</span>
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
                      <td className="num">{estado.total}</td>
                      <td className="num">{pct(estado.total, resumo.total)}</td>
                      <td className="num">{estado.brancos}</td>
                      <td className="num">{estado.nulos}</td>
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
                      <span className="rank-num">{cidade.total}</span>
                    </div>
                    <div className="bar">
                      <span
                        style={{ width: `${(cidade.total / (porCidade[0]?.total || 1)) * 100}%` }}
                      />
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

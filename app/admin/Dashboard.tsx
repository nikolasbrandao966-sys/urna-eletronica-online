'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CARGOS, type Candidate, type Vote } from '@/lib/types';
import { ufInfo } from '@/lib/ufs';
import { NOME_ELEICAO } from '@/lib/marca';
import Candidatos from './Candidatos';
import Config from './Config';
import Resultados from './Resultados';
import Votos from './Votos';
import { FORM_VAZIO, pontosDoVoto, type Aba, type CargoResumo, type CidadeResumo[];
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
      <Periodo />
      <div className="kpis">
        <Kpi titulo="Pontos registrados" valor={fmtPontos(resumo.pontosTotal ?? resumo.total)} />
        <Kpi titulo="Detalhes dos votos" valor={`${fmtPontos(resumo.total)} votos`} />
        <Kpi titulo="Votos válidos (pontos)" valor={fmtPontos(porCargo.reduce((s, c) => s + c.validos, 0))} />
        <Kpi titulo="Brancos (pontos)" valor={fmtPontos(porCargo.reduce((s, c) => s + c.brancos, 0))} />
        <Kpi titulo="Nulos (pontos)" valor={fmtPontos(porCargo.reduce((s, c) => s + c.nulos, 0))} />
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
                        {fmtPontos(cand.pontos)} · {pct(cand.total, porCargo.reduce((s, c) => s + c.ranking.reduce((x, r) => x + r.total, 0), 0) || item.validos ? cand.total : 0)}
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
                     <th className="num">Vontos</th>
                   || item.validos ? cand.total : 0)}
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
            </div>
            </footer>
          </article>
        ))}
      </div>
      </div>
    <section>
       Enorme total de votos, pode ser uma boa ocasiao para testar, continua com seu trabalho. </div>
    </section>
  ;
}
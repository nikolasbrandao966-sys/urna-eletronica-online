'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { NOME_ELEICAO } from '@/lib/marca';
import { CARGOS, cargoViceLabel, type Candidate, type Cargo, type NewVoteInput } from '@/lib/types';
import { UFS, ufInfo } from '@/lib/ufs';
import {
  initMute,
  playConfirm,
  playError,
  playFim,
  playKey,
  setMuted,
} from '@/lib/sound';

type Fase = 'inicio' | 'votando' | 'fim';
type Flash = null | 'ok' | 'branco' | 'nulo';

const DIGITS: Record<Cargo, number> = {
  Presidente: 2,
  Governador: 2,
  Senador: 2,
  'Deputado Federal': 4,
};

function iniciais(nome: string): string {
  const parts = nome.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export default function HomePage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [fase, setFase] = useState<Fase>('inicio');
  const [indice, setIndice] = useState(0);
  const [digitos, setDigitos] = useState('');
  const [branco, setBranco] = useState(false);
  const [flash, setFlash] = useState<Flash>(null);
  const [selecoes, setSelecoes] = useState<NewVoteInput[]>([]);
  const [uf, setUf] = useState('');
  const [cidade, setCidade] = useState('');
  const [hora, setHora] = useState('');
  const [mudo, setMudoState] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setMudoState(initMute());
    const tick = () =>
      setHora(
        new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      );
    tick();
    const timer = window.setInterval(tick, 1000);

    const savedUf = window.localStorage.getItem('urna:uf');
    const savedCidade = window.localStorage.getItem('urna:cidade');
    if (savedUf) setUf(savedUf);
    if (savedCidade) setCidade(savedCidade);

    fetch('/api/candidates')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('falha'))))
      .then((data: { candidates: Candidate[] }) => setCandidates(data.candidates ?? []))
      .catch(() => setErro('Não foi possível carregar os candidatos.'))
      .finally(() => setCarregando(false));

    return () => window.clearInterval(timer);
  }, []);

  const cargosAtivos = useMemo(
    () => CARGOS.filter((cargo) => candidates.some((c) => c.cargo === cargo)),
    [candidates],
  );

  const cargoAtual = cargosAtivos[indice];
  const totalDigitos = cargoAtual ? DIGITS[cargoAtual] : 2;
  const candidatosDoCargo = candidates.filter((c) => c.cargo === cargoAtual);
  const numeroDigitado = digitos.padStart(totalDigitos, '0');
  const candidato = candidatosDoCargo.find((c) => c.numero === numeroDigitado);
  const completo = digitos.length === totalDigitos;
  const travado = flash !== null || enviando;

  const nomeCidade = uf ? ufInfo(uf)?.cidades ?? [] : [];
  const podeIniciar = Boolean(uf) && cidade.trim().length >= 2 && cargosAtivos.length > 0;

  function iniciar() {
    if (!podeIniciar) {
      playError();
      return;
    }
    window.localStorage.setItem('urna:uf', uf);
    window.localStorage.setItem('urna:cidade', cidade.trim());
    playKey();
    setFase('votando');
    setIndice(0);
    setDigitos('');
    setBranco(false);
    setFlash(null);
    setSelecoes([]);
    setErro('');
  }

  function digitar(d: string) {
    if (travado || fase !== 'votando') return;
    if (branco) return;
    if (digitos.length >= totalDigitos) return;
    playKey();
    setDigitos(digitos + d);
  }

  function corrigir() {
    if (travado || fase !== 'votando') return;
    playKey();
    setDigitos('');
    setBranco(false);
  }

  function votarBranco() {
    if (travado || fase !== 'votando' || digitos.length > 0) return;
    playKey();
    setBranco(true);
  }

  function registrar(novo: NewVoteInput) {
    const todas = [...selecoes, novo];
    setSelecoes(todas);
    setFlash(novo.tipo === 'valido' ? 'ok' : novo.tipo);
    window.setTimeout(() => {
      if (indice + 1 < cargosAtivos.length) {
        setIndice(indice + 1);
        setDigitos('');
        setBranco(false);
        setFlash(null);
      } else {
        void finalizar(todas);
      }
    }, 950);
  }

  async function finalizar(todas: NewVoteInput[]) {
    playFim();
    setFase('fim');
    setEnviando(true);
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uf, cidade, votos: todas }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErro(data.error || 'O voto não pôde ser registrado.');
      }
    } catch {
      setErro('Sem conexão: o voto não foi registrado.');
    } finally {
      setEnviando(false);
    }
  }

  function confirmar() {
    if (travado || fase !== 'votando' || !cargoAtual) return;

    if (branco) {
      playConfirm();
      registrar({ cargo: cargoAtual, numero: null, tipo: 'branco' });
      return;
    }
    if (!completo) {
      playError();
      return;
    }
    playConfirm();
    if (candidato) {
      registrar({ cargo: cargoAtual, numero: candidato.numero, tipo: 'valido' });
    } else {
      registrar({ cargo: cargoAtual, numero: numeroDigitado, tipo: 'nulo' });
    }
  }

  function reiniciar() {
    playKey();
    setFase('inicio');
    setIndice(0);
    setDigitos('');
    setBranco(false);
    setFlash(null);
    setSelecoes([]);
    setErro('');
  }

  function alternarSom() {
    const proximo = !mudo;
    setMudoState(proximo);
    setMuted(proximo);
    if (!proximo) playKey();
  }

  return (
    <main className="page">
      <section className="urna-wrap">
        <div className="urna">
          <header className="urna-top">
            <div className="brand">
              <div className="seal">
                <span>TSE</span>
              </div>
              <div className="brand-text">
                <h1>{NOME_ELEICAO.toUpperCase()}</h1>
                <p>Urna eletrônica · Simulador</p>
              </div>
            </div>
            <div className="urna-status">
              <span className={`led ${fase === 'votando' ? 'led-on' : ''}`} />
              <span>UE 2026</span>
            </div>
          </header>

          <div className="urna-main">
            <div className="screen" aria-live="polite">
              <div className="screen-bar">
                <span>URNA ELETRÔNICA</span>
                <span className="screen-clock">{hora || '--:--:--'}</span>
              </div>

              <div className="screen-body">
                {fase === 'inicio' && (
                  <div className="welcome">
                    <h2>Identificação do eleitor</h2>
                    <p className="welcome-sub">
                      Informe o estado e o município da sua seção eleitoral para começar.
                    </p>

                    <label className="field">
                      <span>Estado (UF)</span>
                      <select value={uf} onChange={(e) => setUf(e.target.value)}>
                        <option value="">Selecione…</option>
                        {UFS.map((item) => (
                          <option key={item.uf} value={item.uf}>
                            {item.uf} — {item.nome}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="field">
                      <span>Município</span>
                      <input
                        list="cidades"
                        value={cidade}
                        placeholder={uf ? 'Digite a cidade' : 'Escolha o estado primeiro'}
                        onChange={(e) => setCidade(e.target.value)}
                        maxLength={80}
                      />
                      <datalist id="cidades">
                        {nomeCidade.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </label>

                    <button className="btn-start" onClick={iniciar} disabled={!podeIniciar}>
                      INICIAR VOTAÇÃO
                    </button>

                    {carregando && <p className="note">Carregando candidatos…</p>}
                    {!carregando && cargosAtivos.length === 0 && (
                      <p className="note note-error">
                        Nenhum candidato cadastrado. Peça ao administrador para lançar os candidatos
                        no <Link href="/admin">painel</Link>.
                      </p>
                    )}
                  </div>
                )}

                {fase === 'votando' && cargoAtual && (
                  <div className={`vote ${flash ? `vote-flash vote-${flash}` : ''}`}>
                    <div className="vote-head">
                      <span>SEU VOTO PARA</span>
                      <strong>{cargoAtual.toUpperCase()}</strong>
                    </div>

                    <div className="vote-mid">
                      <div className="digits" aria-label="Números digitados">
                        {Array.from({ length: totalDigitos }).map((_, i) => (
                          <span key={i} className={`digit ${branco ? 'digit-blank' : ''}`}>
                            {branco ? '' : digitos[i] ?? ''}
                          </span>
                        ))}
                      </div>

                      <div className="cand">
                        {branco ? (
                          <div className="cand-blank">
                            <span>VOTO EM BRANCO</span>
                          </div>
                        ) : candidato ? (
                          <>
                            <div className="cand-photo">
                              {candidato.foto ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={candidato.foto} alt={`Foto de ${candidato.nome}`} />
                              ) : (
                                <span>{iniciais(candidato.nome)}</span>
                              )}
                            </div>
                            <div className="cand-info">
                              <p className="cand-name">{candidato.nome}</p>
                              <p className="cand-party">{candidato.partido}</p>
                              {candidato.vice && (
                                <p className="cand-vice">
                                  {cargoViceLabel(cargoAtual)}: {candidato.vice}
                                </p>
                              )}
                            </div>
                          </>
                        ) : completo ? (
                          <div className="cand-error">
                            <span>NÚMERO ERRADO</span>
                            <small>Confirme para votar nulo</small>
                          </div>
                        ) : (
                          <div className="cand-waiting">
                            <span>Digite o número do candidato</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="vote-foot">
                      {flash === 'ok' && <span className="flash-msg">VOTO CONFIRMADO</span>}
                      {flash === 'branco' && <span className="flash-msg">VOTO EM BRANCO CONFIRMADO</span>}
                      {flash === 'nulo' && <span className="flash-msg">VOTO NULO CONFIRMADO</span>}
                      {!flash && (
                        <span className="hint">
                          Aperte <b>CONFIRMA</b> para confirmar este voto
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {fase === 'fim' && (
                  <div className="fim">
                    <div className="fim-badge">FIM</div>
                    <p className="fim-title">Obrigado por votar!</p>
                    <p className="fim-sub">
                      Seu voto foi registrado para {cidade} — {uf}.
                    </p>
                    {erro && <p className="note note-error">{erro}</p>}
                    <button className="btn-start" onClick={reiniciar}>
                      VOTAR NOVAMENTE
                    </button>
                  </div>
                )}
              </div>

              <div className="screen-bar screen-bar-bottom">
                <span>
                  {fase === 'votando'
                    ? `VOTO ${indice + 1} DE ${cargosAtivos.length}`
                    : fase === 'fim'
                      ? 'VOTAÇÃO ENCERRADA'
                      : 'MESA RECEPTORA'}
                </span>
                <span className="screen-uf">
                  {uf || '--'} {cidade ? `· ${cidade}` : ''}
                </span>
              </div>
            </div>

            <div className="keypad">
              <div className="keys">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    className="key"
                    onClick={() => digitar(d)}
                    disabled={fase !== 'votando' || travado}
                  >
                    {d}
                  </button>
                ))}
                <button
                  className="key key-zero"
                  onClick={() => digitar('0')}
                  disabled={fase !== 'votando' || travado}
                >
                  0
                </button>
              </div>

              <div className="keys-actions">
                <button
                  className="key key-branco"
                  onClick={votarBranco}
                  disabled={fase !== 'votando' || travado}
                >
                  BRANCO
                </button>
                <button
                  className="key key-corrige"
                  onClick={corrigir}
                  disabled={fase !== 'votando' || travado}
                >
                  CORRIGE
                </button>
                <button
                  className="key key-confirma"
                  onClick={confirmar}
                  disabled={fase !== 'votando' || travado}
                >
                  CONFIRMA
                </button>
              </div>
            </div>
          </div>

          <footer className="urna-foot">
            <span>SIMULADOR EDUCACIONAL — NÃO É UMA VOTAÇÃO OFICIAL</span>
            <button className="sound-toggle" onClick={alternarSom} aria-pressed={!mudo}>
              SOM {mudo ? 'DESLIGADO' : 'LIGADO'}
            </button>
          </footer>
        </div>
      </section>

      <aside className="side">
        <div className="side-card">
          <h2>Como votar</h2>
          <ol>
            <li>Escolha o estado e a cidade da sua seção.</li>
            <li>Digite o número do candidato no teclado.</li>
            <li>Confira nome e partido na tela.</li>
            <li>Aperte <b>CONFIRMA</b> e vote no próximo cargo.</li>
          </ol>
        </div>

        <div className="side-card">
          <h2>{NOME_ELEICAO}</h2>
          <ul className="cargo-list">
            {CARGOS.map((cargo) => (
              <li key={cargo}>
                <span>{cargo}</span>
                <b>{candidates.filter((c) => c.cargo === cargo).length} candidatos</b>
              </li>
            ))}
          </ul>
        </div>

        <div className="side-card">
          <h2>Painel do administrador</h2>
          <p>Lance candidatos e acompanhe cada voto, com estado e cidade.</p>
          <Link className="btn-admin" href="/admin">
            ABRIR PAINEL
          </Link>
        </div>

        <p className="disclaimer">
          Projeto de demonstração. Não coleta dados pessoais: apenas estado, município e um
          identificador técnico embaralhado do aparelho.
        </p>
      </aside>
    </main>
  );
}

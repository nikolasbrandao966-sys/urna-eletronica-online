'use client';
import { useEffect, useMemo, useState } from 'react';
import { CARGOS, apareceNoEstado, cargoDeEstado, type Candidate, type Cargo, type NewVoteInput } from '@/lib/types';
import { NOME_ELEICAO } from '@/lib/marca';
import { initMute, playConfirm, playError, playFim, playKey, playKeyBaixa, setMuted } from '@/lib/sound';
import { DIGITS, TelaFim, TelaInicio, TelaVoto, BarraLateral } from './urna/Telas';
import { Teclado } from './urna/Teclado';
import type { Fase, Flash } from './urna/tipos';

type EleicaoPublica = { aberta: boolean; abreEm: string | null; fechaEm: string | null; abertaAgora: boolean; turno?: number };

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
  const [eleicao, setEleicao] = useState<EleicaoPublica | null>(null);
  const [votosUsados, setVotosUsados] = useState(0);
  const jaVotou = votosUsados >= 2;
  const [agora, setAgora] = useState(Date.now());

  useEffect(() => {
    setMudoState(initMute());
    const tick = () => setHora(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const timer = window.setInterval(tick, 1000);
    const relogio = window.setInterval(() => setAgora(Date.now()), 1000);
    const savedUf = window.localStorage.getItem('urna:uf');
    const savedCidade = window.localStorage.getItem('urna:cidade');
    if (savedUf) setUf(savedUf);
    if (savedCidade) setCidade(savedCidade);
    const v = window.localStorage.getItem('urna:votos');
    if (v) setVotosUsados(parseInt(v, 10) || 0);
    else if (window.localStorage.getItem('urna:votou') === '1') setVotosUsados(1);
    fetch('/api/candidates')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('falha'))))
      .then((data: { candidates: Candidate[]; eleicao?: EleicaoPublica }) => {
        setCandidates(data.candidates ?? []);
        if (data.eleicao) {
          setEleicao(data.eleicao);
          const serverTurno = data.eleicao.turno ?? 1;
          const prevTurno = window.localStorage.getItem('urna:turno');
          if (prevTurno !== null && prevTurno !== String(serverTurno)) {
            setVotosUsados(0);
            window.localStorage.setItem('urna:votos', '0');
            window.localStorage.removeItem('urna:votou');
          }
          window.localStorage.setItem('urna:turno', String(serverTurno));
        }
      })
      .catch(() => setErro('Não foi possível carregar os candidatos.'))
      .finally(() => setCarregando(false));
    return () => { window.clearInterval(timer); window.clearInterval(relogio); };
  }, []);

  // Cargos de estado (Governador, Senador, Deputado Estadual) só entram na
  // urna se houver candidato daquele estado. Presidente e Deputado Federal
  // valem para todos os estados.
  const visiveis = useMemo(
    () =>
      uf
        ? candidates.filter((c) => apareceNoEstado(c, uf))
        : candidates.filter((c) => (c.cargo === 'Presidente' || c.cargo === 'Deputado Federal') && !c.uf),
    [candidates, uf],
  );
  const cargosAtivos = useMemo(
    () => CARGOS.filter((c) => visiveis.some((x) => x.cargo === c)),
    [visiveis],
  );
  const cargoAtual = cargosAtivos[indice];
  const totalDigitos = cargoAtual ? DIGITS[cargoAtual] : 2;
  const candidatosDoCargo = visiveis.filter((c) => c.cargo === cargoAtual);
  const numeroDigitado = digitos.padStart(totalDigitos, '0');
  const candidato = candidatosDoCargo.find((c) => c.numero === numeroDigitado);
  const completo = digitos.length === totalDigitos;
  const travado = flash !== null || enviando;
  const abertaAgora = useMemo(() => {
    if (!eleicao) return false;
    if (!eleicao.aberta) return false;
    if (eleicao.abreEm && agora < new Date(eleicao.abreEm).getTime()) return false;
    if (eleicao.fechaEm && agora >= new Date(eleicao.fechaEm).getTime()) return false;
    return true;
  }, [eleicao, agora]);
  const podeIniciar = abertaAgora && !jaVotou && Boolean(uf) && cidade.trim().length >= 2 && cargosAtivos.length > 0;
  const semGovernadorDoEstado = Boolean(uf) && cargoDeEstado('Governador') &&
    !candidates.some((c) => c.cargo === 'Governador' && apareceNoEstado(c, uf));

  function iniciar() {
    if (!podeIniciar) { playError(); return; }
    window.localStorage.setItem('urna:uf', uf);
    window.localStorage.setItem('urna:cidade', cidade.trim());
    playKey(); setFase('votando'); setIndice(0); setDigitos(''); setBranco(false); setFlash(null); setSelecoes([]); setErro('');
  }
  function digitar(d: string) {
    if (travado || fase !== 'votando' || branco || digitos.length >= totalDigitos) return;
    playKey(); setDigitos(digitos + d);
  }
  function corrigir() {
    if (travado || fase !== 'votando') return;
    playKeyBaixa(); setDigitos(''); setBranco(false);
  }
  function votarBranco() {
    if (travado || fase !== 'votando' || digitos.length > 0) return;
    playKeyBaixa(); setBranco(true);
  }
  async function finalizar(todas: NewVoteInput[]) {
    playFim(); setFase('fim'); setEnviando(true);
    try {
      const aparelho = window.localStorage.getItem('urna:aparelho') || crypto.randomUUID();
      window.localStorage.setItem('urna:aparelho', aparelho);
      const res = await fetch('/api/votes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uf, cidade, aparelho, votos: todas }) });
      if (res.ok) {
        const novo = votosUsados + 1;
        setVotosUsados(novo);
        window.localStorage.setItem('urna:votos', String(novo));
        if (novo >= 2) window.localStorage.setItem('urna:votou', '1');
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErro(data.error || 'O voto não pôde ser registrado.');
      }
    } catch { setErro('Sem conexão: o voto não foi registrado.'); }
    finally { setEnviando(false); }
  }
  function registrar(novo: NewVoteInput) {
    const todas = [...selecoes, novo];
    setSelecoes(todas);
    setFlash(novo.tipo === 'valido' ? 'ok' : novo.tipo);
    window.setTimeout(() => {
      if (indice + 1 < cargosAtivos.length) { setIndice(indice + 1); setDigitos(''); setBranco(false); setFlash(null); }
      else { void finalizar(todas); }
    }, 950);
  }
  function confirmar() {
    if (travado || fase !== 'votando' || !cargoAtual) return;
    if (branco) { playConfirm(); registrar({ cargo: cargoAtual, numero: null, tipo: 'branco' }); return; }
    if (!completo) { playError(); return; }
    playConfirm();
    if (candidato) registrar({ cargo: cargoAtual, numero: candidato.numero, tipo: 'valido' });
    else registrar({ cargo: cargoAtual, numero: numeroDigitado, tipo: 'nulo' });
  }
  function reiniciar() {
    if (jaVotou) return;
    playKey(); setFase('inicio'); setIndice(0); setDigitos(''); setBranco(false); setFlash(null); setSelecoes([]); setErro('');
  }
  function alternarSom() {
    const proximo = !mudo; setMudoState(proximo); setMuted(proximo);
    if (!proximo) playKey();
  }

  return (
    <main className="page">
      <section className="urna-wrap">
        <div className="urna">
          <span className="screw screw-tl" aria-hidden="true" />
          <span className="screw screw-tr" aria-hidden="true" />
          <span className="screw screw-bl" aria-hidden="true" />
          <span className="screw screw-br" aria-hidden="true" />
          <header className="urna-top">
            <div className="brand">
              <div className="seal" aria-hidden="true" />
              <div className="brand-text">
                <h1>{NOME_ELEICAO.toUpperCase()}</h1>
                <p>Urna eletrônica · UE 2026</p>
              </div>
            </div>
            <div className="urna-status">
              <span className="status-item"><span className="led led-on" />REDE</span>
              <span className="status-item"><span className="led led-amber" />BATERIA</span>
              <span className="status-item">UE 2026</span>
            </div>
          </header>
          <div className="printer" aria-hidden="true" />
          <div className="urna-main">
            <div className="screen-frame">
            <div className="screen" aria-live="polite">
              <div className="screen-bar"><span>URNA ELETRÔNICA</span><span className="screen-clock">{hora || '--:--:--'}</span></div>
              <div className="screen-body">
                {fase === 'inicio' && (
                  <TelaInicio uf={uf} cidade={cidade} votosUsados={votosUsados} onUf={setUf} onCidade={setCidade} podeIniciar={podeIniciar}
                    onIniciar={iniciar} carregando={carregando} cargosAtivos={cargosAtivos} abertaAgora={abertaAgora}
                    semGovernadorDoEstado={semGovernadorDoEstado} />
                )}
                {fase === 'votando' && cargoAtual && (
                  <TelaVoto cargoAtual={cargoAtual} digitos={digitos} branco={branco} candidato={candidato}
                    completo={completo} totalDigitos={totalDigitos} flash={flash} uf={uf} />
                )}
                {fase === 'fim' && <TelaFim cidade={cidade} uf={uf} erro={erro} votosUsados={votosUsados} onReiniciar={reiniciar} />}
              </div>
              <div className="screen-bar screen-bar-bottom">
                <span>{fase === 'votando' ? `VOTO ${indice + 1} DE ${cargosAtivos.length}` : fase === 'fim' ? 'VOTAÇÃO ENCERRADA' : 'MESA RECEPTORA'}</span>
                <span className="screen-uf">{abertaAgora ? 'ABERTA' : 'FECHADA'} · {uf || '--'} {cidade ? `· ${cidade}` : ''}</span>
              </div>
            </div>
            </div>
            <Teclado travado={travado} votando={fase === 'votando'} onDigitar={digitar} onBranco={votarBranco}
              onCorrige={corrigir} onConfirma={confirmar} />
          </div>
          <footer className="urna-foot">
            <span>{NOME_ELEICAO.toUpperCase()}</span>
            <button className="sound-toggle" onClick={alternarSom} aria-pressed={!mudo}>SOM {mudo ? 'DESLIGADO' : 'LIGADO'}</button>
          </footer>
        </div>
      </section>
      <BarraLateral candidates={candidates} uf={uf} />
    </main>
  );
}

'use client';
import Link from 'next/link';
import { CARGOS, cargoViceLabel, type Candidate, type Cargo } from '@/lib/types';
import { UFS, ufInfo } from '@/lib/ufs';
import { NOME_ELEICAO } from '@/lib/marca';

export const DIGITS: Record<Cargo, number> = {
  Presidente: 2, Governador: 2, Senador: 2, 'Deputado Federal': 4,
};

export function iniciais(nome: string): string {
  const parts = nome.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function TelaInicio(props: {
  uf: string; cidade: string; onUf: (v: string) => void; onCidade: (v: string) => void;
  podeIniciar: boolean; onIniciar: () => void; carregando: boolean; cargosAtivos: Cargo[];
  abertaAgora: boolean;
}) {
  const nomeCidade = props.uf ? ufInfo(props.uf)?.cidades ?? [] : [];
  return (
    <div className="welcome">
      <h2>Identificação do eleitor</h2>
      <p className="welcome-sub">Informe o estado e o município da sua seção eleitoral para começar.</p>
      {!props.abertaAgora ? (
        <p className="note note-error" style={{ textAlign: 'center', fontWeight: 700 }}>
          VOTAÇÃO FECHADA — aguarde o administrador abrir a urna.
        </p>
      ) : (
        <p className="note" style={{ textAlign: 'center', fontWeight: 700 }}>
          Votação aberta. Cada voto vale 1.000 pontos e você pode votar quantas vezes quiser.
        </p>
      )}
      <label className="field"><span>Estado (UF)</span>
        <select value={props.uf} onChange={(e) => props.onUf(e.target.value)}>
          <option value="">Selecione…</option>
          {UFS.map((i) => (<option key={i.uf} value={i.uf}>{i.uf} — {i.nome}</option>))}
        </select>
      </label>
      <label className="field"><span>Município</span>
        <input list="cidades" value={props.cidade} placeholder={props.uf ? 'Digite a cidade' : 'Escolha o estado primeiro'}
          onChange={(e) => props.onCidade(e.target.value)} maxLength={80} />
        <datalist id="cidades">{nomeCidade.map((c) => (<option key={c} value={c} />))}</datalist>
      </label>
      <button className="btn-start" onClick={props.onIniciar} disabled={!props.podeIniciar}>INICIAR VOTAÇÃO</button>
      {props.carregando && <p className="note">Carregando candidatos…</p>}
      {!props.carregando && props.cargosAtivos.length === 0 && (
        <p className="note note-error">Nenhum candidato cadastrado. Peça ao administrador para lançar os candidatos no <Link href="/admin">painel</Link>.</p>
      )}
    </div>
  );
}

export function TelaVoto(props: {
  cargoAtual: Cargo; digitos: string; branco: boolean; candidato?: Candidate;
  completo: boolean; totalDigitos: number; flash: string | null;
}) {
  return (
    <div className={`vote ${props.flash ? `vote-flash vote-${props.flash}` : ''}`}>
      <div className="vote-head"><span>SEU VOTO PARA</span><strong>{props.cargoAtual.toUpperCase()}</strong></div>
      <div className="vote-mid">
        <div className="digits" aria-label="Números digitados">
          {Array.from({ length: props.totalDigitos }).map((_, i) => (
            <span key={i} className={`digit ${props.branco ? 'digit-blank' : ''}`}>{props.branco ? '' : props.digitos[i] ?? ''}</span>
          ))}
        </div>
        <div className="cand">
          {props.branco ? (
            <div className="cand-blank"><span>VOTO EM BRANCO</span></div>
          ) : props.candidato ? (
            <>
              <div className="cand-photo">
                {props.candidato.foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={props.candidato.foto} alt={`Foto de ${props.candidato.nome}`} />
                ) : (<span>{iniciais(props.candidato.nome)}</span>)}
              </div>
              <div className="cand-info">
                <p className="cand-name">{props.candidato.nome}</p>
                <p className="cand-party">{props.candidato.partido}</p>
                {props.candidato.vice && (<p className="cand-vice">{cargoViceLabel(props.cargoAtual)}: {props.candidato.vice}</p>)}
              </div>
            </>
          ) : props.completo ? (
            <div className="cand-error"><span>NÚMERO ERRADO</span><small>Confirme para votar nulo</small></div>
          ) : (
            <div className="cand-waiting"><span>Digite o número do candidato</span></div>
          )}
        </div>
      </div>
      <div className="vote-foot">
        {props.flash === 'ok' && <span className="flash-msg">VOTO CONFIRMADO</span>}
        {props.flash === 'branco' && <span className="flash-msg">VOTO EM BRANCO CONFIRMADO</span>}
        {props.flash === 'nulo' && <span className="flash-msg">VOTO NULO CONFIRMADO</span>}
        {!props.flash && (<span className="hint">Aperte <b>CONFIRMA</b> para confirmar este voto</span>)}
      </div>
    </div>
  );
}

export function TelaFim(props: { cidade: string; uf: string; erro: string; onReiniciar: () => void }) {
  return (
    <div className="fim">
      <div className="fim-badge">FIM</div>
      <p className="fim-title">Obrigado por votar!</p>
      <p className="fim-sub">Seu voto foi registrado para {props.cidade} — {props.uf}.</p>
      {props.erro && <p className="note note-error">{props.erro}</p>}
      <button className="btn-start" onClick={props.onReiniciar}>VOTAR NOVAMENTE</button>
    </div>
  );
}

export function BarraLateral(props: { candidates: Candidate[] }) {
  return (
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
            <li key={cargo}><span>{cargo}</span><b>{props.candidates.filter((c) => c.cargo === cargo).length} candidatos</b></li>
          ))}
        </ul>
      </div>
      <div className="side-card">
        <h2>Painel do administrador</h2>
        <p>Lance candidatos e acompanhe cada voto, com estado e cidade.</p>
        <Link className="btn-admin" href="/admin">ABRIR PAINEL</Link>
      </div>
      <p className="disclaimer">Projeto de demonstração. Não coleta dados pessoais: apenas estado, município e um identificador técnico embaralhado do aparelho.</p>
    </aside>
  );
}

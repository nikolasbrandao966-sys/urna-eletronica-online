'use client';
import Link from 'next/link';
import { CARGOS, DIGITS_POR_CARGO, apareceNoEstado, cargoDeEstado, cargoViceLabel, type Candidate, type Cargo, type NewVoteInput } from '@/lib/types';
import { UFS, ufInfo } from '@/lib/ufs';
import { NOME_ELEICAO } from '@/lib/marca';

export const DIGITS: Record<Cargo, number> = DIGITS_POR_CARGO;

export function iniciais(nome: string): string {
  const parts = nome.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function TelaInicio(props: {
  uf: string; cidade: string; votosUsados: number; onUf: (v: string) => void; onCidade: (v: string) => void;
  podeIniciar: boolean; onIniciar: () => void; carregando: boolean; cargosAtivos: Cargo[];
  abertaAgora: boolean; semGovernadorDoEstado?: boolean;
}) {
  const jaVotou = props.votosUsados >= 2;
  const ultimoVoto = props.votosUsados === 1;
  const nomeCidade = props.uf ? ufInfo(props.uf)?.cidades ?? [] : [];
  return (
    <div className="welcome">
      <h2>Identificação do eleitor</h2>
      <p className="welcome-sub">Escolha o estado e a cidade da sua seção eleitoral para começar.</p>
      {!props.abertaAgora ? (
        <p className="note note-error" style={{ textAlign: 'center', fontWeight: 700 }}>
          VOTAÇÃO FECHADA — aguarde o administrador abrir a urna.
        </p>
      ) : jaVotou ? (
        <p className="note note-error" style={{ textAlign: 'center', fontWeight: 700 }}>
          Este aparelho já usou os 2 votos permitidos.
        </p>
      ) : ultimoVoto ? (
        <p className="note note-error" style={{ textAlign: 'center', fontWeight: 700 }}>
          Atenção: este é o seu último voto permitido.
        </p>
      ) : (
        <p className="note" style={{ textAlign: 'center', fontWeight: 700 }}>
          Votação aberta. Cada aparelho pode votar até 2 vezes.
        </p>
      )}
      <label className="field"><span>Estado (UF)</span>
        <select value={props.uf} onChange={(e) => props.onUf(e.target.value)}>
          <option value="">Selecione…</option>
          {UFS.map((i) => (<option key={i.uf} value={i.uf}>{i.uf} — {i.nome}</option>))}
        </select>
      </label>
      <label className="field"><span>Cidade</span>
        <select value={props.cidade} onChange={(e) => props.onCidade(e.target.value)}>
          <option value="">{props.uf ? 'Selecione a cidade' : 'Escolha o estado primeiro'}</option>
          {nomeCidade.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
      </label>
      <button className="btn-start" onClick={props.onIniciar} disabled={!props.podeIniciar}>INICIAR VOTAÇÃO</button>
      {props.carregando && <p className="note">Carregando candidatos…</p>}
      {!props.carregando && props.cargosAtivos.length === 0 && (
        <p className="note note-error">Nenhum candidato cadastrado. Peça ao administrador para lançar os candidatos no <Link href="/admin">painel</Link>.</p>
      )}
      {!props.carregando && props.semGovernadorDoEstado && (
        <p className="note note-error">
          Ainda não há candidato a governador de {props.uf}. Peça ao administrador para lançar um no <Link href="/admin">painel</Link> com este estado.
        </p>
      )}
    </div>
  );
}

export function TelaVoto(props: {
  cargoAtual: Cargo; digitos: string; branco: boolean; candidato?: Candidate;
  completo: boolean; totalDigitos: number; flash: string | null; uf?: string;
}) {
  const titulo = props.uf && cargoDeEstado(props.cargoAtual)
    ? `${props.cargoAtual.toUpperCase()} — ${props.uf.toUpperCase()}`
    : props.cargoAtual.toUpperCase();
  return (
    <div className={`vote ${props.flash ? `vote-flash vote-${props.flash}` : ''}`}>
      <div className="vote-head"><span>SEU VOTO PARA</span><strong>{titulo}</strong></div>
      <div className="vote-mid">
        <div className={`digits digits-${props.totalDigitos}`} aria-label="Números digitados">
          {Array.from({ length: props.totalDigitos }).map((_, i) => (
            <span key={i} className={`digit ${props.branco ? 'digit-blank' : ''} ${!props.branco && !props.flash && props.digitos.length === i ? 'digit-cursor' : ''}`}>{props.branco ? '' : props.digitos[i] ?? ''}</span>
          ))}
        </div>
        <div className="cand-photo">
          {props.branco ? (
            <span aria-hidden="true">&nbsp;</span>
          ) : props.candidato?.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={props.candidato.foto} alt={`Foto de ${props.candidato.nome}`} />
          ) : props.candidato ? (
            <span>{iniciais(props.candidato.nome)}</span>
          ) : (
            <span className="cand-photo-empty">foto</span>
          )}
        </div>
        <div className="cand-info">
          {props.branco ? (
            <div className="cand-blank"><span>VOTO EM BRANCO</span></div>
          ) : props.candidato ? (
            <>
              <p className="cand-name">{props.candidato.nome}</p>
              <p className="cand-row"><span>Partido</span><b>{props.candidato.partido}</b></p>
              <p className="cand-row"><span>Número</span><b>{props.candidato.numero}</b></p>
              {props.candidato.vice && (<p className="cand-row"><span>{cargoViceLabel(props.cargoAtual)}</span><b>{props.candidato.vice}</b></p>)}
            </>
          ) : props.completo ? (
            <div className="cand-error"><span>NÚMERO ERRADO</span><small>Voto nulo. Aperte CORRIGE ou CONFIRMA.</small></div>
          ) : (
            <div className="cand-waiting"><span>Digite o número do candidato</span></div>
          )}
        </div>
      </div>
      <div className="vote-foot">
        {props.flash === 'ok' && <span className="flash-msg">VOTO CONFIRMADO</span>}
        {props.flash === 'branco' && <span className="flash-msg">VOTO EM BRANCO CONFIRMADO</span>}
        {props.flash === 'nulo' && <span className="flash-msg">VOTO NULO CONFIRMADO</span>}
        {!props.flash && (<span className="hint">Aperte <span className="key-chip chip-confirma">CONFIRMA</span> para confirmar · <span className="key-chip chip-branco">BRANCO</span> para voto em branco · <span className="key-chip chip-corrige">CORRIGE</span> para corrigir</span>)}
      </div>
    </div>
  );
}

export function TelaFim(props: { cidade: string; uf: string; erro: string; votosUsados: number; onReiniciar: () => void }) {
  const jaVotou = props.votosUsados >= 2;
  return (
    <div className="fim">
      <div className="fim-badge">FIM</div>
      <p className="fim-title">Obrigado por votar!</p>
      <p className="fim-sub">Seu voto foi registrado para {props.cidade} — {props.uf}.</p>
      {props.erro && <p className="note note-error">{props.erro}</p>}
      {jaVotou ? (<p className="note note-error">Este aparelho já usou os 2 votos permitidos.</p>) : (<button className="btn-start" onClick={props.onReiniciar}>VOTAR NOVAMENTE</button>)}
    </div>
  );
}

export function BarraLateral(props: { candidates: Candidate[]; uf?: string }) {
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
          {CARGOS.map((cargo) => {
            const todos = props.candidates.filter((c) => c.cargo === cargo);
            if (props.uf && cargoDeEstado(cargo)) {
              const doEstado = todos.filter((c) => apareceNoEstado(c, props.uf as string));
              return (
                <li key={cargo}><span>{cargo} ({props.uf})</span><b>{doEstado.length} candidatos</b></li>
              );
            }
            return (
              <li key={cargo}><span>{cargo}</span><b>{todos.length} candidatos</b></li>
            );
          })}
        </ul>
      </div>
      <div className="side-card">
        <h2>Painel do administrador</h2>
        <p>Lance candidatos e acompanhe cada voto, com estado e cidade.</p>
        <Link className="btn-admin" href="/admin">ABRIR PAINEL</Link>
      </div>
      <p className="disclaimer">Projeto de demonstração. Não coleta nome nem dados pessoais. Guardamos só o estado, a cidade, o horário do voto e um código técnico embaralhado do aparelho.</p>
    </aside>
  );
}

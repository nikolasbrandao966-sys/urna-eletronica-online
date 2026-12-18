'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Candidate, Vote } from '@/lib/types';
import { NOME_ELEICAO } from '@/lib/marca';
import Candidatos from './Candidatos';
import Config from './Config';
import Resultados from './Resultados';
import Votos from './Votos';
import { calcPorCargo, calcPorCidade, calcPorEstado, calcResumo, csvDosVotos, filtrarVotos } from './calc';
import { FORM_VAZIO, type Aba, type Form } from './tipos';

export default function Dashboard({ onSair }: { onSair: () => void }) {
  const [aba, setAba] = useState<Aba>('resultados');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [armazenamento, setArmazenamento] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [form, setForm] = useState<Form>(FORM_VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [filtroUf, setFiltroUf] = useState('');
  const [filtroCargo, setFiltroCargo] = useState('');
  const [busca, setBusca] = useState('');

  const carregar = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/data', { cache: 'no-store' });
      if (res.status === 401) { onSair(); return; }
      if (!res.ok) throw new Error('falha');
      const data = (await res.json()) as { candidates: Candidate[]; votes: Vote[]; armazenamento: string };
      setCandidates(data.candidates);
      setVotes(data.votes);
      setArmazenamento(data.armazenamento);
    } catch {
      setErro('Não foi possível atualizar os dados. Verifique sua conexão.');
    }
  }, [onSair]);

  useEffect(() => {
    void carregar();
    const t = window.setInterval(() => void carregar(), 6000);
    return () => window.clearInterval(t);
  }, [carregar]);

  async function sair() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    onSair();
  }

  async function salvarCandidato(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true); setErro(''); setAviso('');
    try {
      const editando = Boolean(form.id);
      const res = await fetch('/api/admin/candidates', {
        method: editando ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editando ? { id: form.id } : {}),
          numero: form.numero, nome: form.nome, partido: form.partido,
          cargo: form.cargo, uf: form.uf, vice: form.vice, foto: form.foto,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) { setErro(data.error || 'Não foi possível salvar.'); return; }
      setAviso(editando ? 'Candidato atualizado.' : `Candidato ${form.nome} lançado.`);
      setForm({ ...FORM_VAZIO, cargo: form.cargo, uf: form.uf });
      await carregar();
    } catch { setErro('Falha de conexão ao salvar.'); }
    finally { setSalvando(false); }
  }

  async function remover(id: string, nome: string) {
    if (!window.confirm(`Remover o candidato ${nome}? Os votos já registrados permanecem.`)) return;
    const res = await fetch(`/api/admin/candidates?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) { setErro('Não foi possível remover o candidato.'); return; }
    setAviso('Candidato removido.');
    await carregar();
  }

  async function zerarVotos() {
    if (!window.confirm('Zerar TODOS os votos? Esta ação não pode ser desfeita.')) return;
    const res = await fetch('/api/admin/data', { method: 'DELETE' });
    if (!res.ok) { setErro('Não foi possível zerar os votos.'); return; }
    setAviso('Todos os votos foram apagados.');
    await carregar();
  }

  const resumo = useMemo(() => calcResumo(votes), [votes]);
  const porCargo = useMemo(() => calcPorCargo(votes, candidates), [votes, candidates]);
  const porEstado = useMemo(() => calcPorEstado(votes), [votes]);
  const porCidade = useMemo(() => calcPorCidade(votes), [votes]);
  const votosFiltrados = useMemo(
    () => filtrarVotos(votes, filtroUf, filtroCargo, busca),
    [votes, filtroUf, filtroCargo, busca],
  );

  function exportarCsv() {
    const csv = csvDosVotos(votosFiltrados);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `votos-urna-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="admin">
      <header className="admin-head">
        <div className="admin-head-left">
          <div className="seal seal-sm"><span>TSE</span></div>
          <div>
            <h1>{NOME_ELEICAO}</h1>
            <p>
              Painel do administrador ·{' '}
              {resumo.total === 0
                ? 'Nenhum voto registrado.'
                : `${resumo.total} votos registrados em ${resumo.estados} estado${resumo.estados === 1 ? '' : 's'}.`}
              <span className={`badge ${armazenamento === 'postgres' ? 'badge-ok' : 'badge-warn'}`}>
                {armazenamento === 'postgres' ? 'Postgres' : 'Armazenamento local'}
              </span>
            </p>
          </div>
        </div>
        <div className="admin-head-right">
          <Link className="btn-ghost" href="/">Ver urna</Link>
          <button className="btn-ghost" onClick={sair}>Sair</button>
        </div>
      </header>

      <nav className="tabs">
        {(['resultados', 'candidatos', 'votos', 'config'] as Aba[]).map((item) => (
          <button key={item} className={`tab ${aba === item ? 'tab-active' : ''}`} onClick={() => setAba(item)}>
            {item === 'resultados' && 'Resultados'}
            {item === 'candidatos' && 'Candidatos'}
            {item === 'votos' && 'Votos'}
            {item === 'config' && 'Configuração'}
          </button>
        ))}
        <span className="atualizado">atualiza a cada 6 s</span>
      </nav>

      {(erro || aviso) && (
        <div className={`alert ${erro ? 'alert-error' : 'alert-ok'}`}>
          {erro || aviso}
          <button onClick={() => { setErro(''); setAviso(''); }}>×</button>
        </div>
      )}

      {aba === 'resultados' && (
        <Resultados resumo={resumo} porCargo={porCargo} porEstado={porEstado} porCidade={porCidade} candidates={candidates} />
      )}
      {aba === 'candidatos' && (
        <Candidatos candidates={candidates} form={form} setForm={setForm} salvar={salvarCandidato} remover={remover} salvando={salvando} />
      )}
      {aba === 'votos' && (
        <Votos votosFiltrados={votosFiltrados} total={votes.length} filtroUf={filtroUf} setFiltroUf={setFiltroUf} filtroCargo={filtroCargo} setFiltroCargo={setFiltroCargo} busca={busca} setBusca={setBusca} exportarCsv={exportarCsv} />
      )}
      {aba === 'config' && <Config armazenamento={armazenamento} zerarVotos={zerarVotos} />}
    </main>
  );
}

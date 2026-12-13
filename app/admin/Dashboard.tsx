'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NOME_ELEICAO } from '@/lib/marca';
import { CARGOS, type Candidate, type Vote } from '@/lib/types';
import { ufInfo } from '@/lib/ufs';
import Candidatos from './Candidatos';
import Config from './Config';
import Resultados from './Resultados';
import Votos from './Votos';
import { FORM_VAZIO, type Aba, type CargoResumo, type CidadeResumo, type EstadoResumo, type Form, type Resumo } from './tipos';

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
      if (res.status === 401) {
        onSair();
        return;
      }
      if (!res.ok) throw new Error('falha');
      const data = (await res.json()) as {
        candidates: Candidate[];
        votes: Vote[];
        armazenamento: string;
      };
      setCandidates(data.candidates);
      setVotes(data.votes);
      setArmazenamento(data.armazenamento);
    } catch {
      setErro('Não foi possível atualizar os dados. Verifique sua conexão.');
    }
  }, [onSair]);

  useEffect(() => {
    void carregar();
    const timer = window.setInterval(() => void carregar(), 6000);
    return () => window.clearInterval(timer);
  }, [carregar]);

  async function sair() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    onSair();
  }

  async function salvarCandidato(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro('');
    setAviso('');
    try {
      const editando = Boolean(form.id);
      const res = await fetch('/api/admin/candidates', {
        method: editando ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editando ? { id: form.id } : {}),
          numero: form.numero,
          nome: form.nome,
          partido: form.partido,
          cargo: form.cargo,
          vice: form.vice,
          foto: form.foto,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErro(data.error || 'Não foi possível salvar.');
        return;
      }
      setAviso(editando ? 'Candidato atualizado.' : `Candidato ${form.nome} lançado.`);
      setForm({ ...FORM_VAZIO, cargo: form.cargo });
      await carregar();
    } catch {
      setErro('Falha de conexão ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  async function remover(id: string, nome: string) {
    if (!window.confirm(`Remover o candidato ${nome}? Os votos já registrados permanecem.`)) return;
    const res = await fetch(`/api/admin/candidates?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      setErro('Não foi possível remover o candidato.');
      return;
    }
    setAviso('Candidato removido.');
    await carregar();
  }

  async function zerarVotos() {
    if (!window.confirm('Zerar TODOS os votos? Esta ação não pode ser desfeita.')) return;
    const res = await fetch('/api/admin/data', { method: 'DELETE' });
    if (!res.ok) {
      setErro('Não foi possível zerar os votos.');
      return;
    }
    setAviso('Todos os votos foram apagados.');
    await carregar();
  }

  const resumo = useMemo<Resumo>(() => {
    const total = votes.length;
    const validos = votes.filter((v) => v.tipo === 'valido').length;
    const brancos = votes.filter((v) => v.tipo === 'branco').length;
    const nulos = votes.filter((v) => v.tipo === 'nulo').length;
    const eleitores = new Set(votes.map((v) => v.ipHash)).size;
    const estados = new Set(votes.map((v) => v.uf)).size;
    return { total, validos, brancos, nulos, eleitores, estados };
  }, [votes]);

  const porCargo = useMemo<CargoResumo[]>(
    () =>
      CARGOS.map((cargo) => {
        const doCargo = votes.filter((v) => v.cargo === cargo);
        const mapa = new Map<string, { nome: string; partido: string; total: number }>();
        for (const v of doCargo) {
          if (v.tipo !== 'valido' || !v.candidateNome) continue;
          const atual = mapa.get(v.candidateNome) ?? {
            nome: v.candidateNome,
            partido: v.partido ?? '',
            total: 0,
          };
          atual.total += 1;
          mapa.set(v.candidateNome, atual);
        }
        for (const c of candidates.filter((x) => x.cargo === cargo)) {
          if (!mapa.has(c.nome)) mapa.set(c.nome, { nome: c.nome, partido: c.partido, total: 0 });
        }
        const ranking = [...mapa.values()].sort((a, b) => b.total - a.total);
        return {
          cargo,
          total: doCargo.length,
          validos: doCargo.filter((v) => v.tipo === 'valido').length,
          brancos: doCargo.filter((v) => v.tipo === 'branco').length,
          nulos: doCargo.filter((v) => v.tipo === 'nulo').length,
          ranking,
        };
      }),
    [votes, candidates],
  );

  const porEstado = useMemo<EstadoResumo[]>(() => {
    const mapa = new Map<string, EstadoResumo>();
    for (const v of votes) {
      const atual =
        mapa.get(v.uf) ??
        { uf: v.uf, nome: ufInfo(v.uf)?.nome ?? v.uf, total: 0, validos: 0, brancos: 0, nulos: 0 };
      atual.total += 1;
      if (v.tipo === 'valido') atual.validos += 1;
      if (v.tipo === 'branco') atual.brancos += 1;
      if (v.tipo === 'nulo') atual.nulos += 1;
      mapa.set(v.uf, atual);
    }
    return [...mapa.values()].sort((a, b) => b.total - a.total);
  }, [votes]);

  const porCidade = useMemo<CidadeResumo[]>(() => {
    const mapa = new Map<string, CidadeResumo>();
    for (const v of votes) {
      const key = `${v.uf}|${v.cidade}`;
      const atual = mapa.get(key) ?? { uf: v.uf, cidade: v.cidade, total: 0 };
      atual.total += 1;
      mapa.set(key, atual);
    }
    return [...mapa.values()].sort((a, b) => b.total - a.total).slice(0, 12);
  }, [votes]);

  const votosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return votes.filter((v) => {
      if (filtroUf && v.uf !== filtroUf) return false;
      if (filtroCargo && v.cargo !== filtroCargo) return false;
      if (!termo) return true;
      return (
        (v.candidateNome ?? '').toLowerCase().includes(termo) ||
        v.cidade.toLowerCase().includes(termo) ||
        (v.numero ?? '').includes(termo) ||
        v.uf.toLowerCase().includes(termo)
      );
    });
  }, [votes, filtroUf, filtroCargo, busca]);

  function exportarCsv() {
    const linhas = [
      ['data_hora', 'uf', 'cidade', 'cargo', 'tipo', 'numero', 'candidato', 'partido', 'ip_hash'],
      ...votosFiltrados.map((v) => [
        new Date(v.createdAt).toISOString(),
        v.uf,
        v.cidade,
        v.cargo,
        v.tipo,
        v.numero ?? '',
        v.candidateNome ?? '',
        v.partido ?? '',
        v.ipHash,
      ]),
    ];
    const csv = linhas
      .map((linha) => linha.map((campo) => `"${String(campo).replace(/"/g, '""')}"`).join(';'))
      .join('\n');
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
          <div className="seal seal-sm">
            <span>TSE</span>
          </div>
          <div>
            <h1>{NOME_ELEICAO}</h1>
            <p>
              Painel do administrador ·{' '}
              {resumo.total === 0
                ? 'nenhum voto registrado'
                : `${resumo.total} votos em ${resumo.estados} estado${resumo.estados === 1 ? '' : 's'}`}
              <span className={`badge ${armazenamento === 'postgres' ? 'badge-ok' : 'badge-warn'}`}>
                {armazenamento === 'postgres' ? 'Postgres' : 'Armazenamento local'}
              </span>
            </p>
          </div>
        </div>
        <div className="admin-head-right">
          <Link className="btn-ghost" href="/">
            Ver urna
          </Link>
          <button className="btn-ghost" onClick={sair}>
            Sair
          </button>
        </div>
      </header>

      <nav className="tabs">
        {(['resultados', 'candidatos', 'votos', 'config'] as Aba[]).map((item) => (
          <button
            key={item}
            className={`tab ${aba === item ? 'tab-active' : ''}`}
            onClick={() => setAba(item)}
          >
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
          <button
            onClick={() => {
              setErro('');
              setAviso('');
            }}
          >
            ×
          </button>
        </div>
      )}

      {aba === 'resultados' && (
        <Resultados resumo={resumo} porCargo={porCargo} porEstado={porEstado} porCidade={porCidade} />
      )}

      {aba === 'candidatos' && (
        <Candidatos
          candidates={candidates}
          form={form}
          setForm={setForm}
          salvar={salvarCandidato}
          remover={remover}
          salvando={salvando}
        />
      )}

      {aba === 'votos' && (
        <Votos
          votosFiltrados={votosFiltrados}
          total={votes.length}
          filtroUf={filtroUf}
          setFiltroUf={setFiltroUf}
          filtroCargo={filtroCargo}
          setFiltroCargo={setFiltroCargo}
          busca={busca}
          setBusca={setBusca}
          exportarCsv={exportarCsv}
        />
      )}

      {aba === 'config' && <Config armazenamento={armazenamento} zerarVotos={zerarVotos} />}
    </main>
  );
}

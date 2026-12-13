'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CARGOS, type Candidate, type Cargo, type Vote } from '@/lib/types';
import { UFS, ufInfo } from '@/lib/ufs';

type Aba = 'candidatos' | 'resultados' | 'votos' | 'config';

type Form = {
  id: string | null;
  numero: string;
  nome: string;
  partido: string;
  cargo: Cargo;
  vice: string;
  foto: string;
};

const FORM_VAZIO: Form = {
  id: null,
  numero: '',
  nome: '',
  partido: '',
  cargo: 'Presidente',
  vice: '',
  foto: '',
};

function pct(part: number, total: number): string {
  if (!total) return '0,0%';
  return `${((part / total) * 100).toFixed(1).replace('.', ',')}%`;
}

function dataHora(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function AdminPage() {
  const [verificando, setVerificando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);
  const [senhaPadrao, setSenhaPadrao] = useState(false);
  const [senha, setSenha] = useState('');
  const [loginErro, setLoginErro] = useState('');
  const [entrando, setEntrando] = useState(false);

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
        setAutenticado(false);
        return;
      }
      if (!res.ok) throw new Error('falha');
      const data = (await res.json()) as { candidates: Candidate[]; votes: Vote[]; armazenamento: string };
      setCandidates(data.candidates);
      setVotes(data.votes);
      setArmazenamento(data.armazenamento);
      setErro('');
    } catch {
      setErro('Não foi possível atualizar os dados. Verifique sua conexão.');
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: { autenticado: boolean; senhaPadrao: boolean; armazenamento: string }) => {
        setAutenticado(data.autenticado);
        setSenhaPadrao(data.senhaPadrao);
        setArmazenamento(data.armazenamento);
      })
      .catch(() => setErro('Não foi possível falar com o servidor.'))
      .finally(() => setVerificando(false));
  }, []);

  useEffect(() => {
    if (!autenticado) return;
    void carregar();
    const timer = window.setInterval(() => void carregar(), 6000);
    return () => window.clearInterval(timer);
  }, [autenticado, carregar]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setLoginErro('');
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLoginErro(data.error || 'Senha incorreta.');
        return;
      }
      setSenha('');
      setAutenticado(true);
    } catch {
      setLoginErro('Falha de conexão. Tente outra vez.');
    } finally {
      setEntrando(false);
    }
  }

  async function sair() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    setAutenticado(false);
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

  const resumo = useMemo(() => {
    const total = votes.length;
    const validos = votes.filter((v) => v.tipo === 'valido').length;
    const brancos = votes.filter((v) => v.tipo === 'branco').length;
    const nulos = votes.filter((v) => v.tipo === 'nulo').length;
    const eleitores = new Set(votes.map((v) => v.ipHash)).size;
    const estados = new Set(votes.map((v) => v.uf)).size;
    const cidades = new Set(votes.map((v) => `${v.uf}:${v.cidade.toLowerCase()}`)).size;
    return { total, validos, brancos, nulos, eleitores, estados, cidades };
  }, [votes]);

  const porCargo = useMemo(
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

  const porEstado = useMemo(() => {
    const mapa = new Map<string, { uf: string; nome: string; total: number; validos: number; brancos: number; nulos: number }>();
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

  const porCidade = useMemo(() => {
    const mapa = new Map<string, { uf: string; cidade: string; total: number }>();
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

  if (verificando) {
    return (
      <main className="admin">
        <p className="admin-loading">Verificando sessão…</p>
      </main>
    );
  }

  if (!autenticado) {
    return (
      <main className="admin admin-center">
        <form className="login" onSubmit={entrar}>
          <div className="login-seal">TSE</div>
          <h1>Painel do administrador</h1>
          <p className="login-sub">Acesso restrito à mesa receptora.</p>
          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
              required
            />
          </label>
          {loginErro && <p className="note note-error">{loginErro}</p>}
          <button className="btn-primary" type="submit" disabled={entrando || senha.length === 0}>
            {entrando ? 'ENTRANDO…' : 'ENTRAR'}
          </button>
          {senhaPadrao && <p className="note">Senha inicial: urna2026. Troque em Configuração.</p>}
          <Link className="login-link" href="/">
            ← Voltar para a urna
          </Link>
        </form>
      </main>
    );
  }

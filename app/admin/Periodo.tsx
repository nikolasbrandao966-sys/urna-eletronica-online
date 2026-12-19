'use client';

import { useEffect, useState } from 'react';
import type { EleicaoView } from './tipos';

function fmt(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function paraInputLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function tempoRestante(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const dias = Math.floor(totalMin / 1440);
  const horas = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (dias > 0) return `${dias} dia${dias === 1 ? '' : 's'} e ${horas} h`;
  if (horas > 0) return `${horas} h e ${mins} min`;
  return `${mins} min`;
}

export default function Periodo() {
  const [eleicao, setEleicao] = useState<EleicaoView | null>(null);
  const [minutos, setMinutos] = useState('60');
  const [abre, setAbre] = useState('');
  const [fecha, setFecha] = useState('');
  const [msg, setMsg] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [agora, setAgora] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  async function carregar() {
    try {
      const res = await fetch('/api/admin/eleicao', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { eleicao?: EleicaoView };
        if (data.eleicao) setEleicao(data.eleicao);
      }
    } catch {
      // mantém o último estado conhecido
    }
  }

  useEffect(() => {
    void carregar();
    const t = window.setInterval(() => void carregar(), 6000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (eleicao) {
      setAbre(paraInputLocal(eleicao.abreEm));
      setFecha(paraInputLocal(eleicao.fechaEm));
    }
  }, [eleicao?.abreEm, eleicao?.fechaEm]);

  async function salvar(cfg: { aberta: boolean; abreEm: string | null; fechaEm: string | null }, novoTurno = false) {
    setMsg('');
    setSalvando(true);
    try {
      const res = await fetch('/api/admin/eleicao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...cfg, novoTurno }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setMsg(data.error || 'Não foi possível salvar o período.');
        return;
      }
      setMsg('Período da urna atualizado.');
      await carregar();
    } catch {
      setMsg('Falha de conexão ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  function abrirAgora() {
    const min = Math.max(1, Math.min(525600, Number(minutos) || 60));
    const ini = new Date();
    const fim = new Date(ini.getTime() + min * 60000);
    void salvar({ aberta: true, abreEm: ini.toISOString(), fechaEm: fim.toISOString() });
  }

  function fecharAgora() {
    void salvar({ aberta: false, abreEm: null, fechaEm: null });
  }

  function iniciarSegundoTurno() {
    const min = Math.max(1, Math.min(525600, Number(minutos) || 60));
    const ini = new Date();
    const fim = new Date(ini.getTime() + min * 60000);
    void salvar({ aberta: true, abreEm: ini.toISOString(), fechaEm: fim.toISOString() }, true);
  }

  function agendar() {
    if (!abre || !fecha) {
      setMsg('Informe a data e a hora de abrir e de fechar.');
      return;
    }
    const a = new Date(abre);
    const f = new Date(fecha);
    if (!(f.getTime() > a.getTime())) {
      setMsg('A hora de fechar precisa ser depois da hora de abrir.');
      return;
    }
    void salvar({ aberta: true, abreEm: a.toISOString(), fechaEm: f.toISOString() });
  }

  let status = 'Carregando período…';
  if (eleicao) {
    if (!eleicao.aberta) {
      status = 'Urna fechada pelo administrador.';
    } else if (eleicao.abreEm && agora < new Date(eleicao.abreEm).getTime()) {
      status = `Agendada para abrir em ${fmt(eleicao.abreEm)}.`;
    } else if (eleicao.fechaEm && agora >= new Date(eleicao.fechaEm).getTime()) {
      status = `Votação encerrada em ${fmt(eleicao.fechaEm)}.`;
    } else {
      status = `Aberta agora${eleicao.fechaEm ? `, até ${fmt(eleicao.fechaEm)}` : ''}.`;
    }
    status = `Turno ${eleicao.turno} · ${status}`;
  }

  const restam =
    eleicao?.abertaAgora && eleicao.fechaEm
      ? tempoRestante(new Date(eleicao.fechaEm).getTime() - agora)
      : null;

  const desabilitado = salvando || !eleicao;

  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <header className="card-head">
        <h2>Período da urna</h2>
        <span>{status}</span>
      </header>
      <p className="muted" style={{ marginTop: 0 }}>
        Só é possível votar enquanto a urna estiver aberta. Cada voto vale
        <strong> um valor diferente perto de mil pontos</strong> (900 a 1.399, conforme o horário),
        por isso os totais podem cair em números como 1.523, sem ficar redondo. A mesma
        pessoa pode votar quantas vezes quiser.
        {restam ? ` Tempo restante: ${restam}.` : ''}
      </p>

      <div className="filters" style={{ marginBottom: 12 }}>
        <label className="field field-inline">
          <span>Abrir por (minutos)</span>
          <input
            type="number"
            min={1}
            max={525600}
            value={minutos}
            onChange={(e) => setMinutos(e.target.value)}
          />
        </label>
        <button className="btn-primary" onClick={abrirAgora} disabled={desabilitado}>
          ABRIR URNA AGORA
        </button>
        <button className="btn-danger" onClick={fecharAgora} disabled={desabilitado}>
          FECHAR AGORA
        </button>
        <button className="btn-ghost" onClick={iniciarSegundoTurno} disabled={desabilitado}>
          INICIAR 2º TURNO (liberar novo voto)
        </button>
      </div>

      <div className="filters">
        <label className="field field-inline">
          <span>Abrir em</span>
          <input type="datetime-local" value={abre} onChange={(e) => setAbre(e.target.value)} />
        </label>
        <label className="field field-inline">
          <span>Fechar em</span>
          <input type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <button className="btn-ghost" onClick={agendar} disabled={desabilitado}>
          Agendar período
        </button>
      </div>

      {msg && <p className="muted">{msg}</p>}
    </section>
  );
}

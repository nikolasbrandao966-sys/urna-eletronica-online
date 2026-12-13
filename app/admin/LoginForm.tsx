'use client';

import Link from 'next/link';
import { useState } from 'react';

type Props = {
  senhaPadrao: boolean;
  erroInicial?: string;
  onEntrar: () => void;
};

export default function LoginForm({ senhaPadrao, erroInicial, onEntrar }: Props) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(erroInicial ?? '');
  const [entrando, setEntrando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setErro('');
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senha }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErro(data.error || 'Senha incorreta.');
        return;
      }
      setSenha('');
      onEntrar();
    } catch {
      setErro('Falha de conexão. Tente outra vez.');
    } finally {
      setEntrando(false);
    }
  }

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
        {erro && <p className="note note-error">{erro}</p>}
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

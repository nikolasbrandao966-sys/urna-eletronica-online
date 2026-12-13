'use client';

import { useEffect, useState } from 'react';
import Dashboard from './Dashboard';
import LoginForm from './LoginForm';

type Estado = 'carregando' | 'login' | 'painel';

export default function AdminPage() {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [senhaPadrao, setSenhaPadrao] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    fetch('/api/admin/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: { autenticado: boolean; senhaPadrao: boolean }) => {
        setSenhaPadrao(Boolean(data.senhaPadrao));
        setEstado(data.autenticado ? 'painel' : 'login');
      })
      .catch(() => {
        setErro('Não foi possível falar com o servidor.');
        setEstado('login');
      });
  }, []);

  if (estado === 'carregando') {
    return (
      <main className="admin">
        <p className="admin-loading">Verificando sessão…</p>
      </main>
    );
  }

  if (estado === 'login') {
    return (
      <LoginForm
        senhaPadrao={senhaPadrao}
        erroInicial={erro}
        onEntrar={() => setEstado('painel')}
      />
    );
  }

  return <Dashboard onSair={() => setEstado('login')} />;
}

'use client';

type Props = {
  armazenamento: string;
  zerarVotos: () => void;
};

export default function Config({ armazenamento, zerarVotos }: Props) {
  return (
    <section className="stack">
      <article className="card">
        <header className="card-head">
          <h2>Armazenamento</h2>
          <span className={`badge ${armazenamento === 'postgres' ? 'badge-ok' : 'badge-warn'}`}>
            {armazenamento === 'postgres' ? 'Postgres (Neon)' : 'Arquivo local'}
          </span>
        </header>
        <p className="muted">
          {armazenamento === 'postgres'
            ? 'Os candidatos e votos ficam em um banco Postgres, compartilhado entre todas as instâncias.'
            : 'Sem a variável DATABASE_URL o app grava em um arquivo local. Na Vercel, defina DATABASE_URL para guardar os votos de forma permanente.'}
        </p>
      </article>

      <article className="card">
        <header className="card-head">
          <h2>Zerar votação</h2>
        </header>
        <p className="muted">Apaga todos os votos registrados. Os candidatos continuam cadastrados.</p>
        <button className="btn-danger" onClick={zerarVotos}>
          ZERAR TODOS OS VOTOS
        </button>
      </article>

      <article className="card">
        <header className="card-head">
          <h2>Senha do painel</h2>
        </header>
        <p className="muted">
          A senha do administrador vem da variável de ambiente <code>ADMIN_PASSWORD</code>. Depois de
          trocá-la, faça um novo deploy (ou reinicie o servidor).
        </p>
      </article>
    </section>
  );
}

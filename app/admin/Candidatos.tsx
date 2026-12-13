'use client';

import { CARGOS, DIGITS_POR_CARGO, cargoDeEstado, type Candidate, type Cargo } from '@/lib/types';
import { UFS } from '@/lib/ufs';
import { FORM_VAZIO, type Form } from './tipos';

type Props = {
  candidates: Candidate[];
  form: Form;
  setForm: (form: Form) => void;
  salvar: (e: React.FormEvent) => void;
  remover: (id: string, nome: string) => void;
  salvando: boolean;
};

export default function Candidatos({ candidates, form, setForm, salvar, remover, salvando }: Props) {
  return (
    <section className="stack">
      <form className="card form" onSubmit={salvar}>
        <header className="card-head">
          <h2>{form.id ? 'Editar candidato' : 'Lançar candidato'}</h2>
          {form.id && (
            <button type="button" className="btn-ghost btn-sm" onClick={() => setForm(FORM_VAZIO)}>
              Cancelar edição
            </button>
          )}
        </header>
        <div className="form-grid">
          <label className="field">
            <span>Cargo</span>
            <select
              value={form.cargo}
              onChange={(e) => setForm({ ...form, cargo: e.target.value as Cargo })}
            >
              {CARGOS.map((cargo) => (
                <option key={cargo} value={cargo}>
                  {cargo}
                </option>
              ))}
            </select>
          </label>
          {cargoDeEstado(form.cargo) && (
            <label className="field">
              <span>Estado do candidato</span>
              <select
                value={form.uf}
                onChange={(e) => setForm({ ...form, uf: e.target.value })}
                required
              >
                <option value="">Selecione o estado…</option>
                {UFS.map((item) => (
                  <option key={item.uf} value={item.uf}>
                    {item.uf} — {item.nome}
                  </option>
                ))}
              </select>
              <small className="muted">Este candidato só aparece na urna de quem escolher este estado.</small>
            </label>
          )}
          <label className="field">
            <span>Número ({DIGITS_POR_CARGO[form.cargo]} dígitos)</span>
            <input
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value.replace(/\D/g, '') })}
              inputMode="numeric"
              maxLength={DIGITS_POR_CARGO[form.cargo]}
              placeholder={'0'.repeat(DIGITS_POR_CARGO[form.cargo])}
              required
            />
          </label>
          <label className="field">
            <span>Nome</span>
            <input
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              maxLength={80}
              required
            />
          </label>
          <label className="field">
            <span>Partido</span>
            <input
              value={form.partido}
              onChange={(e) => setForm({ ...form, partido: e.target.value })}
              maxLength={80}
              placeholder="Sigla ou nome do partido"
              required
            />
          </label>
          <label className="field">
            <span>Vice / suplente (opcional)</span>
            <input
              value={form.vice}
              onChange={(e) => setForm({ ...form, vice: e.target.value })}
              maxLength={80}
            />
          </label>
          <label className="field">
            <span>URL da foto (opcional)</span>
            <input
              value={form.foto}
              onChange={(e) => setForm({ ...form, foto: e.target.value })}
              placeholder="https://…"
            />
          </label>
        </div>
        <button className="btn-primary" type="submit" disabled={salvando}>
          {salvando ? 'SALVANDO…' : form.id ? 'SALVAR ALTERAÇÕES' : 'LANÇAR CANDIDATO'}
        </button>
      </form>

      {CARGOS.map((cargo) => {
        const lista = candidates.filter((c) => c.cargo === cargo);
        if (lista.length === 0) return null;
        return (
          <article className="card" key={cargo}>
            <header className="card-head">
              <h2>{cargo}</h2>
              <span>{lista.length} candidatos</span>
            </header>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th className="num">Nº</th>
                    <th>Nome</th>
                    <th>Partido</th>
                    <th>Estado</th>
                    <th>Vice / suplente</th>
                    <th className="num">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.id}>
                      <td className="num mono">{c.numero}</td>
                      <td>{c.nome}</td>
                      <td>{c.partido}</td>
                      <td>{c.uf ?? 'Todos'}</td>
                      <td>{c.vice ?? '—'}</td>
                      <td className="num">
                        <button
                          className="btn-link"
                          onClick={() =>
                            setForm({
                              id: c.id,
                              numero: c.numero,
                              nome: c.nome,
                              partido: c.partido,
                              cargo: c.cargo,
                              uf: c.uf ?? '',
                              vice: c.vice ?? '',
                              foto: c.foto ?? '',
                            })
                          }
                        >
                          Editar
                        </button>
                        <button
                          className="btn-link btn-link-danger"
                          onClick={() => remover(c.id, c.nome)}
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        );
      })}
    </section>
  );
}

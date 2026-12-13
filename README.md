# Votação Brookhaven — Urna Eletrônica Online

Simulador de votação online inspirado na urna eletrônica brasileira. Feito com Next.js 15 (App Router), TypeScript e Postgres (Neon).

> **Simulação.** Este site não é uma votação oficial e não tem vínculo com o TSE.

## O que o site faz

**Urna (`/`)**

- Identificação da seção eleitoral: o eleitor escolhe o estado (27 UFs) e o município.
- Votação cargo por cargo: Presidente, Governador, Senador e Deputado Federal.
- Teclado igual ao da urna: 0–9, BRANCO, CORRIGE e CONFIRMA.
- Confere o número, mostra foto (ou iniciais), nome, partido e vice/suplente.
- Voto em branco, voto nulo (número inexistente) e tela final FIM.
- Sons da urna (tecla, confirmação, erro e fim) sintetizados no navegador com Web Audio API, com botão para ligar e desligar.

**Painel do administrador (`/admin`)**

- Login por senha com cookie de sessão assinado (HMAC-SHA256).
- **Candidatos:** lançar, editar e remover candidatos por cargo, com número único.
- **Resultados:** total de votos, válidos, brancos e nulos; ranking por cargo com porcentagem; votos por estado, por cidade e por aparelho.
- **Votos:** lista de cada voto com data/hora, UF, cidade, cargo, candidato, tipo e identificador do aparelho; filtros e exportação em CSV.
- **Configuração:** modo de armazenamento e botão para zerar a votação.
- Atualização automática a cada 6 segundos.

## Desenvolvimento

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm start
```

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | sim, em produção | Connection string do Postgres (Neon). Sem ela, os dados ficam em arquivo local. |
| `ADMIN_PASSWORD` | sim | Senha do painel. Defina como segredo e não escreva no código. |
| `AUTH_SECRET` | recomendado | Chave para assinar o cookie de sessão e o hash do aparelho. |

Nenhum segredo fica no repositório. Configure as variáveis no painel da Vercel
(Project → Settings → Environment Variables) ou como segredos do projeto.

Sem `ADMIN_PASSWORD`, o painel fica bloqueado e nenhuma senha funciona.

## Estrutura

```
app/
  page.tsx                  urna (interface e lógica de votação)
  admin/                    painel do administrador
  api/candidates            lista pública de candidatos
  api/votes                 registra um voto
  api/admin/session         login, verificação e logout
  api/admin/candidates      CRUD de candidatos
  api/admin/data            votos + candidatos, e zerar votação
lib/
  store.ts                  camada de dados (Postgres ou arquivo)
  auth.ts                   senha e cookie assinado
  sound.ts                  sons da urna (Web Audio)
  marca.ts                  nome da eleição
  types.ts / ufs.ts         tipos e estados/municípios
```

## Segurança

- Nenhum dado pessoal: estado, município, horário e um hash truncado do IP (para contar aparelhos).
- O navegador nunca envia o nome do candidato: o servidor resolve o voto pelo número.
- Rotas do painel exigem cookie de sessão válido.
- A senha do painel vem de variável de ambiente. O repositório não guarda a senha.

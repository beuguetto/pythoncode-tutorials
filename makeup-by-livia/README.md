# Makeup by Lívia — Beauty Management

Site institucional e sistema administrativo da maquiadora **Lívia Logerfo**.
Desenvolvido por **DBM Software**.

- **Site público**: apresentação, história, formação, marcas, portfólio, pacotes, perguntas frequentes, contato e **agendamento online** com registro no banco e abertura do WhatsApp com mensagem pronta.
- **Painel administrativo (PWA)**: visão geral financeira, agenda (dia/semana/mês), clientes (com LGPD), financeiro (receitas, despesas, contas a receber, fluxo de caixa, CSV), estoque de maquiagem, gestão do conteúdo do site com rascunho/pré-visualização/publicação, notificações e configurações.

## Tecnologias

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · Motion · PostgreSQL 16 · Prisma 7 · Zod · React Hook Form · Recharts · Argon2id · armazenamento local ou compatível com S3 · Docker · Vitest · Playwright.

## Requisitos

- Node.js 22+
- PostgreSQL 16+ (a migration usa uma *exclusion constraint* com índice GiST, disponível no PostgreSQL padrão)
- `pg_dump`/`pg_restore` para backups

## Instalação (desenvolvimento)

```bash
cp .env.example .env          # preencha DATABASE_URL e demais variáveis
npm install                   # também gera o Prisma Client
npm run db:migrate            # aplica as migrations
npm run db:seed               # pacotes, marcas, formação, portfólio, FAQ e textos oficiais
ADMIN_EMAIL=voce@exemplo.com ADMIN_PASSWORD='senha-forte-123' npm run admin:create
npm run dev                   # http://localhost:3000  ·  painel em /admin
```

`SEED_DEMO=true` no `.env` cria horários de atendimento de exemplo (terça a sábado, 9h–19h) para testar o agendamento em desenvolvimento. Em produção, os horários são cadastrados pela administradora em **Configurações → Agenda**.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm start` | build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | gera tipos de rotas e roda `tsc --noEmit` |
| `npm test` | testes unitários (Vitest) |
| `npm run test:integration` | testes de integração no PostgreSQL (`TEST_DATABASE_URL` obrigatório, banco com "test" no nome) |
| `npm run test:e2e` | testes ponta a ponta (Playwright: desktop, celular e tablet) |
| `npm run db:migrate` | aplica migrations (produção) |
| `npm run db:seed` | seed idempotente |
| `npm run admin:create` | cria administradora ou redefine a senha |
| `npm run backup` / `npm run restore` | backup e restauração (ver DEPLOYMENT.md) |

## Primeiros passos no painel

1. **Configurações → Negócio**: informe o número de WhatsApp (sem ele, o site não exibe botão de WhatsApp).
2. **Configurações → Agenda**: cadastre os horários de atendimento por dia da semana, intervalo entre atendimentos, tempo de deslocamento e antecedência mínima.
3. **Configurações → Políticas e valores**: sinal, política de cancelamento e taxa de deslocamento ficam **desativados** até serem configurados.
4. **Site → Pacotes**: confira a duração de cada pacote (valores iniciais de 60/120 min são apenas operacionais).
5. **Site → Conteúdo**: revise textos, contato, redes sociais, SEO e a política de privacidade, e publique.

## Documentação

- [ARCHITECTURE.md](ARCHITECTURE.md) — arquitetura, camadas, segurança e convenções
- [DEPLOYMENT.md](DEPLOYMENT.md) — implantação, backup e restauração
- [PROJECT_STATUS.md](PROJECT_STATUS.md) — fases, testes executados e pendências
- `docs/references/` — logos e fotografias originais fornecidas

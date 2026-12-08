# Arquitetura — Makeup by Lívia | Beauty Management

Desenvolvido por DBM Software.

## Visão geral

Aplicação única Next.js (App Router, TypeScript strict) com duas interfaces:

| Interface | Rotas | Renderização |
|---|---|---|
| Site público | `/`, `/agendar`, `/privacidade` | Server Components lendo conteúdo publicado do banco |
| Painel (PWA) | `/admin/*` | Server Components protegidos por sessão + Server Actions |

```
src/
  app/
    (site)/            site público (layout próprio)
    admin/login        login (fora do layout protegido)
    admin/(painel)/    painel; layout exige sessão (requireAdmin)
    api/               route handlers (CSV, notificações, cron)
    media/[...key]     entrega de mídia do storage local
  components/
    ui/                primitivas (botões, formulários, superfícies)
    site/              componentes do site público
    admin/             componentes do painel
  lib/                 utilitários puros (dinheiro, fuso, telefone, rótulos) — seguros no cliente
  server/              regras de negócio e persistência — "server-only"
    auth/              senha (Argon2id), sessão, guarda, rate limit, actions de login
    booking/           cálculo de horários (slots.ts, puro) e serviço de agenda (service.ts)
    content/           conteúdo editável do site (rascunho/publicado)
    finance/ inventory/ notifications/ settings/ storage/ integrations/
    action.ts          wrapper adminAction + helpers Zod
    audit.ts           registro de auditoria
    db.ts              Prisma Client (adapter pg)
  generated/prisma     Prisma Client gerado (não versionado)
prisma/                schema, migrations, seed
```

## Renderização e cache

O Next.js 16.5 habilita *Cache Components* por padrão em projetos novos. Este projeto usa
`cacheComponents: false` (modelo clássico, ainda suportado) porque o painel é inteiramente
dinâmico por sessão e o site público lê conteúdo editável a cada requisição. Páginas do
painel usam `export const dynamic = "force-dynamic"` no layout. Após mutações, as Server
Actions chamam `revalidatePath`.

## Convenções de código (obrigatórias)

### Camadas
- **Páginas** (`app/**/page.tsx`) são Server Components: buscam dados via `db`/serviços de
  `src/server/*` e passam dados serializáveis a componentes cliente.
- **Mutações** são Server Actions em arquivos `actions.ts` com `"use server"`, criadas com
  `adminAction(schemaZod, handler)` de `@/server/action`. O wrapper exige sessão válida
  (`assertAdmin`), valida com Zod e converte erros. Erros de regra de negócio: `throw new DomainError("mensagem para a usuária")`.
- **Regras de negócio** que envolvem mais de uma tabela ficam em `src/server/<domínio>/service.ts`
  e usam `db.$transaction`.
- Toda ação administrativa relevante chama `audit({ userId, action, entityType, entityId, metadata, ipAddress })`.
  Nunca colocar senha, token ou dado pessoal completo em `metadata`.

### Formulários
- Use `ActionForm` de `@/components/ui/form` com `TextField`, `TextAreaField`, `SelectField`,
  `CheckboxField` e `SubmitButton`. Os erros por campo aparecem automaticamente pelo `name`.
- Lançamentos financeiros e de estoque usam `<ActionForm idempotent>`: o campo oculto
  `idempotencyKey` (UUID) é gravado em coluna `@unique`; um duplo envio falha com mensagem
  amigável em vez de duplicar o lançamento.
- Campos monetários: texto em reais (ex.: "110,00") validado com `zMoney`/`zOptionalMoney`,
  que convertem para **centavos inteiros**. Exibição: `formatBRL(cents)`; edição: `centsToInput(cents)`.
- Booleanos de checkbox: `zBool`. Textos opcionais: `zOptionalText(max)`.

### Datas e fuso
- Banco guarda instantes em UTC. O fuso do negócio está em `BusinessSettings.timezone`
  (padrão `America/Sao_Paulo`). Use `src/lib/tz.ts` (`zonedToUtc`, `utcToZoned`, `todayISO`,
  `dayRangeUtc`, `formatDateBR`, `formatTimeBR`) — nunca `new Date("YYYY-MM-DD")` para datas locais.
- Campos `@db.Date` (validade, vencimento, aniversário) são datas de calendário: gravar como
  `new Date("YYYY-MM-DDT00:00:00Z")` e ler com `toISOString().slice(0, 10)`.

### Visual do painel
- Fundo `bg-linen`, superfícies `Panel` (branco, borda `border-line`, `rounded-2xl`), títulos de página
  com `PageHeader` (Cormorant), texto Montserrat. Cor de ação: `vinho`. Rose gold só sobre fundos escuros;
  sobre claro use `rose-deep`. Status de atendimento: `StatusBadge`.
- Sem sombras pesadas, sem gradientes decorativos, sem rótulos em caixa alta.
- Mobile first: tabelas usam `Table` (rolagem horizontal) ou listas empilhadas abaixo de `sm`.
- Ícones: `lucide-react`, sempre com `aria-hidden` quando decorativos.
- Textos da interface em português, voz ativa, botões descrevem a ação ("Registrar pagamento").

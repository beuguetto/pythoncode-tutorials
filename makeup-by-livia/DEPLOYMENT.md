# Implantação, backup e restauração

> Nada foi publicado em produção. Esta é a preparação; a publicação depende da autorização da responsável.

## 1. Variáveis de ambiente

Copie `.env.example` para `.env` no servidor e preencha. **Nunca** versione o `.env`.

| Variável | Obrigatória | Observação |
|---|---|---|
| `DATABASE_URL` | sim | PostgreSQL 16+ |
| `APP_URL` | sim | URL pública com `https://` (usada em SEO, sitemap e cookies) |
| `POSTGRES_PASSWORD` | com Docker Compose | senha do banco do compose |
| `CRON_SECRET` | sim | `openssl rand -hex 32`; protege `/api/cron/notifications` |
| `STORAGE_DRIVER` | não | `local` (padrão) ou `s3` |
| `S3_*` | se `s3` | endpoint, bucket, chaves e URL pública (R2, S3, MinIO, Spaces…) |
| `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | não | reservado para a API oficial do WhatsApp; **não homologada** — o sistema usa links wa.me |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | só no comando `admin:create` | passe na linha de comando; não deixe no `.env` de produção |

## 2. Docker Compose (VPS)

```bash
cp .env.example .env   # preencha, incluindo POSTGRES_PASSWORD
docker compose up -d --build          # sobe db, aplica migrations (serviço tools) e inicia o app
docker compose run --rm tools npx prisma db seed
docker compose run --rm -e ADMIN_EMAIL=voce@dominio -e ADMIN_PASSWORD='senha-forte-123' tools npm run admin:create
```

O app escuta em `127.0.0.1:3000`. Coloque um proxy reverso com HTTPS na frente (Caddy, Nginx ou Traefik). Exemplo com Caddy:

```
makeupbylivia.com.br {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3000
}
```

O proxy deve repassar `X-Forwarded-For` (usado no rate limiting e na auditoria). Em produção o cookie de sessão é `__Host-livia_session` (`Secure`, `HttpOnly`, `SameSite=Lax`), portanto o site **precisa** de HTTPS.

Verificação: `curl https://SEU_DOMINIO/api/health` → `{"ok":true}`.

## 3. Sem Docker (Node + PostgreSQL)

```bash
npm ci
npm run db:migrate && npm run db:seed
npm run build
NODE_ENV=production node .next/standalone/server.js   # copie .next/static e public para .next/standalone/ antes
```

Use um gerenciador de processos (systemd/PM2) e mantenha a pasta `storage/uploads` persistente (ou use S3).

## 4. Rotina de notificações

O painel gera alertas (atendimento próximo, pagamento pendente, produto vencendo, estoque baixo) ao ser aberto. Para gerar também quando ninguém está no painel, agende a cada hora:

```bash
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://SEU_DOMINIO/api/cron/notifications
```

## 5. Backup

```bash
DATABASE_URL=... ./scripts/backup.sh /caminho/backups
```

Gera `livia-db-AAAAMMDD-HHMMSS.dump` (pg_dump, formato custom) e `livia-media-….tar.gz` (uploads locais), com permissão 600, mantendo os 30 mais recentes. Recomendações:

- Agendar diariamente (cron) e copiar para fora do servidor (outro provedor ou armazenamento S3 com versionamento).
- Com `STORAGE_DRIVER=s3`, habilite versionamento no bucket.
- Testar a restauração periodicamente em um banco separado.

Com Docker: `docker compose exec db pg_dump -U livia -Fc livia > livia-db.dump`.

## 6. Restauração

```bash
DATABASE_URL=... ./scripts/restore.sh backups/livia-db-XXXX.dump [backups/livia-media-XXXX.tar.gz]
```

O script pede a confirmação digitada `RESTAURAR`, restaura em uma única transação (`--single-transaction`) e extrai as mídias. Depois, reinicie o app.

Verificado neste ambiente: backup gerado e restaurado em banco separado, com tabelas, dados e a constraint de conflito de horários (`Appointment_no_overlap`) preservados.

## 7. Checklist antes de publicar

- [ ] HTTPS ativo e `APP_URL` correto
- [ ] Administradora criada com senha forte; variáveis `ADMIN_*` removidas do ambiente
- [ ] `SEED_DEMO` ausente ou `false`
- [ ] WhatsApp, horários de atendimento e durações dos pacotes conferidos no painel
- [ ] Política de privacidade revisada (idealmente por profissional jurídico) e publicada
- [ ] Autorização de uso de imagem de cada cliente do portfólio confirmada
- [ ] Backup diário agendado e restauração testada
- [ ] Rotina de notificações agendada

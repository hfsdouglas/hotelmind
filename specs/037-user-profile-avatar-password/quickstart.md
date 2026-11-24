# Quickstart: Meu perfil (foto e senha)

## Prerequisites

- `pnpm install` at repo root; PostgreSQL configured for `packages/api` (`.env`).
- Apply the migration: `pnpm --filter api db:migrate` (adds `users.avatar`; the script passes `--schema src/prisma/schema.prisma`), then `pnpm --filter api db:generate`.
- Playwright browsers for E2E: `pnpm --filter web exec playwright install chromium`.

## Automated validation (run only these specs)

| Area | Command |
|---|---|
| Use case | `pnpm --filter api exec vitest run src/core/usecases/perfil` |
| Entity | `pnpm --filter api exec vitest run src/core/entities/user.spec.ts` |
| Routes | `pnpm --filter api exec vitest run src/routes/perfil` |
| Web unit/page | `pnpm --filter web exec vitest run src/components/perfil src/components/layout/sidebar src/hooks/use_perfil src/lib/foto_perfil src/pages/app/perfil` |
| Web E2E | `pnpm --filter web exec playwright test src/tests/perfil src/tests/navegacao/sidebar_avatar.e2e.ts` |
| Lint/format | `pnpm exec biome check --write packages/.contracts packages/api packages/web` |

## Manual validation

1. `pnpm --filter api dev` and `pnpm --filter web dev`; log in as a hotel user.
2. Open the menu, hover the avatar: pointer cursor, inner area dims, pencil icon; ring unchanged. Tab to it: same effect, focus ring visible.
3. Click: `/perfil` opens with name and e-mail read-only (US1).
4. Choose a PNG < 1 MB → preview; Salvar → toast "Perfil atualizado com sucesso." and sidebar avatar shows the photo (US2). Reload: photo persists.
5. Choose a file > 1 MB → "A foto deve ter no máximo 1 MB."; a GIF → "Formato inválido. Use PNG, JPEG ou WEBP." (US2).
6. Remover foto → Salvar → initials return.
7. Password: wrong current → message under "Senha atual", still logged in; mismatch → "As senhas não conferem."; valid change → success; logout and log in with the new password (US3).
8. Isolation: with two users in different hotels, change A's photo/password; B is unchanged (`GET /perfil` as B).
9. Support session (from admin "Acessar hotel"): "Alterar senha" block disabled with notice; `PUT /perfil` with password fields → 403.
10. `curl` a 1.5 MB base64 avatar to `PUT /perfil` → 422; a 3 MB body → 413.

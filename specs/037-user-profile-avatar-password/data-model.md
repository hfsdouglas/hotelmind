# Data Model: Meu perfil (foto e senha)

## Prisma: `User` (`users`) — MODIFY

| Field | Type | Notes |
|---|---|---|
| `avatar` | `String? @db.Text` | NEW. Base64 data URL `data:image/(png\|jpeg\|webp);base64,...`, decoded size <= 1,048,576 bytes. `null` = no photo (initials). |

All other fields unchanged (`senha` keeps bcrypt hash). No new index (not a search/FK column).

Migration: `packages/api/src/prisma/migrations/20261124120000_add_avatar_to_users/migration.sql`
(`ALTER TABLE "users" ADD COLUMN "avatar" TEXT;`). Nullable, no backfill; existing users show initials.

Tenancy: `users.hotel_id` already scopes the row. Every read/write in this feature filters by `id = jwt.userId AND hotel_id = jwt.hotelId` (`IUserRepository.findById(id, hotelId)` before `update`).

## Domain entity `User` — MODIFY (`packages/api/src/core/entities/user.ts`)

- `UserProps.avatar?: string | null`; `User.avatar: string | null` (defaults to `null`).

## Repository — MODIFY (`packages/api/src/core/repositories/users/user.repository.ts`)

- `UpdateUserData.avatar?: string | null` (`undefined` = keep, `null` = remove).
- Postgres: `toUser` maps `avatar`; `update` writes `avatar` when `!== undefined`; `list` omits `avatar`.
- In-memory: `update` applies `avatar` with `undefined` = keep semantics (`'avatar' in data`).

## Value rules

| Rule | Where enforced | Failure |
|---|---|---|
| Avatar MIME in {png, jpeg, webp} and valid base64 data URL | api `avatar_data_url_service.ts` (via use case); web `lib/foto_perfil.ts` | 422 `AvatarInvalidoError` / web message "Formato inválido. Use PNG, JPEG ou WEBP." |
| Avatar decoded bytes <= 1,048,576 | same | 422 / "A foto deve ter no máximo 1 MB." |
| Password trio all-or-none | api Zod schema; web Zod schema | 400 / field messages |
| `nova_senha.length >= 8` | api Zod; web Zod | 400 / "A nova senha deve ter no mínimo 8 caracteres." |
| `confirmacao_nova_senha === nova_senha` | api Zod refine; web Zod refine | 400 / "As senhas não conferem." |
| Body has at least one change (`avatar` key or password trio) | api Zod refine | 400 "Nenhuma alteração informada." |
| `senha_atual` matches stored hash | use case + `IPasswordHasher.compare` | 422 `SenhaAtualIncorretaError` "Senha atual incorreta." |
| `nova_senha` differs from current | use case | 422 `NovaSenhaIgualAtualError` "A nova senha deve ser diferente da senha atual." |
| No password change in support session | use case (`em_suporte` input from `request.user.suporte`) | 403 `AlteracaoSenhaEmSuporteError` |

Validation order in `UpdatePerfilUseCase.execute` (all before any write, single `update` call => atomic):
1. load user by (userId, hotelId) → 404
2. if password trio present: support → 403; wrong current → 422; same as current → 422
3. if `avatar` is a string: validate format/size → 422
4. `repository.update(userId, hotelId, { avatar?, senha? })`

## Views

- **Perfil** (contract): `{ id, nome_completo, email, avatar: string | null }`.
- Web form state (`schemas/perfil/perfil_schema.ts`): `{ avatar: string | null, senha_atual: string, nova_senha: string, confirmacao_nova_senha: string }`; defaults from `Perfil` and empty strings.

No state machine: avatar is simply present/absent; no lifecycle states. No deletes (no 409 case).

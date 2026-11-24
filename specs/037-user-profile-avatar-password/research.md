# Research: Meu perfil (foto e senha)

## R1. Photo storage format ("hash da foto")

- **Decision**: New nullable column `avatar String? @db.Text` on `User` (`users` table) holding a base64 data URL (`data:image/<png|jpeg|webp>;base64,<...>`), same storage strategy as `HotelTema.logo_principal / logo_escuro / favicon`.
- **Rationale**: The stakeholder asked to store it "assim como na tabela hoteis (com as logos)"; logos are data URLs in `@db.Text` columns. No file storage or CDN exists in the project.
- **Alternatives**: SHA-256 content hash + object storage (no storage infra, contradicts "as logos"); `bytea` column (different from logos, needs extra serving endpoint).

## R2. 1 MB limit: what is measured, where

- **Decision**: `AVATAR_MAX_BYTES = 1_048_576` bytes of the original image. Web checks `File.size` before reading. API decodes the base64 payload length (`Math.floor(len * 3 / 4) - padding`) and rejects above the limit with 422 (`AvatarInvalidoError`). The constant is declared in each package (`packages/api/src/core/services/avatar_data_url_service.ts`, `packages/web/src/lib/foto_perfil.ts`) because `.contracts` cannot hold runtime values.
- **Rationale**: Users reason about file size; server must enforce independently of the UI.
- **Alternatives**: limit the base64 string length to 1 MB (would cap real images at ~750 KB, surprising).

## R3. Request body size

- **Decision**: Route-level `bodyLimit: PERFIL_BODY_LIMIT_BYTES = 2 * 1024 * 1024` on `PUT /perfil`. Fastify returns 413 above it.
- **Rationale**: Fastify default body limit is 1 MiB; a 1 MB image becomes ~1.37 MB in base64, so the default would reject valid photos. Route-level keeps the global default for other routes.
- **Alternatives**: raise global `bodyLimit` in `server.ts` (widens every route's attack surface).

## R4. Accepted formats

- **Decision**: `image/png`, `image/jpeg`, `image/webp`. Web input `accept="image/png,image/jpeg,image/webp"` plus `File.type` check; API regex `^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$`.
- **Rationale**: SVG can embed scripts; GIF is animated/heavy. The three formats cover phone and desktop photos.

## R5. API shape

- **Decision**: New route plugin `perfil_routes` with `GET /perfil` and `PUT /perfil` (atomic: optional `avatar` + optional password trio). Identity = `request.user.userId` + `request.user.hotelId` only; no `:id` param.
- **Rationale**: Self-service endpoint makes cross-user/hotel access structurally impossible (no id to tamper with), avoids the missing "is self" guard on `PUT /usuarios/:id`, and a single operation gives the all-or-nothing behavior required by FR-015.
- **Alternatives**: reuse `PUT /usuarios/:id` (no current-password check, accepts any id in the hotel); two endpoints `/perfil/avatar` + `/perfil/senha` (two requests from one form, partial failures).

## R6. Error statuses

| Case | Status | Error class / source |
|---|---|---|
| No/invalid token | 401 | `app.authenticate` |
| Password trio partial, `nova_senha` < 8, confirmation mismatch, empty body, unknown shape | 400 | Zod `perfil_schema.ts` (refine) |
| Support session tries password change | 403 | `AlteracaoSenhaEmSuporteError` |
| User of the token not found in token hotel | 404 | `UsuarioNotFoundError` (existing) |
| Body > 2 MiB | 413 | Fastify `bodyLimit` |
| Wrong current password | 422 | `SenhaAtualIncorretaError` |
| New password equals current | 422 | `NovaSenhaIgualAtualError` |
| Avatar not png/jpeg/webp data URL, or > 1 MiB decoded | 422 | `AvatarInvalidoError` |

- **Rationale**: 401 for a wrong current password would trigger the web axios interceptor (`auth:session-expired`) and log the user out (violates FR-010). 422 is the project's existing status for business-rule failures (`reservas_routes.ts`).

## R7. Password verification and hashing

- **Decision**: `UpdatePerfilUseCase` depends on `IPasswordHasher` (`core/services/password_hasher.ts`, `compare`) to verify `senha_atual` against `user.senha`, then passes the plain new password as `senha` to `IUserRepository.update`, which already hashes (`bcrypt.hash(..., 10)` in `postgres_user_repository.ts`). "New equals current" is detected with `compare(nova_senha, user.senha)`.
- **Rationale**: Reuses existing abstractions; no new hasher method.
- **Test fake**: in-memory repo stores plain passwords, so specs use a fake hasher where `compare(plain, hashed) => plain === hashed` (same approach as `login_use_case.spec.ts`).

## R8. How the sidebar obtains the photo

- **Decision**: The photo is **not** added to `AuthUser` / login / `/auth/me` responses nor to the localStorage session. The web uses a TanStack query `['perfil']` (`hooks/use_perfil.ts`, `GET /perfil`) consumed by both the sidebar avatar and the profile page; the mutation writes the response into the same cache key (`setQueryData`), so the sidebar updates without reload.
- **Rationale**: Keeps a ~1.4 MB string out of every login/session response and out of localStorage (FR-018); TanStack Query is the single source of truth for server data (front-end rules).
- **Alternatives**: `AuthUser.avatar` (bloats session, mirrors server data into localStorage/state).

## R9. Listing payloads

- **Decision**: `Usuario` contract and `user_response_schema` stay without `avatar`; `PostgresUserRepository.list` omits the `avatar` column (`omit: { avatar: true }`) so listing users does not load images. `findById` loads it.
- **Rationale**: FR-018, performance.

## R10. Hover affordance placement

- **Decision**: New web component `components/layout/sidebar_avatar_link.tsx`: a React Router `Link` to `/perfil` (`aria-label="Editar meu perfil"`, `group`, `cursor-pointer`, `focus-visible` ring) wrapping the existing `Avatar tone="on_primary"`; inside the Avatar root, after the image/fallback, an `aria-hidden` overlay span positioned over the content area only (`absolute inset-1 rounded-[9px]`, transparent → `bg-black/30` on `group-hover`/`group-focus-visible`) with a Lucide `Pencil` icon (opacity 0 → 100). No change to `packages/ui`.
- **Rationale**: Overlay inset equals the avatar padding (4 px gap) so the ring is never dimmed (FR-002). Link is router-bound, so it cannot live in `packages/ui` patterns; the uncommitted `avatar.tsx` work is not touched.
- **Alternatives**: new `editable` prop on the ui `Avatar` primitive (adds domain-ish behavior to a primitive, conflicts with in-flight changes).

## R11. Profile route and permissions

- **Decision**: `/perfil` route registered in `packages/web/src/routes.tsx` under the authenticated `AppLayout`; not part of the `rotas` permission seed and not in the nav. Page `pages/app/perfil/index.tsx`.
- **Rationale**: Every user must reach their own profile (FR-005); `AppLayout` already redirects unauthenticated users to `/login`.

## R12. Form layout

- **Decision**: `CrudFormLayout` (title "Meu perfil", `backTo="/"`), one card with three sibling blocks: read-only identity (nome, e-mail), "Foto" (`secao_foto_perfil.tsx`), "Alterar senha" (`secao_alterar_senha.tsx`). Actions: `SaveButton`/"Salvar" (disabled when not dirty or pending) and "Cancelar" (`navigate(-1)`). React Hook Form + Zod schema `schemas/perfil/perfil_schema.ts`. Payload sends `avatar` only when changed and password fields only when filled.
- **Rationale**: Front-end form rules; single submit matches the atomic endpoint.

## R13. Session after password change

- **Decision**: Keep current JWT valid; no logout. Existing tokens remain valid until expiry (7 days). Recorded as an assumption (no token revocation infra exists).

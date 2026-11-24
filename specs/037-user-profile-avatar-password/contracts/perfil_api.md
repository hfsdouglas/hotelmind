# API contract: `perfil_routes` (packages/api/src/routes/perfil/perfil_routes.ts)

Scope: **Hotel**. Auth: `onRequest: [app.authenticate]` (cookie JWT). Identity: `request.user.userId` and `request.user.hotelId` only. No path/body identifiers. Swagger tag: `Perfil`.

## GET /perfil

Response 200 (`Perfil`):

```json
{ "id": "uuid", "nome_completo": "Test User", "email": "test@example.com", "avatar": null }
```

| Status | When | Body |
|---|---|---|
| 401 | no/invalid token | `{ "message": "Token não fornecido!" \| "Token inválido!" }` |
| 404 | user (userId, hotelId) not found | `{ "message": "Usuário não encontrado." }` |

## PUT /perfil

Route option `bodyLimit: 2 * 1024 * 1024` (`PERFIL_BODY_LIMIT_BYTES`).

Body (`UpdatePerfilPayload`, Zod `update_perfil_body_schema` in `schemas/perfil/perfil_schema.ts`, `.strict()`):

| Field | Type | Rules |
|---|---|---|
| `avatar` | `string \| null` optional | omitted = keep; `null` = remove; string validated in use case |
| `senha_atual` | string optional | required if any password field present, min 1 |
| `nova_senha` | string optional | required if any password field present, min 8 |
| `confirmacao_nova_senha` | string optional | required if any password field present, must equal `nova_senha` |

At least `avatar` key or the password trio must be present.

Response 200: updated `Perfil`.

| Status | When | Message |
|---|---|---|
| 400 | schema/refine failure (partial trio, < 8 chars, mismatch "As senhas não conferem.", empty body "Nenhuma alteração informada.", unknown keys) | Zod error |
| 401 | no/invalid token | as above |
| 403 | password change in support session | "A senha não pode ser alterada durante uma sessão de suporte." |
| 404 | user not found in token hotel | "Usuário não encontrado." |
| 413 | body > 2 MiB | Fastify default |
| 422 | wrong current password | "Senha atual incorreta." |
| 422 | new == current | "A nova senha deve ser diferente da senha atual." |
| 422 | avatar not png/jpeg/webp base64 data URL | "Formato inválido. Use PNG, JPEG ou WEBP." |
| 422 | avatar decoded > 1,048,576 bytes | "A foto deve ter no máximo 1 MB." |

Atomicity: on any 4xx nothing is written (single repository `update` after all checks).

Isolation guarantees (asserted in route spec): a token for user A of hotel X never reads or writes user B / hotel Y; extra keys like `id` / `hotel_id` in the body are rejected (400, strict schema).

## Web client (packages/web/src/api/perfil.service.ts)

```ts
perfilService.get(): Promise<Perfil>                     // GET /perfil
perfilService.update(p: UpdatePerfilPayload): Promise<Perfil> // PUT /perfil
```

## MSW (packages/web/src/mocks/perfil/perfil_handlers.ts)

- `GET /perfil` → fixture `perfil_fixture` (`Test User`, `test@example.com`, `avatar: null`), kept in module state so a PUT is reflected in later GETs.
- `PUT /perfil` → `senha_atual === 'senha-errada'` → 422 "Senha atual incorreta."; otherwise merge `avatar` and return 200.
- Registered in `src/mocks/handlers.ts` (used by Vitest and by E2E with `VITE_E2E_MOCKS=true`).

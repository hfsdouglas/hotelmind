# Data Model: Campo "Master" no cadastro de grupos

## Grupo (existing, table `grupos`, hotel-scoped)

| Field | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | uuid | no | uuid() | unchanged |
| hotel_id | uuid FK → hotels | no | — | from JWT only |
| grupo | varchar(100) | no | — | unique per hotel |
| descricao | text | yes | — | unchanged |
| status | char(1) `'S'/'N'` | no | `'S'` | unchanged |
| **master** | **char(1) `'S'/'N'`** | **no** | **`'N'`** | **NEW**. `'S'` = Sim, `'N'` = Não |
| created_at / updated_at | timestamp | no | now() / @updatedAt | unchanged |

Prisma: `master String @default("N") @db.Char(1)` placed after `status`. No index (not filtered/searched).

Migration `20261124130000_add_master_to_grupos/migration.sql`:

```sql
ALTER TABLE "grupos" ADD COLUMN "master" CHAR(1) NOT NULL DEFAULT 'N';
```

## Validation rules

- Create: `master` optional, must be `'S'` or `'N'`; absent → `'N'`. Other values → 400.
- Update: `master` optional, must be `'S'` or `'N'`; absent → unchanged. Other values → 400.
- No uniqueness, no cross-field rule, no effect on permissions or deletion.

## Entity (`core/entities/grupo.ts`)

- `GrupoProps.master: string`, `readonly master: string`.
- Getter `is_master: boolean` → `master === 'S'` (mirrors `is_ativo`).

## Repository data

- `CreateGroupData.master?: string` → Postgres/in-memory create store `data.master ?? 'N'`.
- `UpdateGroupData.master?: string` → applied only when `!== undefined`.

## State transitions

`'N'` ⇄ `'S'` freely through update; initial state `'N'` unless specified at creation.

## Contract (`packages/.contracts/src/grupos.ts`)

```ts
export type GrupoMaster = 'S' | 'N'
export interface Grupo { /* existing fields */ master: GrupoMaster }
```

# HotelMind

Hotel management system: pnpm monorepo, one service per package.

```text
packages/
  .contracts/   # Shared TypeScript types (consumed by all packages)
  ui/           # Design system: shared UI primitives + Storybook → packages/ui/CLAUDE.md
  web_api/      # Fastify backend            → packages/web_api/CLAUDE.md
  admin_api/    # Platform admin backend     → packages/admin_api/CLAUDE.md
  invoicy_api/  # Invoicing backend          → packages/invoicy_api/CLAUDE.md
  web/          # Hotel operations front-end → packages/web/CLAUDE.md
  admin/        # Platform admin front-end   → packages/admin/CLAUDE.md
```

Shared rules: front-end (web + admin + ui) `.claude/rules/front-end.md`; back-end
(web_api, admin_api and future API services) `.claude/rules/back-end.md`.

## Principles

- **Strict multi-tenancy**: all business data is scoped by hotel. Cross-hotel
  leakage is a critical security bug.
- **Separation of concerns**: domain logic never depends on frameworks or
  transport.

## Shared Contracts (`packages/.contracts`)

- Types and interfaces only: no runtime code, no business logic, no Zod schemas
  (schemas live in each package's `schemas/`).
- When an interface changes, update the contract first, then its consumers.

## Pagination Contract (API ↔ front-ends)

| Param | Type | Default | Notes |
|---|---|---|---|
| `pagina` | number | 1 | 1-indexed |
| `limite` | number | 50 | max 250 (UI options: 50, 100, 250) |
| `busca` | string | — | search term |
| `ordenar_por` | string | — | sort field |
| `direcao` | `asc` \| `desc` | `asc` | sort direction |

Response: `{ data: T[], meta: { pagina, limite, total, ultima_pagina } }`.

## Conventions

- **Language**: business vocabulary is in **Portuguese** (pt-BR), matching the
  database: domain nouns and their attributes in types, variables, props,
  class, function, file and folder names, routes and API payloads (`hospede`,
  `hospede_endereco`, `contato`), written without accents.
- **Architecture vocabulary stays in English** (Clean Architecture + SOLID
  naming does not change): layer folders (`core`, `entities`, `repositories`,
  `usecases`, `services`, `routes`, `schemas`), verbs and method names
  (`create`, `find_by_id`, `lookup`, `execute`), pattern suffixes and prefixes
  (`Repository`, `UseCase`, `Service`, `Schema`, `Error`, `I` for interfaces,
  `use` for hooks), library and external API names, docs and the generic `ui`
  package. UI copy (labels, messages) stays in pt-BR.
  Examples: `create_hospede_use_case.ts`, `IHospedeRepository`,
  `HospedeNotFoundError`, `useCreateHospede`, `POST /hospedes`.
- **Comments** are written in Portuguese (pt-BR), with accents, in every
  package (`ui` included).
- **Migration in progress**: the code is moving to this rule one domain at a
  time (done: `hospede`, `desconto`/`diaria`). New code follows it; in a domain not migrated yet,
  rename the whole domain or keep its current names, never mix both.
- **Biome** (`biome.json`) handles lint and format; run it instead of
  formatting by hand.
- **Dependencies**: root `package.json` holds shared tooling (Biome,
  TypeScript) and the runtime deps of the back-end APIs, which share them
  (`pnpm add -w <dep>`). Front-end and `ui` runtime deps go in the owning
  package (`pnpm --filter <pkg> add <dep>`), as do workspace packages
  (`@hotelmind/*`).

## Git Commits

- **Always ask before committing**: "Would you like me to create a commit for
  these changes?" Proceed only after explicit approval.
- Conventional Commits: `<type>(<scope>): <description>`, types `feat`, `fix`,
  `docs`, `style`, `refactor`, `perf`, `build`, `ci`, `chore`,
  `revert`. Imperative mood, one logical change per commit.
- Use the configured Git identity only: never set `user.name`/`user.email`,
  never `--author`, never AI identities or AI `Co-Authored-By` trailers.
- Run Biome before proposing a commit.

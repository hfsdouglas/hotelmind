# Implementation Plan: Desconto por diárias, limite por grupo e autorização master

**Branch**: `042-desconto-diarias-reservas-grupos` | **Date**: 2026-11-26 | **Spec**: [spec.md](spec.md)

## Summary

Add per-night discount grid, general discount (R$/%), coupon relocation, pets/children-label rules from hotel config, group "Limite Desc. (%)" and "Permissões", master-password authorization and server-side limit enforcement. Scope: Hotel (`.contracts`, `api`, `web`); admin untouched.

## Technical Context

**Language/Version**: TypeScript (pnpm monorepo)
**Primary Dependencies**: api: Fastify + Prisma + Zod + Vitest; web: React + Vite + react-hook-form/Zod + MSW + Vitest + Playwright (e2e)
**Storage**: PostgreSQL via Prisma (`packages/api/src/prisma/schema.prisma`); migration adds Grupo columns, Orcamento/Reserva discount columns, per-night JSON/columns, Reserva.cupom_desconto
**Testing**: Vitest (api with in-memory repos; web with MSW), Playwright E2E per user story, Biome
**Target Platform**: Web + REST API
**Constraints**: Money in cents on the server; `hotel_id` from JWT only; snake_case files; contracts first; tests first
**Scale/Scope**: 3 web pages + calendar modal + 2 group pages; ~6 api use cases touched/new

## Constitution Check

- I Contract-First: `.contracts` tasks precede all consumers. PASS
- II Clean Architecture: pricing/discount logic in a domain service (`desconto_service.ts`) and use cases; routes only validate/delegate. PASS
- TDD: failing specs precede production in every phase. PASS
- Multi-tenancy: all repositories filter by `hotel_id`; cross-hotel scenarios tested. PASS
- No Zod in contracts; schemas in package `schemas/`. PASS

## Project Structure

```text
specs/042-desconto-diarias-reservas-grupos/{spec,plan,research,data-model,quickstart,tasks}.md, contracts/api.md
packages/.contracts/src/{grupos,auth,reservas,orcamentos,desconto}.ts
packages/api/src/
  prisma/schema.prisma (+ migration)
  core/entities/{grupo,reserva,orcamento}.ts
  core/services/{desconto_service,tarifario_pricing_service,desconto_autorizacao_service}.ts
  core/usecases/auth/{resolve_politica_desconto_use_case,autorizar_desconto_use_case}.ts
  core/usecases/users/listar_masters_use_case.ts
  core/usecases/{groups,reservas,orcamentos}/ (updated)
  routes/{groups,auth/web,users,reservas,orcamentos}/
  schemas/{groups,reservas,orcamentos,auth}/
packages/web/src/
  api/{grupos,auth,usuarios,reservas,orcamentos}.service.ts
  hooks/{use_politica_desconto,use_desconto_diarias}.ts
  components/reservas/{grade_diarias,desconto_geral_field,modal_limite_desconto}.tsx
  components/grupos/{grupo_limite_desconto_field,grupo_permissoes_section}.tsx
  pages/app/{reservas/nova,reservas/orcamentos/novo,grupos/novo,grupos/[id]/editar}.tsx
  schemas/{reservas,orcamentos,grupos}/ ; mocks/ ; tests/ (e2e)
```

## Design decisions

See [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md).

## Post-design Constitution Check

No violations. Complexity Tracking: none.

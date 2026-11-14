# Data Model: Catálogo e Sincronização Idempotente de Rotas e Permissões do Sistema

## 1. Estrutura do Item de Seed (`RouteSeedItem`)

Cada entrada do catálogo `BASE_ROUTES` possui a tipagem:

```typescript
interface RouteSeedItem {
  modulo: string
  recurso: string
  rota: string
  icone: string
  ordem: number
}
```

## 2. Catálogo Oficial Canônico (`BASE_ROUTES`)

| Módulo | Recurso | Rota | Ícone | Ordem |
|---|---|---|---|---|
| `Dashboard` | `Dashboard` | `/` | `Hotel` | `0` |
| `Reservas` | `Calendário` | `/reservas/calendario` | `CalendarDays` | `10` |
| `Reservas` | `Reservas` | `/reservas` | `CalendarDays` | `11` |
| `Comercial` | `Parceiros` | `/comercial/parceiros` | `Handshake` | `20` |
| `Comercial` | `Tarifários` | `/tarifarios` | `CalendarRange` | `21` |
| `Comercial` | `Orçamentos` | `/reservas/orcamentos` | `Calculator` | `22` |
| `Usuários` | `Usuários` | `/usuarios` | `Users` | `30` |
| `Usuários` | `Grupos` | `/grupos` | `Shield` | `31` |
| `Configurações` | `Hotel` | `/configuracoes/hotel` | `Settings` | `40` |
| `Configurações` | `Regimes de Alimentação` | `/regimes_alimentacao` | `Settings` | `41` |
| `Configurações` | `Categorias` | `/categorias_quartos` | `Settings` | `42` |
| `Configurações` | `Quartos` | `/quartos` | `BedDouble` | `43` |

O catálogo contém apenas páginas de listagem; rotas de cadastro (`/novo`) não são registradas. O ícone de cada nome é resolvido no front-end `web` pelo `ICON_MAP` em `packages/web/src/components/layout/build_navigation.ts` (inclui `Hotel`).

## 3. Modelo de Entidades e Relacionamentos no Prisma

```mermaid
erDiagram
    Hotel ||--o{ RotaHotel : "habilita rotas"
    Rota ||--o{ RotaHotel : "vinculada a"
    Hotel ||--o{ Grupo : "possui"
    Grupo ||--o{ GrupoRota : "concede acesso a"
    Rota ||--o{ GrupoRota : "autorizada para"

    Rota {
        string id PK
        string modulo
        string recurso
        string rota UK
        string icone
        int ordem
        boolean ativo
    }
```

## 4. Regras de Integridade e Invariantes

1. **Unicidade de Rota**: O campo `rota` em `Rota` é único globalmente no sistema.
2. **Idempotência**: Execuções consecutivas de `seedRoutes` não criam registros duplicados em `Rota`, `RotaHotel` nem `GrupoRota`.
3. **Preservação de Histórico**: Rotas obsoletas recebem `ativo: false`, sem exclusão física das linhas.

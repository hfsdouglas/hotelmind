# Shared contract changes (`packages/.contracts`)

Types only (no runtime code). Update these before any consumer.

## `packages/.contracts/src/orcamentos.ts`

```ts
export type OrcamentoStatus =
  | 'pendente'
  | 'aprovado'
  | 'cancelado'
  | 'expirado'
  | 'convertido'

/** Status values a user may set manually (create/edit).
 *  Note: the API update schema additionally rejects 'aprovado' (conversion trigger); the type was not narrowed. */
export type OrcamentoStatusEditavel = Exclude<OrcamentoStatus, 'convertido'>

export interface OrcamentoReservaResumo {
  id: string
  codigo: string
}

export interface Orcamento {
  // ...existing fields
  reserva?: OrcamentoReservaResumo | null
}

export interface UpdateOrcamentoPayload {
  // ...existing fields
  status?: OrcamentoStatusEditavel
}

export interface ConverterOrcamentoPayload {
  quarto_id: string
}
```

`OrcamentoListParams.status` keeps type `OrcamentoStatus` (accepts `convertido`).
`OrcamentoPublicoVisualizacao.status` keeps type `OrcamentoStatus` (accepts `convertido`).

## `packages/.contracts/src/reservas.ts`

```ts
export interface Reserva {
  // ...existing fields
  orcamento_id: string | null
}
```

Conversion response type: `Reserva` (no new response type). Conflict body type: existing `ReservaConflitoErro`.

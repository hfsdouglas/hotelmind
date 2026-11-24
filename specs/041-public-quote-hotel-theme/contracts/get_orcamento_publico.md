# Contract: `GET /orcamentos/publico/:token` (changed)

Unauthenticated. Hotel resolved from the quote identified by `token` (never from the request).

## Request

| Part | Field | Notes |
|---|---|---|
| Path | `token` | Public quote token (unchanged) |

## Responses

### 200 OK

Existing `OrcamentoPublicoVisualizacao` body, plus:

```jsonc
{
  // ...existing fields unchanged...
  "tema": {
    "logo_principal": "data:image/png;base64,iVBOR..." , // string | null
    "cor_primaria": "#7c3aed",
    "cor_secundaria": "#64748b",
    "cor_fundo": "#fff7ed",
    "cor_superficie": "#ffffff",
    "cor_texto_principal": "#0f172a",
    "cor_texto_secundario": "#475569",
    "cor_destaque": "#f59e0b"
  }
}
```

or, when the hotel has no saved theme:

```json
{ "tema": null }
```

Rules:

- `tema` is always present (never omitted).
- `tema` contains exactly the 8 keys above; `id`, `hotel_id`, `created_at`, `updated_at`, `logo_escuro`, `favicon` MUST NOT appear.
- Values are returned as stored (no API-side default substitution or HEX validation; the front-end validates before applying).

### 404 Not Found (unchanged)

```json
{ "message": "Orçamento não encontrado ou expirado." }
```

## Zod (API `packages/api/src/schemas/orcamentos/orcamentos_schema.ts`)

- New `hotel_tema_publico_schema = z.object({ logo_principal: z.string().nullable(), cor_primaria: z.string(), ... cor_destaque: z.string() })`.
- `orcamento_publico_response_schema` gains `tema: hotel_tema_publico_schema.nullable()`.

## Route test obligations (`orcamentos_routes.spec.ts`)

1. Quote whose hotel has a theme → 200, `body.tema` equals the 8 stored values and `Object.keys(body.tema)` has exactly those 8 keys.
2. Quote whose hotel has no theme → 200, `body.tema === null`.
3. Cross-hotel isolation: hotels A and B with different themes; token of A → `body.tema.cor_primaria` is A's, never B's.
4. Unknown token → 404 with `message` (existing test kept).

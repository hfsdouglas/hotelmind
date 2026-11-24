# Contract: Public FNRH view with hotel theme

## TypeScript (`packages/.contracts/src/reservas.ts`)

```ts
export interface FnrhTemaPublico {
  logo_principal: string | null
  cor_primaria: string
  cor_secundaria: string
  cor_fundo: string
  cor_superficie: string
  cor_texto_principal: string
  cor_texto_secundario: string
  cor_destaque: string
}

export interface FnrhPublicaView {
  // ...existing fields unchanged
  tema: FnrhTemaPublico | null
}
```

## HTTP: `GET /reservas/publico/:token` (public, no auth, rate limit 60/min)

| Status | When | Body |
|---|---|---|
| 200 | valid active token, allowed status, today <= check-out | `FnrhPublicaView` incl. `tema` |
| 404 | unknown/inactive/expired token or final status | `{ message: "Link de preenchimento da FNRH inválido ou expirado." }` (no `tema`) |
| 429 | rate limit exceeded | existing behavior |

200 example (hotel with theme):

```json
{
  "hotel_nome": "Hotel Fazenda Paraíso",
  "titular_nome": "Ana Souza",
  "check_in": "2026-12-01",
  "check_out": "2026-12-05",
  "quarto_identificacao": "101",
  "total_hospedes": 2,
  "fnrh_enviada_em": null,
  "hospedes": [],
  "tema": {
    "logo_principal": "data:image/png;base64,iVBORw0...",
    "cor_primaria": "#7c3aed",
    "cor_secundaria": "#64748b",
    "cor_fundo": "#fdf4ff",
    "cor_superficie": "#faf5ff",
    "cor_texto_principal": "#1e1b4b",
    "cor_texto_secundario": "#475569",
    "cor_destaque": "#f59e0b"
  }
}
```

Hotel without theme: `"tema": null`.

## Zod (`packages/api/src/schemas/reservas/reservas_schema.ts`)

`fnrh_tema_publico_schema` = strict object of the 8 fields above (colors `z.string()`, logo `z.string().nullable()`); `fnrh_publica_view_schema` gains `tema: fnrh_tema_publico_schema.nullable()`. Unknown keys are stripped by serialization.

## Endpoints unchanged

`PUT /reservas/publico/:token/hospedes/:id` and `POST /reservas/publico/:token/enviar` are not modified.

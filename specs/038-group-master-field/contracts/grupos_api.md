# Contract: Grupos API (delta for `master`)

All endpoints require `Authorization` (JWT, `app.authenticate`). `hotel_id` comes from the JWT only. Only the `master` delta is listed; everything else is unchanged.

## Shared type

`Grupo` (from `@hotelmind/contracts`) gains `master: 'S' | 'N'`.

## POST /grupos

Body:

```json
{ "grupo": "Recepção", "descricao": null, "status": "S", "master": "S" }
```

- `master`: optional, `'S' | 'N'`, default `'N'`.
- 201: `Grupo` including `master`.
- 400: `master` not in `'S' | 'N'`.
- 409: duplicate name (unchanged). 401: unauthenticated.

## PUT /grupos/:id

Body: any subset of `{ grupo, descricao, status, master }`.

- `master` omitted → unchanged.
- 200: `Grupo` including `master`.
- 400: invalid `master`. 404: id not found in the caller's hotel (including another hotel's group). 409: duplicate name.

## GET /grupos/:id

- 200: `Grupo` including `master`. 404: not found in caller's hotel.

## GET /grupos

- 200: `{ data: Grupo[], meta }`, each item including `master`. Only caller's hotel. No new filter or sort param.

## DELETE /grupos/:id, GET/PUT /grupos/:id/rotas

Unchanged.

## Web UI contract

- "Novo grupo" / "Editar grupo": radiogroup labelled "Master" (accessible name "Master"), radios with accessible names "Sim" and "Não"; novo default "Não"; editar reflects stored value.

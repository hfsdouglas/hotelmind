# API contracts (types go to packages/.contracts first)

- `GET /groups`, `GET /groups/:id`, `POST /groups`, `PUT /groups/:id`: body/response add `limite_desconto: number`, `permite_desconto_ilimitado: boolean`. 400 on out-of-range. Delete with users: 409 (unchanged).
- Login/session user: add `master`, `desconto_ilimitado`, `limite_desconto`.
- `GET /users/masters` -> `{ data: { id, nome_completo }[] }` (hotel from JWT).
- `POST /auth/autorizacoes-desconto` body `{ master_user_id, senha }` -> 200 `{ token, expira_em }`; 401 wrong password; 404 not a master of the hotel; 429 too many attempts.
- `POST /reservas`, `PUT /reservas/:id`, `POST /orcamentos`, `PUT /orcamentos/:id`: body add `desconto_geral?: { tipo: 'percentual'|'valor', valor: number }`, `descontos_diarias?: { data, desconto_percentual }[]`, `cupom_desconto?`, `autorizacao_desconto_token?`. Responses add per-night bruto/desconto/liquido and totals. Errors: 403 `DESCONTO_EXCEDE_LIMITE`, 422 pets not accepted / discount > gross / invalid date in diárias.

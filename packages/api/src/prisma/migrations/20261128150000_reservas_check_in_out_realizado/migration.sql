-- Instantes em que o check-in e o check-out foram efetivamente realizados.

-- 1) Novas colunas
ALTER TABLE "reservas" ADD COLUMN "check_in_realizado_em" TIMESTAMP(3),
ADD COLUMN "check_out_realizado_em" TIMESTAMP(3);

-- 2) Índices para a contagem do dashboard
CREATE INDEX "reservas_hotel_id_check_in_realizado_em_idx" ON "reservas"("hotel_id", "check_in_realizado_em");
CREATE INDEX "reservas_hotel_id_check_out_realizado_em_idx" ON "reservas"("hotel_id", "check_out_realizado_em");

-- 3) Backfill: primeiro log em que a reserva entrou no status alvo.
--    Reservas sem esse log ficam NULL.
UPDATE "reservas" r
SET "check_in_realizado_em" = l."min_at"
FROM (
  SELECT "reserva_id", "hotel_id", MIN("created_at") AS "min_at"
  FROM "reservas_logs"
  WHERE "dados_reserva"->>'status' = 'check_in'
  GROUP BY "reserva_id", "hotel_id"
) l
WHERE l."reserva_id" = r."id" AND l."hotel_id" = r."hotel_id";

UPDATE "reservas" r
SET "check_out_realizado_em" = l."min_at"
FROM (
  SELECT "reserva_id", "hotel_id", MIN("created_at") AS "min_at"
  FROM "reservas_logs"
  WHERE "dados_reserva"->>'status' = 'check_out'
  GROUP BY "reserva_id", "hotel_id"
) l
WHERE l."reserva_id" = r."id" AND l."hotel_id" = r."hotel_id";

-- Reservas: o titular vem do cadastro do hóspede (titular_id), e as colunas
-- passam ao padrão do banco (qtd_*, vl_*, pc_desconto_geral).

-- 1. Titular: vínculo com a posição 1 atual
ALTER TABLE "reservas" ADD COLUMN "titular_id" TEXT;

UPDATE "reservas" r
SET "titular_id" = rh."hospede_id"
FROM "reservas_hospedes" rh
WHERE rh."reserva_id" = r."id" AND rh."posicao" = 1;

-- 2. Reservas sem hóspede na posição 1: cria o cadastro a partir dos dados da
--    reserva e a linha da posição 1 (como a criação de reservas faz hoje)
CREATE TEMP TABLE "titular_criado" AS
SELECT r."id" AS "reserva_id", r."hotel_id", gen_random_uuid()::text AS "hospede_id"
FROM "reservas" r
WHERE r."titular_id" IS NULL;

INSERT INTO "hospedes" ("id", "hotel_id", "nome_completo", "telefone", "email", "created_at", "updated_at")
SELECT t."hospede_id", t."hotel_id", r."titular_nome", r."titular_telefone", r."titular_email", r."created_at", CURRENT_TIMESTAMP
FROM "titular_criado" t
JOIN "reservas" r ON r."id" = t."reserva_id";

INSERT INTO "reservas_hospedes" ("id", "hotel_id", "reserva_id", "hospede_id", "posicao", "ficha_status", "created_at", "updated_at")
SELECT gen_random_uuid()::text, t."hotel_id", t."reserva_id", t."hospede_id", 1, 'pendente', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "titular_criado" t;

UPDATE "reservas" r
SET "titular_id" = t."hospede_id"
FROM "titular_criado" t
WHERE t."reserva_id" = r."id";

ALTER TABLE "reservas" ALTER COLUMN "titular_id" SET NOT NULL;

-- 3. Colunas novas, preenchidas a partir das antigas
ALTER TABLE "reservas"
  ADD COLUMN "qtd_adultos" INTEGER,
  ADD COLUMN "qtd_criancas" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "qtd_pets" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "vl_bruto" DECIMAL(12,2),
  ADD COLUMN "vl_liquido" DECIMAL(12,2),
  ADD COLUMN "pc_desconto_geral" DECIMAL(12,2),
  ADD COLUMN "vl_desconto" DECIMAL(12,2);

UPDATE "reservas"
SET "qtd_adultos" = "quantidade_adultos",
    "qtd_criancas" = "quantidade_criancas",
    "vl_bruto" = "valor_bruto_total",
    "vl_liquido" = "valor_total",
    "vl_desconto" = "valor_desconto_total";

-- Pets: a reserva não guardava; vem do orçamento de origem
UPDATE "reservas" r
SET "qtd_pets" = o."quantidade_pets"
FROM "orcamentos" o
WHERE o."id" = r."orcamento_id";

-- Percentual efetivo do desconto sobre o bruto (nas reservas com desconto)
UPDATE "reservas"
SET "pc_desconto_geral" = ROUND("vl_desconto" * 100 / "vl_bruto", 2)
WHERE "vl_desconto" > 0 AND "vl_bruto" > 0;

ALTER TABLE "reservas"
  ALTER COLUMN "qtd_adultos" SET NOT NULL,
  ALTER COLUMN "vl_bruto" SET NOT NULL,
  ALTER COLUMN "vl_liquido" SET NOT NULL;

-- 4. Remove as colunas substituídas
ALTER TABLE "reservas"
  DROP COLUMN "titular_nome",
  DROP COLUMN "titular_telefone",
  DROP COLUMN "titular_email",
  DROP COLUMN "quantidade_adultos",
  DROP COLUMN "quantidade_criancas",
  DROP COLUMN "valor_total",
  DROP COLUMN "valor_bruto_total",
  DROP COLUMN "valor_desconto_total";

-- 5. Chave estrangeira do titular
ALTER TABLE "reservas"
  ADD CONSTRAINT "reservas_titular_id_fkey" FOREIGN KEY ("titular_id") REFERENCES "hospedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "reservas_titular_id_idx" ON "reservas"("titular_id");

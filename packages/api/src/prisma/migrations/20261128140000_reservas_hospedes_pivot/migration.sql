-- reservas_hospedes vira pivô reserva ↔ hóspede (Rev. 1/Rev. 2).
-- Sem backfill (confirmado pelo usuário): os dados pessoais das colunas
-- removidas são descartados; linhas sem hospede_id viram posições virtuais.

-- 1) Novas colunas
ALTER TABLE "reservas_hospedes" ADD COLUMN "hotel_id" TEXT;
ALTER TABLE "reservas_hospedes" ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "reservas_hospedes" ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 2) hotel_id a partir da reserva
UPDATE "reservas_hospedes" rh
SET "hotel_id" = r."hotel_id"
FROM "reservas" r
WHERE r."id" = rh."reserva_id";

-- 3) Remove linhas sem hóspede e duplicadas (reserva_id, hospede_id),
--    mantendo a menor posição
DELETE FROM "reservas_hospedes" WHERE "hospede_id" IS NULL;

DELETE FROM "reservas_hospedes" a
USING "reservas_hospedes" b
WHERE a."reserva_id" = b."reserva_id"
  AND a."hospede_id" = b."hospede_id"
  AND a."posicao" > b."posicao";

-- 3b) O status rascunho deixa de existir
UPDATE "reservas_hospedes" SET "ficha_status" = 'pendente' WHERE "ficha_status" = 'rascunho';

-- 4) NOT NULL e chaves estrangeiras
ALTER TABLE "reservas_hospedes" ALTER COLUMN "hotel_id" SET NOT NULL;
ALTER TABLE "reservas_hospedes" ALTER COLUMN "hospede_id" SET NOT NULL;
ALTER TABLE "reservas_hospedes" ALTER COLUMN "updated_at" DROP DEFAULT;

ALTER TABLE "reservas_hospedes" ADD CONSTRAINT "reservas_hospedes_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reservas_hospedes" DROP CONSTRAINT "reservas_hospedes_hospede_id_fkey";
ALTER TABLE "reservas_hospedes" ADD CONSTRAINT "reservas_hospedes_hospede_id_fkey" FOREIGN KEY ("hospede_id") REFERENCES "hospedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 5) Remove os dados pessoais (ficam só em hospedes)
ALTER TABLE "reservas_hospedes"
  DROP COLUMN "nome_completo",
  DROP COLUMN "nacionalidade",
  DROP COLUMN "data_nascimento",
  DROP COLUMN "sexo",
  DROP COLUMN "profissao",
  DROP COLUMN "tipo_documento",
  DROP COLUMN "numero_documento",
  DROP COLUMN "telefone",
  DROP COLUMN "email";

-- 6) Índices
CREATE UNIQUE INDEX "reservas_hospedes_reserva_id_hospede_id_key" ON "reservas_hospedes"("reserva_id", "hospede_id");
CREATE INDEX "reservas_hospedes_hotel_id_idx" ON "reservas_hospedes"("hotel_id");

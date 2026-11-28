-- CEP lookup (BrasilAPI) and the "Estrangeiro" flag on every address.
-- 1) Adds estrangeiro (3 tables) and cmun (4 tables).
-- 2) Indexes cep on the 4 address tables (fallback lookup).
-- 3) Backfills estrangeiro from the free-text country.
-- 4) Normalizes Brazilian partner CEPs to digits only.

-- 1. Columns
ALTER TABLE "hospedes_enderecos" ADD COLUMN "estrangeiro" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "cmun" VARCHAR(7);

ALTER TABLE "reservas_hospedes_enderecos" ADD COLUMN "estrangeiro" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "cmun" VARCHAR(7);

ALTER TABLE "parceiros_enderecos" ADD COLUMN "estrangeiro" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "cmun" VARCHAR(7);

ALTER TABLE "hoteis_enderecos" ADD COLUMN "cmun" VARCHAR(7);

-- 2. Indexes
CREATE INDEX "hospedes_enderecos_cep_idx" ON "hospedes_enderecos"("cep");
CREATE INDEX "reservas_hospedes_enderecos_cep_idx" ON "reservas_hospedes_enderecos"("cep");
CREATE INDEX "parceiros_enderecos_cep_idx" ON "parceiros_enderecos"("cep");
CREATE INDEX "hoteis_enderecos_cep_idx" ON "hoteis_enderecos"("cep");

-- 3. Backfill estrangeiro from the country
UPDATE "hospedes_enderecos" SET "estrangeiro" = true
WHERE lower(trim(coalesce("pais_residencia", ''))) NOT IN ('', 'brasil', 'brazil', 'br');

UPDATE "reservas_hospedes_enderecos" SET "estrangeiro" = true
WHERE lower(trim(coalesce("pais_residencia", ''))) NOT IN ('', 'brasil', 'brazil', 'br');

UPDATE "parceiros_enderecos" SET "estrangeiro" = true
WHERE lower(trim(coalesce("pais", ''))) NOT IN ('', 'brasil', 'brazil', 'br');

-- 4. Brazilian partner CEPs: digits only
UPDATE "parceiros_enderecos" SET "cep" = regexp_replace("cep", '\D', '', 'g')
WHERE "estrangeiro" = false AND "cep" ~ '^\d{5}-?\d{3}$';

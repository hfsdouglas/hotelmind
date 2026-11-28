-- Makes every legacy address CEP valid under the entity rule
-- (core/entities/address_cep.ts), so rehydrating partners and FNRH guests
-- from the database never fails on data saved before the "Estrangeiro" flag.
--   estrangeiro = false -> 8 digits (masks like 01310-930 / 01.310-930 accepted)
--   estrangeiro = true  -> any text up to 10 characters (column limit)
-- Writes keep validating in the application; this only repairs old rows.

-- 1. Brazilian CEPs typed with a mask: keep only the digits when they are 8.
UPDATE "hospedes_enderecos"
SET "cep" = regexp_replace("cep", '\D', '', 'g')
WHERE "estrangeiro" = false
  AND "cep" ~ '^[0-9.\-\s]+$'
  AND length(regexp_replace("cep", '\D', '', 'g')) = 8
  AND "cep" !~ '^[0-9]{8}$';

UPDATE "reservas_hospedes_enderecos"
SET "cep" = regexp_replace("cep", '\D', '', 'g')
WHERE "estrangeiro" = false
  AND "cep" ~ '^[0-9.\-\s]+$'
  AND length(regexp_replace("cep", '\D', '', 'g')) = 8
  AND "cep" !~ '^[0-9]{8}$';

UPDATE "parceiros_enderecos"
SET "cep" = regexp_replace("cep", '\D', '', 'g')
WHERE "estrangeiro" = false
  AND "cep" ~ '^[0-9.\-\s]+$'
  AND length(regexp_replace("cep", '\D', '', 'g')) = 8
  AND "cep" !~ '^[0-9]{8}$';

-- 2. Anything else that is not a valid Brazilian CEP is kept as typed and
--    flagged as a foreign postal code (no data loss; cmun must be null).
UPDATE "hospedes_enderecos"
SET "estrangeiro" = true, "cmun" = NULL
WHERE "estrangeiro" = false
  AND btrim("cep") <> ''
  AND "cep" !~ '^[0-9]{8}$';

UPDATE "reservas_hospedes_enderecos"
SET "estrangeiro" = true, "cmun" = NULL
WHERE "estrangeiro" = false
  AND btrim("cep") <> ''
  AND "cep" !~ '^[0-9]{8}$';

UPDATE "parceiros_enderecos"
SET "estrangeiro" = true, "cmun" = NULL
WHERE "estrangeiro" = false
  AND btrim("cep") <> ''
  AND "cep" !~ '^[0-9]{8}$';

-- 3. A cmun outside ^\d{7}$ would also fail the entity rule.
UPDATE "hospedes_enderecos" SET "cmun" = NULL
WHERE "cmun" IS NOT NULL AND ("cmun" !~ '^[0-9]{7}$' OR "estrangeiro" = true);

UPDATE "reservas_hospedes_enderecos" SET "cmun" = NULL
WHERE "cmun" IS NOT NULL AND ("cmun" !~ '^[0-9]{7}$' OR "estrangeiro" = true);

UPDATE "parceiros_enderecos" SET "cmun" = NULL
WHERE "cmun" IS NOT NULL AND ("cmun" !~ '^[0-9]{7}$' OR "estrangeiro" = true);

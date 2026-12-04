-- Grupos: política de desconto
ALTER TABLE "grupos"
  ADD COLUMN "limite_desconto" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN "permite_desconto_ilimitado" BOOLEAN NOT NULL DEFAULT false;

-- Reservas: descontos
ALTER TABLE "reservas"
  ADD COLUMN "valor_bruto_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "desconto_tipo" VARCHAR(10),
  ADD COLUMN "desconto_valor" DECIMAL(12,2),
  ADD COLUMN "valor_desconto_total" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "cupom_desconto" VARCHAR(50),
  ADD COLUMN "desconto_autorizado_por_id" TEXT;

-- Orçamentos: descontos
ALTER TABLE "orcamentos"
  ADD COLUMN "valor_bruto_total" VARCHAR(20) NOT NULL DEFAULT '0.00',
  ADD COLUMN "desconto_tipo" VARCHAR(10),
  ADD COLUMN "desconto_valor" DECIMAL(12,2),
  ADD COLUMN "valor_desconto_total" VARCHAR(20) NOT NULL DEFAULT '0.00',
  ADD COLUMN "desconto_autorizado_por_id" TEXT;

-- Backfill: linhas existentes ficam sem desconto (bruto = total, líquido = diária)
UPDATE "reservas"
SET "valor_bruto_total" = "valor_total",
    "detalhamento_diarias" = COALESCE(
      (
        SELECT jsonb_agg(
          e || jsonb_build_object(
            'valor_bruto', e->>'valor_diaria',
            'desconto_percentual', 0,
            'valor_liquido', e->>'valor_diaria'
          )
        )
        FROM jsonb_array_elements("detalhamento_diarias"::jsonb) AS e
      ),
      '[]'::jsonb
    );

UPDATE "orcamentos"
SET "valor_bruto_total" = "valor_total",
    "detalhamento_noites" = COALESCE(
      (
        SELECT jsonb_agg(
          e || jsonb_build_object(
            'valor_bruto', e->>'valor_diaria',
            'desconto_percentual', 0,
            'valor_liquido', e->>'valor_diaria'
          )
        )
        FROM jsonb_array_elements("detalhamento_noites"::jsonb) AS e
      ),
      '[]'::jsonb
    );

-- Orçamentos: cada noite passa a ter vlbruto, vlliquido e pcdesconto
UPDATE "orcamentos"
SET "detalhamento_noites" = (
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'data', e->'data',
        'tarifario_id', e->'tarifario_id',
        'tarifario_nome', e->'tarifario_nome',
        'vlbruto', COALESCE(e->>'vlbruto', e->>'gross_value', e->>'valor_bruto', e->>'valor_diaria'),
        'vlliquido', COALESCE(e->>'vlliquido', e->>'net_value', e->>'valor_liquido', e->>'valor_diaria'),
        'pcdesconto', COALESCE(e->'pcdesconto', e->'discount_percentage', e->'desconto_percentual', to_jsonb(0))
      )
      ORDER BY position
    ),
    '[]'::jsonb
  )
  FROM jsonb_array_elements("orcamentos"."detalhamento_noites") WITH ORDINALITY AS night(e, position)
);

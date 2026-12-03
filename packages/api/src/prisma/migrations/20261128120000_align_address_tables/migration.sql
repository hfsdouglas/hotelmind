-- Every owner keeps its own address table with the same columns:
-- logradouro, numero, complemento, bairro, cidade, estado, cep, pais,
-- estrangeiro, cmun.

-- hospedes_enderecos
ALTER TABLE "hospedes_enderecos" RENAME COLUMN "numero_endereco" TO "numero";
ALTER TABLE "hospedes_enderecos" RENAME COLUMN "pais_residencia" TO "pais";

-- hoteis_enderecos
ALTER TABLE "hoteis_enderecos" RENAME COLUMN "rua" TO "logradouro";
ALTER TABLE "hoteis_enderecos"
  ADD COLUMN "pais" VARCHAR(50) NOT NULL DEFAULT 'Brasil',
  ADD COLUMN "estrangeiro" BOOLEAN NOT NULL DEFAULT false;

-- reservas_hospedes_enderecos: the FNRH address now lives in the linked
-- guest's hospedes_enderecos row (reservas_hospedes.hospede_id).
DROP TABLE "reservas_hospedes_enderecos";

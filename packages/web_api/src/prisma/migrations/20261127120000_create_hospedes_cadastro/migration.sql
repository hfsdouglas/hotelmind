-- Cadastro de hóspedes por hotel.
-- 1) Renomeia a ficha FNRH por reserva (hospedes → reservas_hospedes) preservando os dados.
-- 2) Cria o novo cadastro (hospedes + hospedes_enderecos).
-- 3) Adiciona o vínculo opcional reservas_hospedes.hospede_id (ON DELETE RESTRICT).

-- 1. Renomear tabelas existentes
ALTER TABLE "hospedes_enderecos" RENAME TO "reservas_hospedes_enderecos";
ALTER TABLE "hospedes" RENAME TO "reservas_hospedes";

-- 2. Renomear a coluna FK do endereço da ficha
ALTER TABLE "reservas_hospedes_enderecos" RENAME COLUMN "hospede_id" TO "reserva_hospede_id";

-- 3. Renomear constraints e índices para os nomes esperados pelo Prisma
ALTER TABLE "reservas_hospedes" RENAME CONSTRAINT "hospedes_pkey" TO "reservas_hospedes_pkey";
ALTER TABLE "reservas_hospedes" RENAME CONSTRAINT "hospedes_reserva_id_fkey" TO "reservas_hospedes_reserva_id_fkey";
ALTER INDEX "hospedes_reserva_id_posicao_key" RENAME TO "reservas_hospedes_reserva_id_posicao_key";
ALTER INDEX "hospedes_reserva_id_idx" RENAME TO "reservas_hospedes_reserva_id_idx";

ALTER TABLE "reservas_hospedes_enderecos" RENAME CONSTRAINT "hospedes_enderecos_pkey" TO "reservas_hospedes_enderecos_pkey";
ALTER TABLE "reservas_hospedes_enderecos" RENAME CONSTRAINT "hospedes_enderecos_hospede_id_fkey" TO "reservas_hospedes_enderecos_reserva_hospede_id_fkey";
ALTER TABLE "reservas_hospedes_enderecos" RENAME CONSTRAINT "hospedes_enderecos_hospede_id_key" TO "reservas_hospedes_enderecos_reserva_hospede_id_key";
ALTER INDEX "hospedes_enderecos_hospede_id_idx" RENAME TO "reservas_hospedes_enderecos_reserva_hospede_id_idx";

-- 4. Novo cadastro de hóspedes
CREATE TABLE "hospedes" (
    "id" TEXT NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "nome_completo" VARCHAR(150) NOT NULL,
    "tipo_documento" VARCHAR(15),
    "numero_documento" VARCHAR(30),
    "data_nascimento" DATE,
    "nacionalidade" VARCHAR(60),
    "sexo" VARCHAR(15),
    "profissao" VARCHAR(80),
    "telefone" VARCHAR(30),
    "email" VARCHAR(150),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hospedes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hospedes_enderecos" (
    "id" TEXT NOT NULL,
    "hospede_id" TEXT NOT NULL,
    "logradouro" VARCHAR(120),
    "numero_endereco" VARCHAR(20),
    "complemento" VARCHAR(50),
    "bairro" VARCHAR(60),
    "cidade" VARCHAR(60),
    "estado" VARCHAR(2),
    "cep" VARCHAR(10),
    "pais_residencia" VARCHAR(60),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hospedes_enderecos_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "hospedes_hotel_id_idx" ON "hospedes"("hotel_id");
CREATE INDEX "hospedes_hotel_id_nome_completo_idx" ON "hospedes"("hotel_id", "nome_completo");
CREATE UNIQUE INDEX "hospedes_hotel_id_tipo_documento_numero_documento_key" ON "hospedes"("hotel_id", "tipo_documento", "numero_documento");

CREATE UNIQUE INDEX "hospedes_enderecos_hospede_id_key" ON "hospedes_enderecos"("hospede_id");
CREATE INDEX "hospedes_enderecos_hospede_id_idx" ON "hospedes_enderecos"("hospede_id");

ALTER TABLE "hospedes" ADD CONSTRAINT "hospedes_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "hospedes_enderecos" ADD CONSTRAINT "hospedes_enderecos_hospede_id_fkey" FOREIGN KEY ("hospede_id") REFERENCES "hospedes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. Vínculo opcional da ficha com o cadastro
ALTER TABLE "reservas_hospedes" ADD COLUMN "hospede_id" TEXT;
CREATE INDEX "reservas_hospedes_hospede_id_idx" ON "reservas_hospedes"("hospede_id");
ALTER TABLE "reservas_hospedes" ADD CONSTRAINT "reservas_hospedes_hospede_id_fkey" FOREIGN KEY ("hospede_id") REFERENCES "hospedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropForeignKey
ALTER TABLE "users" DROP CONSTRAINT "users_hotel_id_fkey";

-- DropForeignKey
ALTER TABLE "grupos" DROP CONSTRAINT "grupos_hotel_id_fkey";

-- DropForeignKey
ALTER TABLE "grupos_rotas" DROP CONSTRAINT "grupos_rotas_grupo_id_fkey";

-- DropForeignKey
ALTER TABLE "grupos_rotas" DROP CONSTRAINT "grupos_rotas_rota_id_fkey";

-- DropIndex
DROP INDEX "users_rg_key";

-- DropIndex
DROP INDEX "users_hotel_id_idx";

-- AlterTable
ALTER TABLE "hoteis" DROP COLUMN "aceita_pets",
DROP COLUMN "categoria",
DROP COLUMN "classificacao_estrelas",
DROP COLUMN "cobertura_estacionamento",
DROP COLUMN "descricao_completa",
DROP COLUMN "descricao_curta",
DROP COLUMN "estacionamento_reserva_previa",
DROP COLUMN "exibir_wifi_voucher",
DROP COLUMN "horario_abertura_recepcao",
DROP COLUMN "horario_checkin",
DROP COLUMN "horario_checkout",
DROP COLUMN "horario_fechamento_recepcao",
DROP COLUMN "limite_idade_crianca_gratis",
DROP COLUMN "nome_rede_wifi",
DROP COLUMN "permite_fumar",
DROP COLUMN "peso_maximo_pet_kg",
DROP COLUMN "possui_wifi",
DROP COLUMN "quantidade_max_criancas_gratis",
DROP COLUMN "recepcao_24h",
DROP COLUMN "senha_rede_wifi",
DROP COLUMN "taxa_higienizacao_fumo",
DROP COLUMN "tipo_estacionamento",
DROP COLUMN "tipo_wifi",
DROP COLUMN "valor_diaria_estacionamento";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "grupos_ids",
DROP COLUMN "hotel_id",
DROP COLUMN "rg";

-- DropTable
DROP TABLE "grupos";

-- DropTable
DROP TABLE "grupos_rotas";

-- DropTable
DROP TABLE "administrators";

-- CreateTable
CREATE TABLE "hoteis_enderecos" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "logradouro" VARCHAR(100) NOT NULL,
    "numero" VARCHAR(10) NOT NULL,
    "complemento" TEXT,
    "bairro" VARCHAR(50) NOT NULL,
    "cidade" VARCHAR(50) NOT NULL,
    "estado" VARCHAR(2) NOT NULL,
    "cep" VARCHAR(8) NOT NULL,
    "pais" VARCHAR(50) NOT NULL DEFAULT 'Brasil',
    "estrangeiro" BOOLEAN NOT NULL DEFAULT false,
    "cmun" VARCHAR(7),

    CONSTRAINT "hoteis_enderecos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users_enderecos" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "user_id" TEXT NOT NULL,
    "logradouro" VARCHAR(100) NOT NULL,
    "numero" VARCHAR(10) NOT NULL,
    "complemento" TEXT,
    "bairro" VARCHAR(50) NOT NULL,
    "cidade" VARCHAR(50) NOT NULL,
    "estado" VARCHAR(2) NOT NULL,
    "cep" VARCHAR(8) NOT NULL,
    "pais" VARCHAR(50) NOT NULL DEFAULT 'Brasil',
    "estrangeiro" BOOLEAN NOT NULL DEFAULT false,
    "cmun" VARCHAR(7),

    CONSTRAINT "users_enderecos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hoteis_enderecos_hotel_id_idx" ON "hoteis_enderecos"("hotel_id");

-- CreateIndex
CREATE INDEX "hoteis_enderecos_cep_idx" ON "hoteis_enderecos"("cep");

-- CreateIndex
CREATE INDEX "users_enderecos_user_id_idx" ON "users_enderecos"("user_id");

-- CreateIndex
CREATE INDEX "users_enderecos_cep_idx" ON "users_enderecos"("cep");

-- AddForeignKey
ALTER TABLE "hoteis_enderecos" ADD CONSTRAINT "hoteis_enderecos_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users_enderecos" ADD CONSTRAINT "users_enderecos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


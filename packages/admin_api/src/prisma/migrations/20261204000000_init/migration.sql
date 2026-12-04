-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "hoteis" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "nome_hotel" VARCHAR(100) NOT NULL,
    "razao_social" VARCHAR(100) NOT NULL,
    "nome_fantasia" VARCHAR(100) NOT NULL,
    "cnpj" VARCHAR(14) NOT NULL,
    "email_comercial" VARCHAR(255) NOT NULL,
    "telefone_comercial" VARCHAR(11) NOT NULL,
    "celular" VARCHAR(20),
    "website" TEXT,
    "status" CHAR(1) NOT NULL DEFAULT 'S',
    "categoria" VARCHAR(50) NOT NULL DEFAULT 'HOTEL',
    "classificacao_estrelas" INTEGER NOT NULL DEFAULT 0,
    "descricao_curta" VARCHAR(160),
    "descricao_completa" TEXT,
    "limite_idade_crianca_gratis" INTEGER NOT NULL DEFAULT 5,
    "quantidade_max_criancas_gratis" INTEGER NOT NULL DEFAULT 1,
    "horario_checkin" VARCHAR(5) NOT NULL DEFAULT '14:00',
    "horario_checkout" VARCHAR(5) NOT NULL DEFAULT '12:00',
    "recepcao_24h" BOOLEAN NOT NULL DEFAULT true,
    "horario_abertura_recepcao" VARCHAR(5),
    "horario_fechamento_recepcao" VARCHAR(5),
    "aceita_pets" BOOLEAN NOT NULL DEFAULT false,
    "peso_maximo_pet_kg" DECIMAL(5,2),
    "permite_fumar" BOOLEAN NOT NULL DEFAULT false,
    "taxa_higienizacao_fumo" DECIMAL(10,2),
    "tipo_estacionamento" VARCHAR(30) NOT NULL DEFAULT 'NAO_POSSUI',
    "valor_diaria_estacionamento" DECIMAL(10,2),
    "estacionamento_reserva_previa" BOOLEAN NOT NULL DEFAULT false,
    "cobertura_estacionamento" VARCHAR(20) NOT NULL DEFAULT 'DESCOBERTO',
    "possui_wifi" BOOLEAN NOT NULL DEFAULT true,
    "tipo_wifi" VARCHAR(30) NOT NULL DEFAULT 'GRATUITO_TOTAL',
    "nome_rede_wifi" VARCHAR(100),
    "senha_rede_wifi" VARCHAR(100),
    "exibir_wifi_voucher" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "hoteis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "nome_completo" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "senha" TEXT NOT NULL,
    "nascimento" DATE NOT NULL,
    "genero" VARCHAR(20) NOT NULL,
    "celular" VARCHAR(20) NOT NULL,
    "cpf" VARCHAR(14) NOT NULL,
    "rg" TEXT,
    "grupos_ids" TEXT,
    "avatar" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grupos" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "grupo" VARCHAR(100) NOT NULL,
    "descricao" TEXT,
    "status" CHAR(1) NOT NULL DEFAULT 'S',
    "master" CHAR(1) NOT NULL DEFAULT 'N',
    "limite_desconto" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "permite_desconto_ilimitado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "grupos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rotas" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "modulo" VARCHAR(100) NOT NULL,
    "recurso" VARCHAR(100) NOT NULL,
    "rota" VARCHAR(255) NOT NULL,
    "icone" VARCHAR(50),
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "rotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rotas_hoteis" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "rota_id" TEXT NOT NULL,

    CONSTRAINT "rotas_hoteis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grupos_rotas" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "grupo_id" TEXT NOT NULL,
    "rota_id" TEXT NOT NULL,

    CONSTRAINT "grupos_rotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "administrators" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "nome_completo" VARCHAR(200) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "senha" TEXT NOT NULL,
    "status" CHAR(1) NOT NULL DEFAULT 'S',

    CONSTRAINT "administrators_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "hoteis_cnpj_key" ON "hoteis"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "hoteis_email_comercial_key" ON "hoteis"("email_comercial");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_celular_key" ON "users"("celular");

-- CreateIndex
CREATE UNIQUE INDEX "users_cpf_key" ON "users"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "users_rg_key" ON "users"("rg");

-- CreateIndex
CREATE INDEX "users_hotel_id_idx" ON "users"("hotel_id");

-- CreateIndex
CREATE INDEX "grupos_hotel_id_idx" ON "grupos"("hotel_id");

-- CreateIndex
CREATE INDEX "grupos_grupo_idx" ON "grupos"("grupo");

-- CreateIndex
CREATE UNIQUE INDEX "grupos_hotel_id_grupo_key" ON "grupos"("hotel_id", "grupo");

-- CreateIndex
CREATE INDEX "rotas_hoteis_hotel_id_idx" ON "rotas_hoteis"("hotel_id");

-- CreateIndex
CREATE UNIQUE INDEX "rotas_hoteis_hotel_id_rota_id_key" ON "rotas_hoteis"("hotel_id", "rota_id");

-- CreateIndex
CREATE INDEX "grupos_rotas_grupo_id_idx" ON "grupos_rotas"("grupo_id");

-- CreateIndex
CREATE UNIQUE INDEX "grupos_rotas_grupo_id_rota_id_key" ON "grupos_rotas"("grupo_id", "rota_id");

-- CreateIndex
CREATE UNIQUE INDEX "administrators_email_key" ON "administrators"("email");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rotas_hoteis" ADD CONSTRAINT "rotas_hoteis_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rotas_hoteis" ADD CONSTRAINT "rotas_hoteis_rota_id_fkey" FOREIGN KEY ("rota_id") REFERENCES "rotas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grupos_rotas" ADD CONSTRAINT "grupos_rotas_grupo_id_fkey" FOREIGN KEY ("grupo_id") REFERENCES "grupos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grupos_rotas" ADD CONSTRAINT "grupos_rotas_rota_id_fkey" FOREIGN KEY ("rota_id") REFERENCES "rotas"("id") ON DELETE CASCADE ON UPDATE CASCADE;


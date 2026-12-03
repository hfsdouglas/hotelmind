-- CreateEnum
CREATE TYPE "FormatoMesa" AS ENUM ('QUADRADA', 'REDONDA', 'RETANGULAR');

-- CreateTable
CREATE TABLE "estacoes" (
    "id" TEXT NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "descricao" VARCHAR(100) NOT NULL,
    "mapa_colunas" INTEGER NOT NULL DEFAULT 20,
    "mapa_linhas" INTEGER NOT NULL DEFAULT 12,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mesas" (
    "id" TEXT NOT NULL,
    "hotel_id" TEXT NOT NULL,
    "estacao_id" TEXT NOT NULL,
    "identificacao" VARCHAR(20) NOT NULL,
    "lugares" INTEGER NOT NULL,
    "formato" "FormatoMesa" NOT NULL,
    "posicao_x" INTEGER NOT NULL,
    "posicao_y" INTEGER NOT NULL,
    "rotacao" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mesas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "estacoes_hotel_id_idx" ON "estacoes"("hotel_id");

-- CreateIndex
CREATE INDEX "estacoes_hotel_id_ativa_idx" ON "estacoes"("hotel_id", "ativa");

-- CreateIndex
CREATE UNIQUE INDEX "estacoes_hotel_id_descricao_key" ON "estacoes"("hotel_id", "descricao");

-- CreateIndex
CREATE INDEX "mesas_hotel_id_idx" ON "mesas"("hotel_id");

-- CreateIndex
CREATE INDEX "mesas_estacao_id_idx" ON "mesas"("estacao_id");

-- CreateIndex
CREATE UNIQUE INDEX "mesas_estacao_id_identificacao_key" ON "mesas"("estacao_id", "identificacao");

-- AddForeignKey
ALTER TABLE "estacoes" ADD CONSTRAINT "estacoes_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mesas" ADD CONSTRAINT "mesas_hotel_id_fkey" FOREIGN KEY ("hotel_id") REFERENCES "hoteis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mesas" ADD CONSTRAINT "mesas_estacao_id_fkey" FOREIGN KEY ("estacao_id") REFERENCES "estacoes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- CreateEnum
CREATE TYPE "StatusNfse" AS ENUM ('salva', 'pendente', 'rejeitada', 'autorizada', 'cancelada', 'substituida');

-- CreateEnum
CREATE TYPE "TipoMensagemNfse" AS ENUM ('emissao', 'consulta', 'cancelamento');

-- CreateTable
CREATE TABLE "nfse" (
    "id" TEXT NOT NULL,
    "emitente_id" TEXT NOT NULL,
    "status" "StatusNfse" NOT NULL DEFAULT 'salva',
    "ambiente" SMALLINT NOT NULL,
    "serie" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "data_emissao" TIMESTAMP(3) NOT NULL,
    "data_competencia" DATE NOT NULL,
    "local_prestacao" VARCHAR(7) NOT NULL,
    "codigo_tributacao_nacional" VARCHAR(6) NOT NULL,
    "codigo_tributacao_municipal" VARCHAR(3),
    "codigo_nbs" VARCHAR(9),
    "descricao_servico" VARCHAR(2000) NOT NULL,
    "informacoes_complementares" VARCHAR(2000),
    "valor_servico" DECIMAL(15,2) NOT NULL,
    "desconto_incondicionado" DECIMAL(15,2),
    "desconto_condicionado" DECIMAL(15,2),
    "tributacao_issqn" SMALLINT NOT NULL,
    "retencao_issqn" SMALLINT NOT NULL,
    "aliquota_issqn" DECIMAL(5,2),
    "tomador" JSONB,
    "intermediario" JSONB,
    "tributacao_federal" JSONB,
    "totais_tributos" JSONB NOT NULL,
    "ibscbs" JSONB,
    "chave" VARCHAR(50),
    "numero_nfse" VARCHAR(13),
    "data_processamento" TIMESTAMP(3),
    "valor_iss" DECIMAL(15,2),
    "valor_liquido" DECIMAL(15,2),
    "xml" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nfse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nfse_mensagens" (
    "id" TEXT NOT NULL,
    "nfse_id" TEXT NOT NULL,
    "tipo" "TipoMensagemNfse" NOT NULL,
    "codigo" VARCHAR(10),
    "motivo" VARCHAR(1000),
    "retorno" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nfse_mensagens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "nfse_chave_key" ON "nfse"("chave");

-- CreateIndex
CREATE INDEX "nfse_emitente_id_status_idx" ON "nfse"("emitente_id", "status");

-- CreateIndex
CREATE INDEX "nfse_emitente_id_data_emissao_idx" ON "nfse"("emitente_id", "data_emissao");

-- CreateIndex
CREATE UNIQUE INDEX "nfse_emitente_id_ambiente_serie_numero_key" ON "nfse"("emitente_id", "ambiente", "serie", "numero");

-- CreateIndex
CREATE INDEX "nfse_mensagens_nfse_id_created_at_idx" ON "nfse_mensagens"("nfse_id", "created_at");

-- AddForeignKey
ALTER TABLE "nfse" ADD CONSTRAINT "nfse_emitente_id_fkey" FOREIGN KEY ("emitente_id") REFERENCES "emitente"("emitente_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nfse_mensagens" ADD CONSTRAINT "nfse_mensagens_nfse_id_fkey" FOREIGN KEY ("nfse_id") REFERENCES "nfse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


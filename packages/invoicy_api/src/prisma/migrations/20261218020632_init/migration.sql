-- CreateEnum
CREATE TYPE "StatusNfce" AS ENUM ('salva', 'pendente', 'rejeitada', 'autorizada', 'denegada', 'cancelada', 'inutilizada');

-- CreateEnum
CREATE TYPE "TipoMensagemNfce" AS ENUM ('autorizacao', 'consulta', 'cancelamento', 'inutilizacao');

-- CreateTable
CREATE TABLE "emitente" (
    "id" TEXT NOT NULL,
    "emitente_id" TEXT NOT NULL,
    "cnpj" VARCHAR(14) NOT NULL,
    "razao_social" VARCHAR(60) NOT NULL,
    "nome_fantasia" VARCHAR(60),
    "inscricao_estadual" VARCHAR(14) NOT NULL,
    "crt" SMALLINT NOT NULL,
    "cep" VARCHAR(8) NOT NULL,
    "logradouro" VARCHAR(60) NOT NULL,
    "numero" VARCHAR(60) NOT NULL,
    "complemento" VARCHAR(60),
    "bairro" VARCHAR(60) NOT NULL,
    "cmun" VARCHAR(7) NOT NULL,
    "cidade" VARCHAR(60) NOT NULL,
    "estado" VARCHAR(2) NOT NULL,
    "telefone" VARCHAR(14),
    "ambiente" SMALLINT NOT NULL DEFAULT 2,
    "certificado" TEXT,
    "certificado_password" TEXT,
    "csc_id" VARCHAR(6),
    "csc_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emitente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nfce" (
    "id" TEXT NOT NULL,
    "emitente_id" TEXT NOT NULL,
    "status" "StatusNfce" NOT NULL DEFAULT 'salva',
    "ambiente" SMALLINT NOT NULL,
    "serie" SMALLINT NOT NULL,
    "numero" INTEGER NOT NULL,
    "chave" VARCHAR(44),
    "codigo_numerico" VARCHAR(8) NOT NULL,
    "data_emissao" TIMESTAMP(3) NOT NULL,
    "indicador_presenca" SMALLINT NOT NULL,
    "destinatario" JSONB,
    "transporte" JSONB,
    "intermediacao" JSONB,
    "pagamentos" JSONB NOT NULL,
    "informacoes_complementares" TEXT,
    "protocolo" VARCHAR(17),
    "data_autorizacao" TIMESTAMP(3),
    "xml" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nfce_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nfce_itens" (
    "id" TEXT NOT NULL,
    "nfce_id" TEXT NOT NULL,
    "numero_item" SMALLINT NOT NULL,
    "codigo" VARCHAR(60) NOT NULL,
    "gtin" VARCHAR(14) NOT NULL,
    "descricao" VARCHAR(120) NOT NULL,
    "ncm" VARCHAR(8) NOT NULL,
    "cest" VARCHAR(7),
    "codigo_beneficio" VARCHAR(10),
    "cfop" VARCHAR(4) NOT NULL,
    "unidade" VARCHAR(6) NOT NULL,
    "quantidade" DECIMAL(15,4) NOT NULL,
    "valor_unitario" DECIMAL(21,10) NOT NULL,
    "frete" DECIMAL(15,2),
    "desconto" DECIMAL(15,2),
    "outras_despesas" DECIMAL(15,2),
    "icms" JSONB NOT NULL,
    "pis" JSONB,
    "cofins" JSONB,
    "ibscbs" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nfce_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nfce_mensagens" (
    "id" TEXT NOT NULL,
    "nfce_id" TEXT NOT NULL,
    "tipo" "TipoMensagemNfce" NOT NULL,
    "codigo_status" SMALLINT,
    "motivo" VARCHAR(255),
    "xml_retorno" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nfce_mensagens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "emitente_emitente_id_key" ON "emitente"("emitente_id");

-- CreateIndex
CREATE INDEX "emitente_cnpj_emitente_id_idx" ON "emitente"("cnpj", "emitente_id");

-- CreateIndex
CREATE UNIQUE INDEX "nfce_chave_key" ON "nfce"("chave");

-- CreateIndex
CREATE INDEX "nfce_emitente_id_status_idx" ON "nfce"("emitente_id", "status");

-- CreateIndex
CREATE INDEX "nfce_emitente_id_data_emissao_idx" ON "nfce"("emitente_id", "data_emissao");

-- CreateIndex
CREATE UNIQUE INDEX "nfce_emitente_id_ambiente_serie_numero_key" ON "nfce"("emitente_id", "ambiente", "serie", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "nfce_itens_nfce_id_numero_item_key" ON "nfce_itens"("nfce_id", "numero_item");

-- CreateIndex
CREATE INDEX "nfce_mensagens_nfce_id_created_at_idx" ON "nfce_mensagens"("nfce_id", "created_at");

-- AddForeignKey
ALTER TABLE "nfce" ADD CONSTRAINT "nfce_emitente_id_fkey" FOREIGN KEY ("emitente_id") REFERENCES "emitente"("emitente_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nfce_itens" ADD CONSTRAINT "nfce_itens_nfce_id_fkey" FOREIGN KEY ("nfce_id") REFERENCES "nfce"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nfce_mensagens" ADD CONSTRAINT "nfce_mensagens_nfce_id_fkey" FOREIGN KEY ("nfce_id") REFERENCES "nfce"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

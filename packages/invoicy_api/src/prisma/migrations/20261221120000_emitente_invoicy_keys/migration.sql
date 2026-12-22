-- AlterTable
-- Os emitentes existentes recebem uma chave; o segredo é gerado na consulta de chaves.
ALTER TABLE "emitente" ADD COLUMN "invoicy_key" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
ADD COLUMN "invoicy_secret" TEXT;

ALTER TABLE "emitente" ALTER COLUMN "invoicy_key" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "emitente_invoicy_key_key" ON "emitente"("invoicy_key");

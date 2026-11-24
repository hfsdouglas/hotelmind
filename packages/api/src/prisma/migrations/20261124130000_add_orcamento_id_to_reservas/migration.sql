-- AlterTable
ALTER TABLE "reservas" ADD COLUMN "orcamento_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "reservas_orcamento_id_key" ON "reservas"("orcamento_id");

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_orcamento_id_fkey" FOREIGN KEY ("orcamento_id") REFERENCES "orcamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

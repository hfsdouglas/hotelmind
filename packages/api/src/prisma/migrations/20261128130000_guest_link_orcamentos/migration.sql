-- Vincula orçamentos ao cadastro de hóspedes (opcional, ON DELETE RESTRICT)
-- e indexa os contatos usados na busca de hóspedes.

-- AlterTable
ALTER TABLE "orcamentos" ADD COLUMN "hospede_id" TEXT;

-- CreateIndex
CREATE INDEX "orcamentos_hospede_id_idx" ON "orcamentos"("hospede_id");

-- CreateIndex
CREATE INDEX "hospedes_hotel_id_telefone_idx" ON "hospedes"("hotel_id", "telefone");

-- CreateIndex
CREATE INDEX "hospedes_hotel_id_email_idx" ON "hospedes"("hotel_id", "email");

-- AddForeignKey
ALTER TABLE "orcamentos" ADD CONSTRAINT "orcamentos_hospede_id_fkey" FOREIGN KEY ("hospede_id") REFERENCES "hospedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

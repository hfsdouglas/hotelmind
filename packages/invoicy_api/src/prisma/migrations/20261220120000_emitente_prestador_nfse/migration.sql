-- AlterTable
ALTER TABLE "emitente" ADD COLUMN     "email" VARCHAR(80),
ADD COLUMN     "inscricao_municipal" VARCHAR(15),
ADD COLUMN     "reg_ap_trib_sn" SMALLINT,
ADD COLUMN     "reg_esp_trib" SMALLINT NOT NULL DEFAULT 0;

-- DropForeignKey
ALTER TABLE "rotas_hoteis" DROP CONSTRAINT "rotas_hoteis_hotel_id_fkey";

-- DropForeignKey
ALTER TABLE "rotas_hoteis" DROP CONSTRAINT "rotas_hoteis_rota_id_fkey";

-- DropForeignKey
ALTER TABLE "grupos_rotas" DROP CONSTRAINT "grupos_rotas_rota_id_fkey";

-- DropTable
DROP TABLE "rotas";

-- DropTable
DROP TABLE "rotas_hoteis";


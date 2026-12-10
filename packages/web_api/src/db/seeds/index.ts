import 'dotenv/config'
import { db } from '@/lib/prisma'
import { seedAcomodacoes } from './desenvolvimento/acomodacoes_seed'
import { DEV_HOTEL_ID, seedHotel } from './desenvolvimento/hotel_seed'
import { seedParceiros } from './desenvolvimento/parceiros_seed'
import { seedRegimes } from './desenvolvimento/regimes_seed'
import { seedTarifarios } from './desenvolvimento/tarifarios_seed'

/**
 * Non-destructive: the seed only creates the base data when the development
 * hotel does not exist yet. It never deletes or overwrites existing rows. To
 * rebuild the base, drop the database and run the migrations first.
 */
async function seed() {
  console.log('=== INICIANDO SEED DE DESENVOLVIMENTO ===')

  const existente = await db.hotel.findUnique({ where: { id: DEV_HOTEL_ID } })
  if (existente) {
    console.log(
      `Hotel de desenvolvimento já existe (${DEV_HOTEL_ID}). Nada foi alterado.`
    )
    return
  }

  // 1. Hotel, Grupos e Usuários
  const { hotel, grupo, user } = await seedHotel(db)

  // 2. Regimes de Alimentação
  const regimes = await seedRegimes(hotel.id, db)

  // 3. Acomodações (Categorias e Quartos)
  const acomodacoes = await seedAcomodacoes(hotel.id, db)

  // 4. Parceiros Comerciais (5 parceiros completos com perfis distintos)
  const parceiros = await seedParceiros(hotel.id, db)

  // 5. Tarifários (Públicos e Vinculados a Parceiros)
  await seedTarifarios(hotel.id, acomodacoes, regimes, parceiros, db)

  console.log('=== SEED FINALIZADO COM SUCESSO ===')
  console.log(`Hotel: ${hotel.nome_fantasia} (${hotel.id})`)
  console.log(`Grupo: ${grupo.grupo} (${grupo.id})`)
  console.log(`Usuário: ${user.email}`)
  console.log('Credenciais hotel: douglas@furnaspark.com.br / senha123')
}

seed()
  .catch(e => {
    console.error('Erro durante a execução do seed:', e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())

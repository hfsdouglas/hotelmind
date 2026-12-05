import 'dotenv/config'
import { db } from '@/lib/prisma'
import { seedHotel } from './desenvolvimento/hotel_seed'
import { seedUser } from './desenvolvimento/user_seed'
import { seedRoutes } from './producao/rotas_seed'

async function seed() {
  const user = await seedUser(db)
  await seedHotel(db)
  const routes = await seedRoutes(db)

  console.log(`Rotas cadastradas: ${routes.length}`)
  console.log(`Credenciais admin: ${user.email} / admin123`)
}

seed()
  .catch(e => {
    console.error('Erro durante a execução do seed:', e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())

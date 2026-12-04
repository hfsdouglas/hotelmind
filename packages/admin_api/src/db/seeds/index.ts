import 'dotenv/config'
import { db } from '@/lib/prisma'
import { seedAdministrator } from './desenvolvimento/administrator_seed'
import { seedRoutes } from './producao/rotas_seed'

async function seed() {
  const admin = await seedAdministrator(db)
  const routes = await seedRoutes(db)

  console.log(`Rotas cadastradas: ${routes.length}`)
  console.log(`Credenciais admin: ${admin.email} / admin123`)
}

seed()
  .catch(e => {
    console.error('Erro durante a execução do seed:', e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())

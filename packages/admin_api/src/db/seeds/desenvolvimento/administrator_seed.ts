import bcrypt from 'bcryptjs'
import type { DB } from '@/lib/prisma'

export async function seedAdministrator(client: DB) {
  const senha = await bcrypt.hash('admin123', 10)

  return client.administrator.upsert({
    where: { email: 'admin@hotelmind.com.br' },
    update: {},
    create: {
      nome_completo: 'Super Admin',
      email: 'admin@hotelmind.com.br',
      senha,
      status: 'S',
    },
  })
}

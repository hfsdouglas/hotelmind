import bcrypt from 'bcryptjs'
import type { DB } from '@/lib/prisma'

export async function seedUser(client: DB) {
  const senha = await bcrypt.hash('admin123', 10)

  return client.user.upsert({
    where: { email: 'admin@hotelmind.com.br' },
    update: {},
    create: {
      nome_completo: 'Super Admin',
      email: 'admin@hotelmind.com.br',
      senha,
      nascimento: new Date('1990-01-01'),
      genero: 'Não informado',
      celular: '00000000000',
      cpf: '00000000000',
    },
  })
}

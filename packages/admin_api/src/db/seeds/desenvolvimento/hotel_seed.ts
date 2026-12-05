import type { DB } from '@/lib/prisma'

/** Same id as the web_api development seed: the databases are not synced. */
const DEV_HOTEL_ID = '2934dc36-d32c-458c-95c7-83de17b982cf'

export async function seedHotel(client: DB) {
  return client.hotel.upsert({
    where: { cnpj: '00000000000000' },
    update: {},
    create: {
      id: DEV_HOTEL_ID,
      nome_hotel: 'Furnaspark Resort',
      razao_social: 'Furnaspark Resort Ltda',
      nome_fantasia: 'Furnaspark Resort',
      cnpj: '00000000000000',
      email_comercial: 'contato@furnaspark.com.br',
      telefone_comercial: '11999999999',
    },
  })
}

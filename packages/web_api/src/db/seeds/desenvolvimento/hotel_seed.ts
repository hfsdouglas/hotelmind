import bcrypt from 'bcryptjs'
import { type DB, db } from '@/lib/prisma'

/** Same id as the admin_api development seed: the databases are not synced. */
export const DEV_HOTEL_ID = '2934dc36-d32c-458c-95c7-83de17b982cf'

/** Route ids of the admin_api catalog, granted to the "Administrador" group. */
const DEV_ROUTE_IDS = [
  '929f27cd-b2db-4e69-b3fa-3e0deecc44d6', // /
  '3c3b8c33-8f73-4a6d-ab6e-3e55482bb4e4', // /pdv
  '2c215e25-9c54-4868-a1f5-c9027ec605aa', // /pdv/comandas
  '5f705454-9f29-410d-be9f-7cf7b7fb7b9c', // /aeb/produtos
  '9eaad653-d64f-48fd-8e16-a7bf9b8f1896', // /aeb/fornecedores
  '780db17b-15fe-4ad3-b101-38644ec79cbc', // /aeb/unidades
  '1dc87611-e222-43d5-be99-880be26cf42c', // /aeb/categorias
  'a08e5d8a-9997-43c2-ba51-0b9b80a1d18a', // /reservas/calendario
  '9cfd4619-4970-4e90-8617-6427f210cc12', // /reservas
  '5bce669c-dbc6-4335-b14a-8e4be31c4969', // /recepcao/hospedes
  '1971ff12-625f-427d-ba76-93738d80eaab', // /recepcao/check_in
  '46ae6e7e-2538-42d6-a1d4-38835d543be4', // /comercial/parceiros
  '634ba631-30ae-49bc-b725-f3c66629daff', // /tarifarios
  '9dce8831-c81e-4588-944b-87afd2fbe26f', // /reservas/orcamentos
  'af33ace7-dcf3-461c-b78c-eb19faabb028', // /usuarios
  '7dd65d3a-5295-4f74-83be-2107ae7f397c', // /grupos
  '3c461eda-f4ec-435d-9449-1ac8329e8db8', // /configuracoes/hotel
  'a5e0104f-a293-4739-8b65-5bdbfcda7804', // /regimes_alimentacao
  '03221e6b-b16e-48bc-852c-029eb2b38d4f', // /categorias_quartos
  '2bb9ef56-7983-4f6b-afa9-c363aebf8beb', // /quartos
  'c1f4b7a2-6d3e-4f58-9a0b-2e7d5c81f4a6', // /configuracoes/estacoes
]

export interface SeedHotelResult {
  hotel: { id: string; nome_fantasia: string }
  grupo: { id: string; grupo: string }
  user: { id: string; email: string }
}

export async function seedHotel(client: DB = db): Promise<SeedHotelResult> {
  console.log('[DEV] Semeando hotel padrão e credenciais de acesso...')

  const hotel = await client.hotel.create({
    data: {
      id: DEV_HOTEL_ID,
      nome_hotel: 'Furnaspark Resort',
      razao_social: 'Furnaspark Resort Ltda',
      nome_fantasia: 'Furnaspark Resort',
      cnpj: '00000000000000',
      email_comercial: 'contato@furnaspark.com.br',
      telefone_comercial: '11999999999',
      enderecos: {
        create: {
          logradouro: 'Rua das Flores',
          numero: '100',
          bairro: 'Centro',
          cep: '01310100',
          cidade: 'São Paulo',
          estado: 'SP',
        },
      },
    },
  })

  const grupo = await client.grupo.create({
    data: {
      hotel_id: hotel.id,
      grupo: 'Administrador',
      descricao: 'Acesso total ao sistema',
      status: 'S',
      master: 'S',
      rotas: { create: DEV_ROUTE_IDS.map(rota_id => ({ rota_id })) },
    },
  })

  await client.grupo.createMany({
    data: [
      {
        hotel_id: hotel.id,
        grupo: 'Recepção',
        descricao: 'Atendimento com limite de desconto de 10%',
        status: 'S',
        master: 'N',
        limite_desconto: 10,
        permite_desconto_ilimitado: false,
      },
      {
        hotel_id: hotel.id,
        grupo: 'Comercial',
        descricao: 'Pode conceder desconto ilimitado',
        status: 'S',
        master: 'N',
        limite_desconto: 0,
        permite_desconto_ilimitado: true,
      },
    ],
  })

  const senha = await bcrypt.hash('senha123', 10)

  const user = await client.user.create({
    data: {
      hotel_id: hotel.id,
      nome_completo: 'Douglas Faria',
      email: 'douglas@furnaspark.com.br',
      senha,
      nascimento: new Date('1990-01-01'),
      genero: 'Masculino',
      celular: '11999999999',
      cpf: '00000000000',
      grupos_ids: grupo.id,
    },
  })

  return { hotel, grupo, user }
}

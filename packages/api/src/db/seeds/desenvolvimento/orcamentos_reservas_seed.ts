import { randomBytes } from 'node:crypto'
import { extract_hotel_prefix } from '@/core/utils/hotel_code'
import { type DB, db } from '@/lib/prisma'
import type { SeedAcomodacoesResult } from './acomodacoes_seed'
import type { SeedParceirosResult } from './parceiros_seed'
import type { SeedRegimesResult } from './regimes_seed'

const SEED_YEARS = [2026, 2027]

// Mesmos valores dos tarifários públicos (tarifarios_seed.ts)
const RATES_BY_CATEGORY_INDEX = [
  { weekday: 450, weekend: 650 },
  { weekday: 600, weekend: 850 },
  { weekday: 850, weekend: 1200 },
  { weekday: 1800, weekend: 2500 },
]

const LEADS = [
  {
    nome: 'Mariana Duarte',
    telefone: '11987650001',
    email: 'mariana.duarte@example.com',
  },
  {
    nome: 'Rafael Nogueira',
    telefone: '21987650002',
    email: 'rafael.nogueira@example.com',
  },
  {
    nome: 'Camila Fontes',
    telefone: '31987650003',
    email: 'camila.fontes@example.com',
  },
  {
    nome: 'Bruno Albuquerque',
    telefone: '41987650004',
    email: 'bruno.albuquerque@example.com',
  },
  {
    nome: 'Juliana Prado',
    telefone: '51987650005',
    email: 'juliana.prado@example.com',
  },
  {
    nome: 'Felipe Marques',
    telefone: '61987650006',
    email: 'felipe.marques@example.com',
  },
  {
    nome: 'Patrícia Lacerda',
    telefone: '71987650007',
    email: 'patricia.lacerda@example.com',
  },
  {
    nome: 'Thiago Barreto',
    telefone: '81987650008',
    email: 'thiago.barreto@example.com',
  },
  {
    nome: 'Larissa Teixeira',
    telefone: '85987650009',
    email: 'larissa.teixeira@example.com',
  },
  {
    nome: 'Gustavo Pimentel',
    telefone: '19987650010',
    email: 'gustavo.pimentel@example.com',
  },
  {
    nome: 'Aline Cardoso',
    telefone: '27987650011',
    email: 'aline.cardoso@example.com',
  },
  {
    nome: 'Diego Ramos',
    telefone: '48987650012',
    email: 'diego.ramos@example.com',
  },
]

const NOMES_TITULARES = [
  'Ana Beatriz Souza',
  'Carlos Eduardo Lima',
  'Fernanda Oliveira',
  'Ricardo Almeida',
  'Luciana Martins',
  'Marcelo Ribeiro',
  'Vanessa Carvalho',
  'Paulo Henrique Rocha',
  'Renata Gomes',
  'André Luiz Pereira',
  'Tatiane Moreira',
  'Roberto Cunha',
]

const RESERVA_SLOTS = [
  { dia: 2, noites: 2 },
  { dia: 8, noites: 3 },
  { dia: 14, noites: 4 },
  { dia: 20, noites: 5 },
]

const ORCAMENTO_SLOTS = [
  { dia: 5, noites: 2 },
  { dia: 12, noites: 3 },
  { dia: 19, noites: 2 },
  { dia: 26, noites: 3 },
]

function to_iso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function add_days(date: Date, days: number): Date {
  const next = new Date(date.getTime())
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function is_weekend(date: Date): boolean {
  const day = date.getUTCDay()
  return day === 5 || day === 6
}

function pick<T>(items: T[], index: number): T {
  return items[index % items.length]
}

export async function seedOrcamentosReservas(
  hotel_id: string,
  acomodacoes: SeedAcomodacoesResult,
  regimes: SeedRegimesResult,
  parceiros: SeedParceirosResult,
  client: DB = db
) {
  console.log('[DEV] Semeando orçamentos e reservas (2026 e 2027)...')

  const hotel = await client.hotel.findUniqueOrThrow({
    where: { id: hotel_id },
    select: { nome_fantasia: true, nome_hotel: true },
  })
  const prefix = extract_hotel_prefix(hotel.nome_fantasia || hotel.nome_hotel)

  const categorias = acomodacoes.categorias
  const quartos = await client.quarto.findMany({
    where: { hotel_id },
    orderBy: { identificacao: 'asc' },
  })
  const tarifarios = await client.tarifario.findMany({
    where: { hotel_id, parceiro_id: null },
    select: { id: true, nome: true },
  })

  function tarifario_for(categoria_index: number, date: Date) {
    const nome = `Público - ${categorias[categoria_index].nome} (${
      is_weekend(date) ? 'Fins de semana' : 'Dias de semana'
    })`
    const found = tarifarios.find(t => t.nome === nome)
    return { id: found?.id ?? '', nome }
  }

  function build_stay(categoria_index: number, check_in: Date, noites: number) {
    const rates = RATES_BY_CATEGORY_INDEX[categoria_index]
    let total = 0
    const detalhamento = []
    for (let i = 0; i < noites; i++) {
      const date = add_days(check_in, i)
      const valor = is_weekend(date) ? rates.weekend : rates.weekday
      const tarifario = tarifario_for(categoria_index, date)
      total += valor
      detalhamento.push({
        data: to_iso(date),
        tarifario_id: tarifario.id,
        tarifario_nome: tarifario.nome,
        valor_diaria: valor.toFixed(2),
      })
    }
    return { total: total.toFixed(2), detalhamento }
  }

  const regimes_list = [
    regimes.cafe,
    regimes.meia_pensao,
    regimes.pensao_completa,
    regimes.all_inclusive,
  ]
  const parceiros_list = [
    null,
    parceiros.cvc,
    null,
    parceiros.decolar,
    parceiros.booking,
    null,
    parceiros.petrobras,
    parceiros.vale,
  ]

  const leads: Array<{ id: string }> = []
  for (const lead of LEADS) {
    leads.push(await client.lead.create({ data: { hotel_id, ...lead } }))
  }

  const today = new Date()
  const today_utc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  )

  let reserva_seq = 0
  let orcamento_seq = 0
  let reservas_total = 0
  let orcamentos_total = 0

  async function create_reserva(params: {
    check_in: Date
    noites: number
    status: string
    quarto_index: number
  }) {
    const quarto = pick(quartos, params.quarto_index)
    const categoria_index = categorias.findIndex(
      c => c.id === quarto.categoria_id
    )
    const check_out = add_days(params.check_in, params.noites)
    const stay = build_stay(categoria_index, params.check_in, params.noites)
    const adultos = Math.min(quarto.limite_hospedes, 1 + (reserva_seq % 2))
    const criancas =
      quarto.limite_hospedes > adultos && reserva_seq % 5 === 0 ? 1 : 0
    const titular = pick(NOMES_TITULARES, reserva_seq)
    const concluida = check_out <= today_utc
    reserva_seq++

    const reserva = await client.reserva.create({
      data: {
        hotel_id,
        codigo: `${prefix}-${String(reserva_seq).padStart(6, '0')}`,
        titular_nome: titular,
        titular_telefone: `119${String(80000000 + reserva_seq).padStart(8, '0')}`,
        titular_email: `${titular.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
        quarto_id: quarto.id,
        regime_alimentacao_id: pick(regimes_list, reserva_seq).id,
        parceiro_id: pick(parceiros_list, reserva_seq)?.id ?? null,
        check_in: params.check_in,
        check_out,
        quantidade_adultos: adultos,
        quantidade_criancas: criancas,
        valor_total: stay.total,
        detalhamento_diarias: stay.detalhamento,
        status: params.status,
        token_fnrh: randomBytes(24).toString('base64url'),
        token_fnrh_ativo: !concluida,
        observacoes:
          reserva_seq % 4 === 0 ? 'Chegada prevista após as 18h.' : null,
        created_at: add_days(params.check_in, -21),
        hospedes: {
          create: Array.from({ length: adultos + criancas }, (_, i) => ({
            posicao: i + 1,
            ficha_status: concluida && i === 0 ? 'preenchida' : 'pendente',
            preenchido_por: concluida && i === 0 ? 'cliente' : null,
            preenchido_em: concluida && i === 0 ? params.check_in : null,
            nome_completo: i === 0 ? titular : null,
          })),
        },
      },
    })
    reservas_total++
    return reserva
  }

  async function create_orcamento(params: {
    check_in: Date
    noites: number
    status: string
  }) {
    const categoria_index = orcamento_seq % categorias.length
    const check_out = add_days(params.check_in, params.noites)
    const stay = build_stay(categoria_index, params.check_in, params.noites)
    const lead = pick(leads, orcamento_seq)
    const parceiro = pick(parceiros_list, orcamento_seq + 3)
    orcamento_seq++

    await client.orcamento.create({
      data: {
        hotel_id,
        lead_id: lead.id,
        regime_alimentacao_id: pick(regimes_list, orcamento_seq).id,
        categoria_quarto_id: categorias[categoria_index].id,
        parceiro_id: parceiro?.id ?? null,
        check_in: to_iso(params.check_in),
        check_out: to_iso(check_out),
        quantidade_adultos: 1 + (orcamento_seq % 3),
        quantidade_criancas: orcamento_seq % 4 === 0 ? 1 : 0,
        quantidade_pets: orcamento_seq % 6 === 0 ? 1 : 0,
        valor_total: stay.total,
        detalhamento_noites: stay.detalhamento,
        token_publico: randomBytes(24).toString('base64url'),
        status: params.status,
        observacoes:
          orcamento_seq % 5 === 0 ? 'Cliente pediu berço no quarto.' : null,
        cupom_desconto: orcamento_seq % 7 === 0 ? 'VERAO10' : null,
        created_at: add_days(params.check_in, -30),
      },
    })
    orcamentos_total++
  }

  const reserva_status_passado = [
    'check_out',
    'check_out',
    'check_out',
    'no_show',
    'cancelada',
  ]
  const reserva_status_futuro = [
    'confirmada',
    'a_confirmar',
    'confirmada',
    'cancelada',
  ]
  const orcamento_status_passado = [
    'expirado',
    'aprovado',
    'cancelado',
    'expirado',
  ]
  const orcamento_status_futuro = [
    'pendente',
    'aprovado',
    'pendente',
    'cancelado',
  ]

  for (const year of SEED_YEARS) {
    for (let month = 0; month < 12; month++) {
      for (const slot of RESERVA_SLOTS) {
        const check_in = new Date(Date.UTC(year, month, slot.dia))
        const check_out = add_days(check_in, slot.noites)
        let status: string
        if (check_out <= today_utc) {
          status = pick(reserva_status_passado, reserva_seq)
        } else if (check_in <= today_utc) {
          status = 'check_in'
        } else {
          status = pick(reserva_status_futuro, reserva_seq)
        }
        await create_reserva({
          check_in,
          noites: slot.noites,
          status,
          quarto_index: reserva_seq,
        })
      }

      for (const slot of ORCAMENTO_SLOTS) {
        const check_in = new Date(Date.UTC(year, month, slot.dia))
        const passado = add_days(check_in, slot.noites) <= today_utc
        await create_orcamento({
          check_in,
          noites: slot.noites,
          status: passado
            ? pick(orcamento_status_passado, orcamento_seq)
            : pick(orcamento_status_futuro, orcamento_seq),
        })
      }
    }
  }

  // Hospedagens em andamento hoje (quartos fora da rotação dos slots mensais)
  const em_andamento = [
    { inicio: -1, noites: 3, quarto_index: quartos.length - 1 },
    { inicio: -2, noites: 4, quarto_index: quartos.length - 2 },
    { inicio: 0, noites: 2, quarto_index: quartos.length - 3 },
  ]
  for (const item of em_andamento) {
    const check_in = add_days(today_utc, item.inicio)
    const ocupado = await client.reserva.findFirst({
      where: {
        quarto_id: pick(quartos, item.quarto_index).id,
        check_in: { lt: add_days(check_in, item.noites) },
        check_out: { gt: check_in },
      },
    })
    if (ocupado) continue
    await create_reserva({
      check_in,
      noites: item.noites,
      status: 'check_in',
      quarto_index: item.quarto_index,
    })
  }

  console.log(
    `[DEV] ${orcamentos_total} orçamentos e ${reservas_total} reservas semeados (2026 e 2027).`
  )
}

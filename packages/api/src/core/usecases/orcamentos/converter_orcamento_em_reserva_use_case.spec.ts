import { beforeEach, describe, expect, it } from 'vitest'
import { Orcamento, type OrcamentoProps } from '@/core/entities/orcamento'
import type { Quarto } from '@/core/entities/quarto'
import type { RegimeAlimentacao } from '@/core/entities/regime_alimentacao'
import {
  OrcamentoNaoConversivelError,
  OrcamentoNotFoundError,
  OrcamentoValidationError,
} from '@/core/errors/orcamento_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { InMemoryOrcamentoRepository } from '@/core/repositories/orcamentos/in-memory/in_memory_orcamento_repository'
import { InMemoryParceiroComercialRepository } from '@/core/repositories/parceiros_comerciais/in-memory/in_memory_parceiro_comercial_repository'
import { InMemoryQuartoRepository } from '@/core/repositories/quartos/in-memory/in_memory_quarto_repository'
import { InMemoryRegimeAlimentacaoRepository } from '@/core/repositories/regimes_alimentacao/in-memory/in_memory_regime_alimentacao_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { ConsultarDisponibilidadeUseCase } from '@/core/usecases/reservas/consultar_disponibilidade_use_case'
import { ConverterOrcamentoEmReservaUseCase } from './converter_orcamento_em_reserva_use_case'

const HOJE = '2026-11-24'
const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'
const CATEGORIA = 'cat-luxo'
const CATEGORIA_OUTRA = 'cat-standard'

describe('ConverterOrcamentoEmReservaUseCase', () => {
  let orcamentos_repo: InMemoryOrcamentoRepository
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let quartos_repo: InMemoryQuartoRepository
  let regimes_repo: InMemoryRegimeAlimentacaoRepository
  let parceiros_repo: InMemoryParceiroComercialRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let use_case: ConverterOrcamentoEmReservaUseCase

  let regime: RegimeAlimentacao
  let quarto: Quarto

  beforeEach(async () => {
    orcamentos_repo = new InMemoryOrcamentoRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    quartos_repo = new InMemoryQuartoRepository()
    regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    parceiros_repo = new InMemoryParceiroComercialRepository()
    tarifarios_repo = new InMemoryTarifarioRepository()

    use_case = new ConverterOrcamentoEmReservaUseCase(
      orcamentos_repo,
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      parceiros_repo,
      new ConsultarDisponibilidadeUseCase(
        reservas_repo,
        quartos_repo,
        tarifarios_repo
      ),
      () => HOJE
    )

    regime = await regimes_repo.create({
      hotel_id: HOTEL_A,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    quarto = await criar_quarto(HOTEL_A, '101')
    await tarifarios_repo.create({
      hotel_id: HOTEL_A,
      categoria_quarto_ids: [CATEGORIA],
      regime_alimentacao_id: regime.id,
      nome: 'Tarifa Luxo',
      valor_diaria: '500.00',
      datas: ['2026-12-01', '2026-12-02', '2026-12-03'],
      ativo: true,
    })
  })

  async function criar_quarto(
    hotel_id: string,
    identificacao: string,
    overrides: { categoria_id?: string; limite_hospedes?: number } = {}
  ) {
    return quartos_repo.create({
      hotel_id,
      categoria_id: overrides.categoria_id ?? CATEGORIA,
      identificacao,
      limite_hospedes: overrides.limite_hospedes ?? 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
  }

  async function marcar_inativo(q: Quarto) {
    await quartos_repo.update({
      id: q.id,
      hotel_id: q.hotel_id,
      categoria_id: q.categoria_id,
      identificacao: q.identificacao,
      limite_hospedes: q.limite_hospedes,
      camas: [{ tipo: 'casal', quantidade: 1 }],
      status: 'N',
    })
  }

  function seed_orcamento(
    overrides: Partial<OrcamentoProps> = {},
    hotel_id = HOTEL_A
  ): Orcamento {
    const orcamento = new Orcamento({
      id: `orc-${orcamentos_repo.items.length + 1}`,
      hotel_id,
      lead_id: 'lead-1',
      regime_alimentacao_id: regime.id,
      categoria_quarto_id: CATEGORIA,
      check_in: '2026-12-01',
      check_out: '2026-12-04',
      quantidade_adultos: 2,
      quantidade_criancas: 1,
      quantidade_pets: 0,
      valor_total: '1500',
      detalhamento_noites: [
        {
          data: '2026-12-01',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa Luxo',
          valor_diaria: '500.00',
        },
        {
          data: '2026-12-02',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa Luxo',
          valor_diaria: '500.00',
        },
        {
          data: '2026-12-03',
          tarifario_id: 't1',
          tarifario_nome: 'Tarifa Luxo',
          valor_diaria: '500.00',
        },
      ],
      token_publico: `token-${orcamentos_repo.items.length + 1}`,
      status: 'pendente',
      lead: {
        id: 'lead-1',
        nome: 'Maria Souza',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      },
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    })
    orcamentos_repo.items.push(orcamento)
    return orcamento
  }

  function converter(orcamento: Orcamento, quarto_id = quarto.id) {
    return use_case.execute({
      id: orcamento.id,
      hotel_id: orcamento.hotel_id,
      user_id: 'user-1',
      quarto_id,
    })
  }

  async function expect_sem_efeitos(orcamento: Orcamento) {
    expect(reservas_repo.items).toHaveLength(0)
    const stored = await orcamentos_repo.find_by_id(
      orcamento.id,
      orcamento.hotel_id
    )
    expect(stored?.status).toBe(orcamento.status)
  }

  describe('conversão com sucesso', () => {
    it('converte orçamento pendente em reserva a_confirmar mantendo o preço', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      expect(reserva.status).toBe('a_confirmar')
      expect(reserva.codigo).toBeTruthy()
      expect(reserva.titular_nome).toBe('Maria Souza')
      expect(reserva.titular_telefone).toBe('11999990000')
      expect(reserva.titular_email).toBe('maria@exemplo.com')
      expect(reserva.quarto_id).toBe(quarto.id)
      expect(reserva.regime_alimentacao_id).toBe(regime.id)
      expect(reserva.check_in).toBe('2026-12-01')
      expect(reserva.check_out).toBe('2026-12-04')
      expect(reserva.quantidade_adultos).toBe(2)
      expect(reserva.quantidade_criancas).toBe(1)
      expect(reserva.valor_total).toBe('1500.00')
      expect(reserva.detalhamento_diarias).toEqual(
        orcamento.detalhamento_noites
      )
      expect(reserva.orcamento_id).toBe(orcamento.id)
      expect(reservas_repo.items).toHaveLength(1)
    })

    it('copia o parceiro comercial do orçamento para a reserva', async () => {
      const parceiro = await parceiros_repo.create({
        hotel_id: HOTEL_A,
        tipo_parceiro: 'agencia_viagens',
        tipo_pessoa: 'PJ',
        razao_social: 'CVC Viagens LTDA',
        documento: '11222333000181',
        modelo_tarifario: 'comissionada',
        politica_faturamento: 'faturado',
        status: 'ativo',
      })
      const orcamento = seed_orcamento({ parceiro_id: parceiro.id })

      const reserva = await converter(orcamento)

      expect(reserva.parceiro_comercial_id).toBe(parceiro.id)
    })

    it('converte orçamento aprovado', async () => {
      const orcamento = seed_orcamento({ status: 'aprovado' })

      const reserva = await converter(orcamento)

      expect(reserva.status).toBe('a_confirmar')
      expect(reserva.orcamento_id).toBe(orcamento.id)
    })

    it('cria posições de hóspedes (adultos + crianças) com titular na posição 1', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      const hospedes = await hospedes_repo.find_by_reserva_id(reserva.id)
      expect(hospedes).toHaveLength(3)
      expect(hospedes[0].posicao).toBe(1)
      expect(hospedes[0].nome_completo).toBe('Maria Souza')
      expect(hospedes[0].telefone).toBe('11999990000')
      expect(hospedes[0].email).toBe('maria@exemplo.com')
      expect(hospedes[1].nome_completo).toBeNull()
    })

    it('registra histórico de status null -> a_confirmar com o usuário informado', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      expect(reservas_repo.historico).toHaveLength(1)
      expect(reservas_repo.historico[0]).toMatchObject({
        reserva_id: reserva.id,
        status_anterior: null,
        status_novo: 'a_confirmar',
        user_id: 'user-1',
      })
    })

    it('marca o orçamento como aprovado e vincula a reserva', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_A)
      expect(stored?.status).toBe('aprovado')
      expect(stored?.reserva).toEqual({
        id: reserva.id,
        codigo: reserva.codigo,
      })
    })

    it('acrescenta pets e cupom às observações da reserva', async () => {
      const orcamento = seed_orcamento({
        observacoes: 'Chegada tarde',
        quantidade_pets: 1,
        cupom_desconto: 'PROMO10',
      })

      const reserva = await converter(orcamento)

      expect(reserva.observacoes).toBe('Chegada tarde\nPets: 1\nCupom: PROMO10')
    })

    it('mantém as observações inalteradas sem pets nem cupom', async () => {
      const orcamento = seed_orcamento({ observacoes: 'Chegada tarde' })

      const reserva = await converter(orcamento)

      expect(reserva.observacoes).toBe('Chegada tarde')
    })

    it('usa somente "Pets: 1" quando as observações estão vazias', async () => {
      const orcamento = seed_orcamento({ observacoes: '', quantidade_pets: 1 })

      const reserva = await converter(orcamento)

      expect(reserva.observacoes).toBe('Pets: 1')
    })

    it('permite check-in igual à data de hoje', async () => {
      const orcamento = seed_orcamento({
        check_in: HOJE,
        check_out: '2026-11-26',
        detalhamento_noites: [],
      })

      const reserva = await converter(orcamento)

      expect(reserva.check_in).toBe(HOJE)
    })

    it('grava titular_email null quando o lead não tem e-mail', async () => {
      const orcamento = seed_orcamento({
        lead: {
          id: 'lead-1',
          nome: 'Maria Souza',
          telefone: '11999990000',
          email: '',
        },
      })

      const reserva = await converter(orcamento)

      expect(reserva.titular_email).toBeNull()
    })
  })

  describe('regras de bloqueio', () => {
    it.each([
      'cancelado',
      'expirado',
    ] as const)('rejeita orçamento %s com OrcamentoNaoConversivelError', async status => {
      const orcamento = seed_orcamento({ status })

      await expect(converter(orcamento)).rejects.toThrow(
        OrcamentoNaoConversivelError
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita orçamento já convertido (com reserva vinculada)', async () => {
      const orcamento = seed_orcamento({
        status: 'aprovado',
        reserva: { id: 'reserva-1', codigo: 'RES-0001' },
      })

      await expect(converter(orcamento)).rejects.toThrow(
        OrcamentoNaoConversivelError
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita check-in no passado', async () => {
      const orcamento = seed_orcamento({
        check_in: '2026-11-23',
        check_out: '2026-11-25',
      })

      const promise = converter(orcamento)

      await expect(promise).rejects.toThrow(OrcamentoValidationError)
      await expect(promise).rejects.toThrow(
        'Não é possível converter um orçamento com check-in no passado.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita suíte de outra categoria', async () => {
      const orcamento = seed_orcamento()
      const outra = await criar_quarto(HOTEL_A, '201', {
        categoria_id: CATEGORIA_OUTRA,
      })

      const promise = converter(orcamento, outra.id)

      await expect(promise).rejects.toThrow(ReservaValidationError)
      await expect(promise).rejects.toThrow(
        'A suíte selecionada não pertence à categoria do orçamento.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita suíte inexistente', async () => {
      const orcamento = seed_orcamento()

      await expect(converter(orcamento, 'quarto-inexistente')).rejects.toThrow(
        'Suíte (quarto) não encontrada.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita suíte inativa', async () => {
      const orcamento = seed_orcamento()
      await marcar_inativo(quarto)

      await expect(converter(orcamento)).rejects.toThrow(
        'A suíte selecionada está inativa.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita suíte com capacidade menor que adultos + crianças', async () => {
      const orcamento = seed_orcamento()
      const pequena = await criar_quarto(HOTEL_A, '103', {
        limite_hospedes: 2,
      })

      const promise = converter(orcamento, pequena.id)

      await expect(promise).rejects.toThrow(ReservaValidationError)
      await expect(promise).rejects.toThrow(
        'A quantidade de pessoas excede a capacidade máxima da suíte (2 pessoas).'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita regime de alimentação inativo', async () => {
      const orcamento = seed_orcamento()
      await regimes_repo.update({
        id: regime.id,
        hotel_id: HOTEL_A,
        titulo: regime.titulo,
        cor_pulseira: regime.cor_pulseira,
        ativo: false,
      })

      await expect(converter(orcamento)).rejects.toThrow(
        'O regime de alimentação selecionado está inativo.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita parceiro comercial inativo', async () => {
      const parceiro = await parceiros_repo.create({
        hotel_id: HOTEL_A,
        tipo_parceiro: 'agencia_viagens',
        tipo_pessoa: 'PJ',
        razao_social: 'CVC Viagens LTDA',
        documento: '11222333000181',
        modelo_tarifario: 'comissionada',
        politica_faturamento: 'faturado',
        status: 'inativo',
      })
      const orcamento = seed_orcamento({ parceiro_id: parceiro.id })

      await expect(converter(orcamento)).rejects.toThrow(
        'O parceiro comercial selecionado está inativo.'
      )
      await expect_sem_efeitos(orcamento)
    })

    it('rejeita suíte ocupada com ReservaConflitoError e até 5 alternativas', async () => {
      const orcamento = seed_orcamento()
      for (let i = 2; i <= 8; i++) {
        await criar_quarto(HOTEL_A, `10${i}`)
      }
      await reservas_repo.create({
        hotel_id: HOTEL_A,
        codigo: 'RES-0099',
        titular_nome: 'Outro Hóspede',
        quarto_id: quarto.id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-02',
        check_out: '2026-12-03',
        quantidade_adultos: 1,
        valor_total: '500.00',
        detalhamento_diarias: [],
        token_fnrh: 'tok-ocupada',
      })

      const error = await converter(orcamento).catch((e: unknown) => e)

      expect(error).toBeInstanceOf(ReservaConflitoError)
      const conflito = error as ReservaConflitoError
      expect(conflito.message).toBe(
        'A suíte selecionada já possui reserva no período informado.'
      )
      expect(conflito.alternativas.length).toBeGreaterThan(0)
      expect(conflito.alternativas.length).toBeLessThanOrEqual(5)
      expect(reservas_repo.items).toHaveLength(1)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_A)
      expect(stored?.status).toBe('pendente')
    })

    it('segunda conversão concorrente do mesmo orçamento resulta em OrcamentoNaoConversivelError e uma única reserva', async () => {
      const orcamento = seed_orcamento()
      await reservas_repo.create({
        hotel_id: HOTEL_A,
        codigo: 'RES-0001',
        titular_nome: 'Maria Souza',
        quarto_id: (await criar_quarto(HOTEL_A, '150')).id,
        regime_alimentacao_id: regime.id,
        check_in: '2026-12-01',
        check_out: '2026-12-04',
        quantidade_adultos: 2,
        valor_total: '1500.00',
        detalhamento_diarias: [],
        token_fnrh: 'tok-corrida',
        orcamento_id: orcamento.id,
      })

      await expect(converter(orcamento)).rejects.toThrow(
        OrcamentoNaoConversivelError
      )

      expect(reservas_repo.items).toHaveLength(1)
    })
  })

  describe('isolamento entre hotéis', () => {
    it('hotel B não converte orçamento do hotel A', async () => {
      const orcamento = seed_orcamento({}, HOTEL_A)
      const quarto_b = await criar_quarto(HOTEL_B, '101')

      await expect(
        use_case.execute({
          id: orcamento.id,
          hotel_id: HOTEL_B,
          quarto_id: quarto_b.id,
        })
      ).rejects.toThrow(OrcamentoNotFoundError)

      expect(reservas_repo.items).toHaveLength(0)
      const stored = await orcamentos_repo.find_by_id(orcamento.id, HOTEL_A)
      expect(stored?.status).toBe('pendente')
    })

    it('orçamento do hotel B com suíte do hotel A resulta em suíte não encontrada', async () => {
      const orcamento_b = seed_orcamento({}, HOTEL_B)

      await expect(
        use_case.execute({
          id: orcamento_b.id,
          hotel_id: HOTEL_B,
          quarto_id: quarto.id,
        })
      ).rejects.toThrow('Suíte (quarto) não encontrada.')

      expect(reservas_repo.items).toHaveLength(0)
    })

    it('a reserva criada pertence ao hotel informado', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      expect(reserva.hotel_id).toBe(HOTEL_A)
    })
  })
})

describe('ConverterOrcamentoEmReservaUseCase - descontos (spec 042)', () => {
  let orcamentos_repo: InMemoryOrcamentoRepository
  let reservas_repo: InMemoryReservaRepository
  let use_case: ConverterOrcamentoEmReservaUseCase
  let quarto_id: string
  let regime_id: string

  const night = (data: string, pct: number, net: string) => ({
    data,
    tarifario_id: 't1',
    tarifario_nome: 'Tarifa Luxo',
    valor_diaria: '500.00',
    gross_value: '500.00',
    discount_percentage: pct,
    net_value: net,
  })

  beforeEach(async () => {
    orcamentos_repo = new InMemoryOrcamentoRepository()
    const hospedes_repo = new InMemoryReservaHospedeRepository()
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    const quartos_repo = new InMemoryQuartoRepository()
    const regimes_repo = new InMemoryRegimeAlimentacaoRepository()
    const tarifarios_repo = new InMemoryTarifarioRepository()
    use_case = new ConverterOrcamentoEmReservaUseCase(
      orcamentos_repo,
      reservas_repo,
      hospedes_repo,
      quartos_repo,
      regimes_repo,
      new InMemoryParceiroComercialRepository(),
      new ConsultarDisponibilidadeUseCase(
        reservas_repo,
        quartos_repo,
        tarifarios_repo
      ),
      () => HOJE
    )
    const regime = await regimes_repo.create({
      hotel_id: HOTEL_A,
      titulo: 'Café da Manhã',
      cor_pulseira: '#22c55e',
      ativo: true,
    })
    regime_id = regime.id
    const quarto = await quartos_repo.create({
      hotel_id: HOTEL_A,
      categoria_id: CATEGORIA,
      identificacao: '101',
      limite_hospedes: 4,
      camas: [{ tipo: 'casal', quantidade: 1 }],
    })
    quarto_id = quarto.id
  })

  function seed_quote_with_discount(hotel_id = HOTEL_A) {
    const orcamento = new Orcamento({
      id: `orc-desc-${orcamentos_repo.items.length + 1}`,
      hotel_id,
      lead_id: 'lead-1',
      regime_alimentacao_id: regime_id,
      categoria_quarto_id: CATEGORIA,
      check_in: '2026-12-01',
      check_out: '2026-12-03',
      quantidade_adultos: 2,
      quantidade_criancas: 0,
      quantidade_pets: 0,
      gross_total: '1000.00',
      discount_type: 'percentual',
      discount_value: 20,
      discount_total: '200.00',
      valor_total: '800.00',
      detalhamento_noites: [
        night('2026-12-01', 20, '400.00'),
        night('2026-12-02', 20, '400.00'),
      ],
      discount_authorized_by_id: 'master-1',
      token_publico: `token-desc-${orcamentos_repo.items.length + 1}`,
      status: 'aprovado',
      lead: {
        id: 'lead-1',
        nome: 'Maria Souza',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      },
      created_at: new Date(),
      updated_at: new Date(),
    })
    orcamentos_repo.items.push(orcamento)
    return orcamento
  }

  it('copies the quote discounts and the net total to the reservation', async () => {
    const orcamento = seed_quote_with_discount()

    const reserva = await use_case.execute({
      id: orcamento.id,
      hotel_id: HOTEL_A,
      user_id: 'user-sem-privilegio',
      quarto_id,
    })

    expect(reserva.gross_total).toBe('1000.00')
    expect(reserva.discount_total).toBe('200.00')
    expect(reserva.valor_total).toBe('800.00')
    expect(reserva.discount_type).toBe('percentual')
    expect(Number(reserva.discount_value)).toBe(20)
    expect(reserva.detalhamento_diarias.map(n => n.net_value)).toEqual([
      '400.00',
      '400.00',
    ])
    expect(
      reserva.detalhamento_diarias.map(n => Number(n.discount_percentage))
    ).toEqual([20, 20])
  })

  it('does not require a new discount authorization and keeps the original authorizer', async () => {
    const orcamento = seed_quote_with_discount()

    const reserva = await use_case.execute({
      id: orcamento.id,
      hotel_id: HOTEL_A,
      user_id: 'user-sem-privilegio',
      quarto_id,
    })

    expect(reserva.discount_authorized_by_id).toBe('master-1')
  })

  it('does not convert the discounted quote of hotel A from hotel B (tenant isolation)', async () => {
    const orcamento = seed_quote_with_discount()

    await expect(
      use_case.execute({
        id: orcamento.id,
        hotel_id: HOTEL_B,
        user_id: 'user-b',
        quarto_id,
      })
    ).rejects.toThrow(OrcamentoNotFoundError)
    expect(reservas_repo.items).toHaveLength(0)
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { Orcamento, type OrcamentoProps } from '@/core/entities/orcamento'
import type { Quarto } from '@/core/entities/quarto'
import type { RegimeAlimentacao } from '@/core/entities/regime_alimentacao'
import {
  GuestNotFoundError,
  GuestValidationError,
} from '@/core/errors/guest_errors'
import {
  OrcamentoNaoConversivelError,
  OrcamentoNotFoundError,
  OrcamentoValidationError,
} from '@/core/errors/orcamento_errors'
import {
  ReservaConflitoError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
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
  let guests_repo: InMemoryGuestRepository
  let guest_addresses: InMemoryGuestAddressRepository
  let quartos_repo: InMemoryQuartoRepository
  let regimes_repo: InMemoryRegimeAlimentacaoRepository
  let parceiros_repo: InMemoryParceiroComercialRepository
  let tarifarios_repo: InMemoryTarifarioRepository
  let use_case: ConverterOrcamentoEmReservaUseCase

  let regime: RegimeAlimentacao
  let quarto: Quarto

  beforeEach(async () => {
    orcamentos_repo = new InMemoryOrcamentoRepository()
    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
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
      () => HOJE,
      guests_repo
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

    it('devolve adultos + crianças posições com o titular (lead) na posição 1', async () => {
      const orcamento = seed_orcamento()

      const reserva = await converter(orcamento)

      const positions = reserva.guest_positions
      expect(positions).toHaveLength(3)
      expect(positions[0].posicao).toBe(1)
      expect(positions[0].nome_completo).toBe('Maria Souza')
      expect(positions[0].telefone).toBe('11999990000')
      expect(positions[0].email).toBe('maria@exemplo.com')
      expect(positions[1].id).toBeNull()
      expect(positions[1].nome_completo).toBeNull()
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

  describe('titular (posição 1) vinculado ao cadastro (Rev. 1, RF18-RF20, CA15-CA17)', () => {
    async function seed_complete_guest(
      hotel_id = HOTEL_A,
      contact: { telefone?: string; email?: string } = {}
    ) {
      const guest = await guests_repo.create(hotel_id, {
        nome_completo: 'Maria Souza Cadastro',
        tipo_documento: 'cpf',
        numero_documento: '52998224725',
        data_nascimento: '1990-05-20',
        nacionalidade: 'Brasileira',
        sexo: 'F',
        profissao: 'Engenheira',
        telefone: contact.telefone ?? '11888887777',
        email: contact.email ?? 'cadastro@exemplo.com',
      })
      await guest_addresses.create(hotel_id, guest.id, {
        logradouro: 'Rua das Flores',
        numero_endereco: '10',
        complemento: null,
        bairro: 'Centro',
        cidade: 'São Paulo',
        estado: 'SP',
        cep: '01001000',
        pais_residencia: 'Brasil',
        estrangeiro: false,
        cmun: '3550308',
      })
      return guest
    }

    function seed_incomplete_guest(
      contact: { telefone?: string | null; email?: string | null },
      hotel_id = HOTEL_A,
      nome_completo = 'Cadastro Incompleto'
    ) {
      return guests_repo.create(hotel_id, {
        nome_completo,
        telefone: contact.telefone ?? null,
        email: contact.email ?? null,
      })
    }

    async function guests_of(hotel_id: string) {
      const { data } = await guests_repo.list(hotel_id, {
        pagina: 1,
        limite: 50,
      })
      return data
    }

    async function titular_of(reserva_id: string) {
      const rows = await hospedes_repo.find_by_reserva_id(HOTEL_A, reserva_id)
      return rows.find(r => r.posicao === 1)
    }

    it('links the quote guest (complete) as preenchida by sistema at updated_at (CA15)', async () => {
      const guest = await seed_complete_guest()
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const reserva = await converter(orcamento)

      const titular = await titular_of(reserva.id)
      expect(titular?.hospede_id).toBe(guest.id)
      expect(titular?.ficha_status).toBe('preenchida')
      expect(titular?.preenchido_por).toBe('sistema')
      expect(titular?.preenchido_em?.toISOString()).toBe(
        new Date(guest.updated_at).toISOString()
      )
    })

    it('links the quote guest (incomplete) as pendente, still sistema at updated_at (CA15, Rev. 2)', async () => {
      const guest = await seed_incomplete_guest({ telefone: '11888887777' })
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const reserva = await converter(orcamento)

      const titular = await titular_of(reserva.id)
      expect(titular?.hospede_id).toBe(guest.id)
      expect(titular?.ficha_status).toBe('pendente')
      expect(titular?.preenchido_por).toBe('sistema')
      expect(titular?.preenchido_em?.toISOString()).toBe(
        new Date(guest.updated_at).toISOString()
      )
    })

    it('stores only position 1 and returns positions 2..N virtual (CA15, RF20)', async () => {
      const guest = await seed_complete_guest()
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const reserva = await converter(orcamento)

      expect(
        hospedes_repo.items
          .filter(r => r.reserva_id === reserva.id)
          .map(r => r.posicao)
      ).toEqual([1])
      expect(reserva.guest_positions.map(p => p.id === null)).toEqual([
        false,
        true,
        true,
      ])
    })

    it('reads position 1 personal data from the guest record and never changes it', async () => {
      const guest = await seed_complete_guest()
      const orcamento = seed_orcamento({ hospede_id: guest.id })

      const reserva = await converter(orcamento)

      expect(await titular_of(reserva.id)).toMatchObject({
        nome_completo: 'Maria Souza Cadastro',
        numero_documento: '52998224725',
      })
      expect(await guests_repo.find_by_id(HOTEL_A, guest.id)).toMatchObject({
        nome_completo: 'Maria Souza Cadastro',
        telefone: '11888887777',
        updated_at: guest.updated_at,
      })
      expect(reserva.titular_nome).toBe('Maria Souza')
    })

    it('without hospede_id links the single guest with the lead phone, unchanged (CA16)', async () => {
      const guest = await seed_incomplete_guest({ telefone: '11999990000' })

      const reserva = await converter(seed_orcamento())

      const titular = await titular_of(reserva.id)
      expect(titular?.hospede_id).toBe(guest.id)
      expect(titular?.preenchido_por).toBe('sistema')
      expect(await guests_of(HOTEL_A)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL_A, guest.id)).toMatchObject({
        nome_completo: 'Cadastro Incompleto',
        email: null,
      })
    })

    it('without a phone match links the single guest with the lead e-mail (CA16)', async () => {
      const guest = await seed_incomplete_guest({ email: 'MARIA@exemplo.com' })

      const reserva = await converter(seed_orcamento())

      expect((await titular_of(reserva.id))?.hospede_id).toBe(guest.id)
    })

    it('skips an ambiguous phone and links by e-mail (CA16)', async () => {
      await seed_incomplete_guest({ telefone: '11999990000' }, HOTEL_A, 'Um')
      await seed_incomplete_guest({ telefone: '11999990000' }, HOTEL_A, 'Dois')
      const by_email = await seed_incomplete_guest(
        { email: 'maria@exemplo.com' },
        HOTEL_A,
        'Pelo Email'
      )

      const reserva = await converter(seed_orcamento())

      expect((await titular_of(reserva.id))?.hospede_id).toBe(by_email.id)
    })

    it('creates a guest from the lead when nothing matches: pendente, preenchido_por null (CA16)', async () => {
      const reserva = await converter(seed_orcamento())

      const [created] = await guests_of(HOTEL_A)
      expect(created).toMatchObject({
        nome_completo: 'Maria Souza',
        telefone: '11999990000',
        email: 'maria@exemplo.com',
      })
      const titular = await titular_of(reserva.id)
      expect(titular?.hospede_id).toBe(created.id)
      expect(titular?.ficha_status).toBe('pendente')
      expect(titular?.preenchido_por).toBeNull()
      expect(titular?.preenchido_em).toBeNull()
    })

    it('creates a new guest when phone and e-mail are both ambiguous (CA16)', async () => {
      for (const nome of ['Um', 'Dois']) {
        await seed_incomplete_guest(
          { telefone: '11999990000', email: 'maria@exemplo.com' },
          HOTEL_A,
          nome
        )
      }

      const reserva = await converter(seed_orcamento())

      const created = (await guests_of(HOTEL_A)).find(
        g => g.nome_completo === 'Maria Souza'
      )
      expect(created).toBeDefined()
      expect((await titular_of(reserva.id))?.hospede_id).toBe(created?.id)
    })

    it('never links a guest of another hotel with the lead contact: creates one in hotel A (CA17)', async () => {
      const other = await seed_incomplete_guest(
        { telefone: '11999990000', email: 'maria@exemplo.com' },
        HOTEL_B,
        'Outro Hotel'
      )

      const reserva = await converter(seed_orcamento())

      const titular = await titular_of(reserva.id)
      expect(titular?.hospede_id).not.toBe(other.id)
      const [created] = await guests_of(HOTEL_A)
      expect(titular?.hospede_id).toBe(created.id)
    })

    it('throws GuestNotFoundError for a quote guest of another hotel and creates nothing (RNF01)', async () => {
      const other = await seed_complete_guest(HOTEL_B)
      const orcamento = seed_orcamento({ hospede_id: other.id })

      await expect(converter(orcamento)).rejects.toThrow(GuestNotFoundError)
      await expect_sem_efeitos(orcamento)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL_A)).toHaveLength(0)
    })

    it('rejects a lead phone invalid for the guest record with GuestValidationError and creates nothing (RF18)', async () => {
      const orcamento = seed_orcamento({
        lead: {
          id: 'lead-1',
          nome: 'Maria Souza',
          telefone: '12345',
          email: 'maria@exemplo.com',
        },
      })

      await expect(converter(orcamento)).rejects.toThrow(GuestValidationError)
      await expect_sem_efeitos(orcamento)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL_A)).toHaveLength(0)
    })

    it('scopes the pivot row to the quote hotel (RF26)', async () => {
      const reserva = await converter(seed_orcamento())

      expect(hospedes_repo.items[0]).toMatchObject({
        hotel_id: HOTEL_A,
        reserva_id: reserva.id,
        posicao: 1,
      })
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
    const guests_repo = new InMemoryGuestRepository()
    const hospedes_repo = new InMemoryReservaHospedeRepository(
      undefined,
      guests_repo
    )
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
      () => HOJE,
      guests_repo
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

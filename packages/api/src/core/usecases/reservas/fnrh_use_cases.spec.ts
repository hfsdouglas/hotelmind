import type { ReservaStatus, SaveFichaPayload } from '@hotelmind/contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Hotel } from '@/core/entities/hotel'
import { HotelTema } from '@/core/entities/hotel_tema'
import { GuestDocumentConflictError } from '@/core/errors/guest_errors'
import {
  FnrhLinkInvalidoError,
  ReservaHospedeDuplicadoError,
  ReservaNotFoundError,
  ReservaValidationError,
} from '@/core/errors/reserva_errors'
import { InMemoryGuestAddressRepository } from '@/core/repositories/guest_addresses/in-memory/in_memory_guest_address_repository'
import { InMemoryGuestRepository } from '@/core/repositories/guests/in-memory/in_memory_guest_repository'
import { InMemoryHotelRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_repository'
import { InMemoryHotelTemaRepository } from '@/core/repositories/hotels/in-memory/in_memory_hotel_tema_repository'
import {
  InMemoryReservaHospedeRepository,
  InMemoryReservaRepository,
} from '@/core/repositories/reservas/in-memory/in_memory_reserva_repository'
import { FichaGuestService } from '@/core/services/ficha_guest_service'
import { BuscarFnrhPublicaUseCase } from './buscar_fnrh_publica_use_case'
import { EnviarFnrhUseCase } from './enviar_fnrh_use_case'
import { GerenciarLinkFnrhUseCase } from './gerenciar_link_fnrh_use_case'
import { SalvarFichaPublicaUseCase } from './salvar_ficha_publica_use_case'

const HOTEL_A = 'hotel-a'
const HOTEL_B = 'hotel-b'

/** Complete FNRH ficha (Rev. 2: no `concluir`; every save validates). */
const FICHA_COMPLETA: SaveFichaPayload = {
  nome_completo: 'Marcos Braz',
  nacionalidade: 'Brasileira',
  data_nascimento: '1985-05-20',
  sexo: 'Masculino',
  profissao: 'Engenheiro',
  tipo_documento: 'rg',
  numero_documento: '12345678',
  logradouro: 'Av Paulista',
  cidade: 'São Paulo',
  estado: 'SP',
  telefone: '11999998888',
  motivo_viagem: 'Lazer',
  meio_transporte: 'Avião',
}

/** Second complete ficha with another document (another guest). */
const FICHA_COMPLETA_2: SaveFichaPayload = {
  ...FICHA_COMPLETA,
  nome_completo: 'Ana Braz',
  numero_documento: '87654321',
  telefone: '11988887777',
}

describe('FNRH: link público e fichas', () => {
  let reservas_repo: InMemoryReservaRepository
  let hospedes_repo: InMemoryReservaHospedeRepository
  let hotels_repo: InMemoryHotelRepository
  let guests_repo: InMemoryGuestRepository
  let guest_addresses: InMemoryGuestAddressRepository

  let buscar: BuscarFnrhPublicaUseCase
  let enviar: EnviarFnrhUseCase
  let link: GerenciarLinkFnrhUseCase
  let salvar: SalvarFichaPublicaUseCase

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-02T12:00:00.000Z'))

    guests_repo = new InMemoryGuestRepository()
    guest_addresses = new InMemoryGuestAddressRepository()
    hospedes_repo = new InMemoryReservaHospedeRepository(
      guest_addresses,
      guests_repo
    )
    reservas_repo = new InMemoryReservaRepository(hospedes_repo)
    hotels_repo = new InMemoryHotelRepository()

    buscar = new BuscarFnrhPublicaUseCase(reservas_repo, hotels_repo)
    enviar = new EnviarFnrhUseCase(reservas_repo, hospedes_repo)
    link = new GerenciarLinkFnrhUseCase(reservas_repo)
    salvar = new SalvarFichaPublicaUseCase(
      reservas_repo,
      hospedes_repo,
      new FichaGuestService(guests_repo, guest_addresses)
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function seed_reserva(
    overrides: Partial<{
      hotel_id: string
      token: string
      status: ReservaStatus
      check_out: string
      ativo: boolean
      adultos: number
    }> = {}
  ) {
    const hotel_id = overrides.hotel_id ?? HOTEL_A
    const reserva = await reservas_repo.create({
      hotel_id,
      codigo: `RES-${reservas_repo.items.length + 1}`,
      titular_nome: 'Marcos Titular',
      titular_telefone: '11900000000',
      titular_email: 'titular.privado@exemplo.com',
      quarto_id: 'quarto-1',
      regime_alimentacao_id: 'regime-1',
      check_in: '2026-11-20',
      check_out: overrides.check_out ?? '2026-12-05',
      quantidade_adultos: overrides.adultos ?? 2,
      valor_total: '800.00',
      detalhamento_diarias: [],
      token_fnrh: overrides.token ?? `token-${reservas_repo.items.length + 1}`,
      token_fnrh_ativo: overrides.ativo ?? true,
      status: overrides.status ?? 'confirmada',
      observacoes: 'OBSERVACAO INTERNA',
    })
    // Rev. 1: no pivot rows; every position starts virtual (pendente).
    return reserva
  }

  /** Creates a guest in the reservation hotel and links it to a position. */
  async function link_guest(
    reserva: { id: string; hotel_id: string },
    posicao: number,
    data: {
      nome_completo: string
      tipo_documento?: 'cpf' | 'rg' | 'passaporte' | 'outro'
      numero_documento?: string
    },
    ficha_status: 'pendente' | 'preenchida' = 'pendente'
  ) {
    const guest = await guests_repo.create(reserva.hotel_id, data)
    await hospedes_repo.create({
      hotel_id: reserva.hotel_id,
      reserva_id: reserva.id,
      hospede_id: guest.id,
      posicao,
      ficha_status,
      preenchido_por: null,
      preenchido_em: null,
    })
    return guest
  }

  async function guests_of(hotel_id: string) {
    const { data } = await guests_repo.list(hotel_id, {
      pagina: 1,
      limite: 50,
    })
    return data
  }

  describe('BuscarFnrhPublicaUseCase', () => {
    it('retorna a visão pública da reserva com o nome do hotel', async () => {
      hotels_repo.seed(
        new Hotel({
          id: HOTEL_A,
          nome_hotel: 'Aurora',
          nome_fantasia: 'Hotel Aurora',
          razao_social: 'Aurora LTDA',
          cnpj: '11222333000181',
          email_comercial: 'a@a.com',
          telefone_comercial: '1133334444',
        })
      )
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar.execute('tk-1')

      expect(view).toMatchObject({
        hotel_nome: 'Hotel Aurora',
        titular_nome: 'Marcos Titular',
        check_in: '2026-11-20',
        check_out: '2026-12-05',
        total_hospedes: 2,
        fnrh_enviada_em: null,
      })
      expect(view.hospedes.map(h => h.posicao)).toEqual([1, 2])
    })

    it('devolve total_hospedes posições, com id null nas vazias (Rev. 1, CA22)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1', adultos: 3 })
      await link_guest(reserva, 2, { nome_completo: 'Hóspede Dois' })

      const view = await buscar.execute('tk-1')

      expect(view.hospedes.map(h => [h.posicao, h.id === null])).toEqual([
        [1, true],
        [2, false],
        [3, true],
      ])
      expect(view.hospedes[1].nome_completo).toBe('Hóspede Dois')
      expect(view.hospedes[0].ficha_status).toBe('pendente')
    })

    it('usa o nome "Hotel" quando o hotel não é encontrado', async () => {
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar.execute('tk-1')

      expect(view.hotel_nome).toBe('Hotel')
    })

    it('não vaza dados internos da reserva', async () => {
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar.execute('tk-1')
      const serialized = JSON.stringify(view)

      expect(view).not.toHaveProperty('id')
      expect(view).not.toHaveProperty('hotel_id')
      expect(view).not.toHaveProperty('codigo')
      expect(view).not.toHaveProperty('valor_total')
      expect(view).not.toHaveProperty('token_fnrh')
      expect(view).not.toHaveProperty('observacoes')
      expect(serialized).not.toContain('titular.privado@exemplo.com')
      expect(serialized).not.toContain('OBSERVACAO INTERNA')
      expect(serialized).not.toContain('800.00')
    })

    it('rejeita token inexistente', async () => {
      await seed_reserva({ token: 'tk-1' })

      await expect(buscar.execute('tk-errado')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
    })

    it('rejeita link desativado', async () => {
      await seed_reserva({ token: 'tk-1', ativo: false })

      await expect(buscar.execute('tk-1')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
    })

    it.each([
      'check_out',
      'cancelada',
      'no_show',
    ] as ReservaStatus[])('rejeita link de reserva com status %s', async status => {
      await seed_reserva({ token: 'tk-1', status })

      await expect(buscar.execute('tk-1')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
    })

    it('rejeita link após a data de check-out', async () => {
      await seed_reserva({ token: 'tk-1', check_out: '2026-12-01' })

      await expect(buscar.execute('tk-1')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
    })

    it('aceita link no próprio dia do check-out', async () => {
      await seed_reserva({ token: 'tk-1', check_out: '2026-12-02' })

      await expect(buscar.execute('tk-1')).resolves.toBeDefined()
    })

    it('isolamento: cada token expõe apenas o hotel da sua reserva', async () => {
      hotels_repo.seed(
        new Hotel({
          id: HOTEL_A,
          nome_hotel: 'A',
          nome_fantasia: 'Hotel A',
          razao_social: 'A LTDA',
          cnpj: '11222333000181',
          email_comercial: 'a@a.com',
          telefone_comercial: '1133334444',
        })
      )
      hotels_repo.seed(
        new Hotel({
          id: HOTEL_B,
          nome_hotel: 'B',
          nome_fantasia: 'Hotel B',
          razao_social: 'B LTDA',
          cnpj: '11222333000182',
          email_comercial: 'b@b.com',
          telefone_comercial: '1133335555',
        })
      )
      await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })
      const reserva_b = await seed_reserva({ hotel_id: HOTEL_B, token: 'tk-b' })
      await reservas_repo.update(reserva_b.id, HOTEL_B, {
        titular_nome: 'Titular B',
      })

      const view_a = await buscar.execute('tk-a')
      const view_b = await buscar.execute('tk-b')

      expect(view_a.hotel_nome).toBe('Hotel A')
      expect(view_a.titular_nome).toBe('Marcos Titular')
      expect(view_b.hotel_nome).toBe('Hotel B')
      expect(view_b.titular_nome).toBe('Titular B')
    })
  })

  describe('BuscarFnrhPublicaUseCase: tema do hotel', () => {
    const LOGO = 'data:image/png;base64,iVBORw0KGgo='
    const CAMPOS_TEMA_PUBLICO = [
      'cor_destaque',
      'cor_fundo',
      'cor_primaria',
      'cor_secundaria',
      'cor_superficie',
      'cor_texto_principal',
      'cor_texto_secundario',
      'logo_principal',
    ]
    let temas_repo: InMemoryHotelTemaRepository
    let buscar_com_tema: BuscarFnrhPublicaUseCase

    function make_tema(
      hotel_id: string,
      overrides: Partial<ConstructorParameters<typeof HotelTema>[0]> = {}
    ) {
      return new HotelTema({
        id: `tema-${hotel_id}`,
        hotel_id,
        logo_principal: LOGO,
        logo_escuro: 'data:image/png;base64,ESCURO',
        favicon: 'data:image/png;base64,FAVICON',
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fdf4ff',
        cor_superficie: '#faf5ff',
        cor_texto_principal: '#1e1b4b',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
        ...overrides,
      })
    }

    beforeEach(() => {
      temas_repo = new InMemoryHotelTemaRepository()
      buscar_com_tema = new BuscarFnrhPublicaUseCase(
        reservas_repo,
        hotels_repo,
        temas_repo
      )
    })

    it('expõe somente os 8 campos públicos do tema do hotel', async () => {
      await temas_repo.save(make_tema(HOTEL_A))
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar_com_tema.execute('tk-1')

      expect(view.tema).toEqual({
        logo_principal: LOGO,
        cor_primaria: '#7c3aed',
        cor_secundaria: '#64748b',
        cor_fundo: '#fdf4ff',
        cor_superficie: '#faf5ff',
        cor_texto_principal: '#1e1b4b',
        cor_texto_secundario: '#475569',
        cor_destaque: '#f59e0b',
      })
      expect(Object.keys(view.tema ?? {}).sort()).toEqual(CAMPOS_TEMA_PUBLICO)
      for (const chave of [
        'id',
        'hotel_id',
        'created_at',
        'updated_at',
        'logo_escuro',
        'favicon',
      ]) {
        expect(view.tema).not.toHaveProperty(chave)
      }
    })

    it('retorna tema null quando o hotel não tem tema, mantendo os demais campos', async () => {
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar_com_tema.execute('tk-1')

      expect(view.tema).toBeNull()
      expect(view).toMatchObject({
        hotel_nome: 'Hotel',
        titular_nome: 'Marcos Titular',
        check_in: '2026-11-20',
        check_out: '2026-12-05',
        total_hospedes: 2,
        fnrh_enviada_em: null,
      })
    })

    it('converte logo em branco para null', async () => {
      await temas_repo.save(make_tema(HOTEL_A, { logo_principal: '   ' }))
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar_com_tema.execute('tk-1')

      expect(view.tema?.logo_principal).toBeNull()
    })

    it('apara espaços do logo', async () => {
      await temas_repo.save(
        make_tema(HOTEL_A, { logo_principal: `  ${LOGO}  ` })
      )
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar_com_tema.execute('tk-1')

      expect(view.tema?.logo_principal).toBe(LOGO)
    })

    it('retorna tema null quando o caso de uso não recebe o repositório de temas', async () => {
      await seed_reserva({ token: 'tk-1' })

      const view = await buscar.execute('tk-1')

      expect(view.tema).toBeNull()
    })

    it('isola o tema por hotel: cada token recebe somente o tema do seu hotel', async () => {
      await temas_repo.save(make_tema(HOTEL_A))
      await temas_repo.save(
        make_tema(HOTEL_B, { cor_primaria: '#16a34a', logo_principal: null })
      )
      await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })
      await seed_reserva({ hotel_id: HOTEL_B, token: 'tk-b' })

      const view_a = await buscar_com_tema.execute('tk-a')
      const view_b = await buscar_com_tema.execute('tk-b')

      expect(view_a.tema?.cor_primaria).toBe('#7c3aed')
      expect(view_a.tema?.logo_principal).toBe(LOGO)
      expect(view_b.tema?.cor_primaria).toBe('#16a34a')
      expect(view_b.tema?.logo_principal).toBeNull()
    })

    it('não expõe tema de outro hotel quando só outro hotel tem tema', async () => {
      await temas_repo.save(make_tema(HOTEL_B))
      await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })

      const view = await buscar_com_tema.execute('tk-a')

      expect(view.tema).toBeNull()
    })

    it.each([
      ['inexistente', {}, 'tk-inexistente'],
      ['inativo', { ativo: false }, 'tk-x'],
      ['expirado', { check_out: '2026-12-01' }, 'tk-x'],
    ])('rejeita token %s sem consultar o tema', async (_nome, overrides, token) => {
      await temas_repo.save(make_tema(HOTEL_A))
      await seed_reserva({ token: 'tk-x', ...overrides })
      const spy = vi.spyOn(temas_repo, 'find_by_hotel_id')

      await expect(buscar_com_tema.execute(token)).rejects.toBeInstanceOf(
        FnrhLinkInvalidoError
      )
      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('SalvarFichaPublicaUseCase (Rev. 1/Rev. 2)', () => {
    it('posição vazia: cria o hóspede, grava o endereço e a linha da pivô como preenchida por cliente (CA19)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })

      const ficha = await salvar.execute({
        token: 'tk-1',
        posicao: 2,
        dados: FICHA_COMPLETA,
      })

      const [guest] = await guests_of(HOTEL_A)
      expect(guest).toMatchObject({
        nome_completo: 'Marcos Braz',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })
      expect(
        await guest_addresses.find_by_guest_id(HOTEL_A, guest.id)
      ).toMatchObject({ logradouro: 'Av Paulista', cidade: 'São Paulo' })
      expect(ficha).toMatchObject({
        hospede_id: guest.id,
        posicao: 2,
        ficha_status: 'preenchida',
        preenchido_por: 'cliente',
      })
      expect(ficha.preenchido_em?.toISOString()).toBe(
        '2026-12-02T12:00:00.000Z'
      )
      expect(hospedes_repo.items).toHaveLength(1)
      expect(hospedes_repo.items[0]).toMatchObject({
        hotel_id: HOTEL_A,
        reserva_id: reserva.id,
        posicao: 2,
        motivo_viagem: 'Lazer',
        meio_transporte: 'Avião',
      })
    })

    it('posição vazia: vincula e atualiza o hóspede do hotel com o mesmo documento (CA19)', async () => {
      await seed_reserva({ token: 'tk-1' })
      const existente = await guests_repo.create(HOTEL_A, {
        nome_completo: 'Marcos Antigo',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const ficha = await salvar.execute({
        token: 'tk-1',
        posicao: 1,
        dados: FICHA_COMPLETA,
      })

      expect(ficha.hospede_id).toBe(existente.id)
      expect(await guests_of(HOTEL_A)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL_A, existente.id)).toMatchObject(
        { nome_completo: 'Marcos Braz', profissao: 'Engenheiro' }
      )
    })

    it('isolamento: não vincula nem altera hóspede de outro hotel com o mesmo documento', async () => {
      await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })
      const de_b = await guests_repo.create(HOTEL_B, {
        nome_completo: 'Hóspede B',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      const ficha = await salvar.execute({
        token: 'tk-a',
        posicao: 1,
        dados: FICHA_COMPLETA,
      })

      expect(ficha.hospede_id).not.toBe(de_b.id)
      expect(await guests_of(HOTEL_A)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL_B, de_b.id)).toMatchObject({
        nome_completo: 'Hóspede B',
      })
      expect(
        await guest_addresses.find_by_guest_id(HOTEL_B, de_b.id)
      ).toBeNull()
    })

    it('posição vinculada: atualiza o cadastro e grava na pivô só os dados da estadia e o status (CA20)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      const guest = await link_guest(reserva, 1, {
        nome_completo: 'Marcos Antigo',
      })
      const row_id = hospedes_repo.items[0].id

      const ficha = await salvar.execute({
        token: 'tk-1',
        posicao: 1,
        dados: FICHA_COMPLETA,
      })

      expect(ficha.id).toBe(row_id)
      expect(ficha.hospede_id).toBe(guest.id)
      expect(await guests_of(HOTEL_A)).toHaveLength(1)
      expect(await guests_repo.find_by_id(HOTEL_A, guest.id)).toMatchObject({
        nome_completo: 'Marcos Braz',
        numero_documento: '12345678',
      })
      expect(hospedes_repo.items[0]).toMatchObject({
        hospede_id: guest.id,
        ficha_status: 'preenchida',
        preenchido_por: 'cliente',
        motivo_viagem: 'Lazer',
        meio_transporte: 'Avião',
      })
      expect(hospedes_repo.items[0]).not.toHaveProperty('nome_completo')
    })

    it('ficha incompleta em posição vazia → ReservaValidationError e nada é gravado (CA27)', async () => {
      await seed_reserva({ token: 'tk-1' })

      await expect(
        salvar.execute({
          token: 'tk-1',
          posicao: 1,
          dados: { nome_completo: 'Marcos Braz' },
        })
      ).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL_A)).toHaveLength(0)
      expect(guest_addresses.items).toHaveLength(0)
    })

    it('ficha incompleta em posição vinculada → ReservaValidationError sem alterar cadastro nem pivô (CA27)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      const guest = await link_guest(reserva, 1, {
        nome_completo: 'Marcos Antigo',
      })

      await expect(
        salvar.execute({
          token: 'tk-1',
          posicao: 1,
          dados: { nome_completo: 'Outro Nome' },
        })
      ).rejects.toThrow(ReservaValidationError)
      expect(await guests_repo.find_by_id(HOTEL_A, guest.id)).toMatchObject({
        nome_completo: 'Marcos Antigo',
      })
      expect(hospedes_repo.items[0].ficha_status).toBe('pendente')
      expect(hospedes_repo.items[0].preenchido_por).toBeNull()
    })

    it('sem nome_completo em posição vazia → ReservaValidationError (CA19)', async () => {
      await seed_reserva({ token: 'tk-1' })
      const { nome_completo: _omit, ...sem_nome } = FICHA_COMPLETA

      await expect(
        salvar.execute({ token: 'tk-1', posicao: 1, dados: sem_nome })
      ).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items).toHaveLength(0)
    })

    it.each([
      ['true', true],
      ['false', false],
    ])('aceita e ignora concluir=%s: ficha completa sempre fica preenchida (CA27)', async (_case, concluir) => {
      await seed_reserva({ token: 'tk-1' })

      const ficha = await salvar.execute({
        token: 'tk-1',
        posicao: 1,
        dados: { ...FICHA_COMPLETA, concluir } as SaveFichaPayload,
      })

      expect(ficha.ficha_status).toBe('preenchida')
    })

    it('rejeita com ReservaHospedeDuplicadoError o hóspede que já está em outra posição (CA21)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      await link_guest(reserva, 1, {
        nome_completo: 'Marcos Braz',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      await expect(
        salvar.execute({ token: 'tk-1', posicao: 2, dados: FICHA_COMPLETA })
      ).rejects.toThrow(ReservaHospedeDuplicadoError)
      expect(hospedes_repo.items.map(r => r.posicao)).toEqual([1])
    })

    it('rejeita com GuestDocumentConflictError trocar o documento para o de outro hóspede do hotel (CA21)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      const vinculado = await link_guest(reserva, 1, {
        nome_completo: 'Marcos Antigo',
        tipo_documento: 'rg',
        numero_documento: '99999999',
      })
      await guests_repo.create(HOTEL_A, {
        nome_completo: 'Dono do Documento',
        tipo_documento: 'rg',
        numero_documento: '12345678',
      })

      await expect(
        salvar.execute({ token: 'tk-1', posicao: 1, dados: FICHA_COMPLETA })
      ).rejects.toThrow(GuestDocumentConflictError)
      expect(await guests_repo.find_by_id(HOTEL_A, vinculado.id)).toMatchObject(
        { numero_documento: '99999999' }
      )
      expect(hospedes_repo.items[0].ficha_status).toBe('pendente')
    })

    it.each([0, 3, -1])('rejeita posição inválida %i', async posicao => {
      await seed_reserva({ token: 'tk-1', adultos: 2 })

      await expect(
        salvar.execute({ token: 'tk-1', posicao, dados: FICHA_COMPLETA })
      ).rejects.toThrow(ReservaValidationError)
      expect(hospedes_repo.items).toHaveLength(0)
    })

    it('rejeita estado inválido com ReservaValidationError e não grava nada', async () => {
      await seed_reserva({ token: 'tk-1' })

      await expect(
        salvar.execute({
          token: 'tk-1',
          posicao: 1,
          dados: { ...FICHA_COMPLETA, estado: 'São Paulo' },
        })
      ).rejects.toThrow(ReservaValidationError)
      expect(guest_addresses.items).toHaveLength(0)
      expect(hospedes_repo.items).toHaveLength(0)
    })

    it('rejeita token inexistente, link desativado, status final e link expirado', async () => {
      await seed_reserva({ token: 'tk-off', ativo: false })
      await seed_reserva({ token: 'tk-cancelada', status: 'cancelada' })
      await seed_reserva({ token: 'tk-expirado', check_out: '2026-12-01' })

      for (const token of ['tk-x', 'tk-off', 'tk-cancelada', 'tk-expirado']) {
        await expect(
          salvar.execute({ token, posicao: 1, dados: FICHA_COMPLETA })
        ).rejects.toThrow(FnrhLinkInvalidoError)
      }
      expect(hospedes_repo.items).toHaveLength(0)
      expect(await guests_of(HOTEL_A)).toHaveLength(0)
    })

    it('isolamento: o token grava só na sua própria reserva e no seu hotel', async () => {
      const reserva_a = await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })
      const reserva_b = await seed_reserva({ hotel_id: HOTEL_B, token: 'tk-b' })

      await salvar.execute({ token: 'tk-a', posicao: 1, dados: FICHA_COMPLETA })

      expect(hospedes_repo.items.map(r => r.reserva_id)).toEqual([reserva_a.id])
      expect(hospedes_repo.items[0].hotel_id).toBe(HOTEL_A)
      expect(
        await hospedes_repo.find_by_reserva_id(HOTEL_B, reserva_b.id)
      ).toEqual([])
      expect(await guests_of(HOTEL_B)).toHaveLength(0)
    })
  })

  describe('EnviarFnrhUseCase', () => {
    it('registra o envio quando todas as fichas estão preenchidas', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      await salvar.execute({ token: 'tk-1', posicao: 1, dados: FICHA_COMPLETA })
      await salvar.execute({
        token: 'tk-1',
        posicao: 2,
        dados: FICHA_COMPLETA_2,
      })

      const result = await enviar.execute('tk-1')

      expect(result.fnrh_enviada_em).toBe('2026-12-02T12:00:00.000Z')
      const atual = await reservas_repo.find_by_id(reserva.id, HOTEL_A)
      expect(atual?.fnrh_enviada_em).toBeDefined()
    })

    it('conta as posições virtuais como pendentes e lista as posições (Rev. 1, CA22)', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })
      await salvar.execute({ token: 'tk-1', posicao: 1, dados: FICHA_COMPLETA })

      await expect(enviar.execute('tk-1')).rejects.toThrow(/posições \(2\)/)
      const atual = await reservas_repo.find_by_id(reserva.id, HOTEL_A)
      expect(atual?.fnrh_enviada_em ?? null).toBeNull()
    })

    it('rejeita envio sem nenhuma linha gravada: todas as posições são virtuais', async () => {
      await seed_reserva({ token: 'tk-1', adultos: 2 })

      await expect(enviar.execute('tk-1')).rejects.toThrow(/posições \(1, 2\)/)
    })

    it('rejeita envio com o titular sincronizado ainda pendente', async () => {
      const reserva = await seed_reserva({ token: 'tk-1', adultos: 1 })
      await link_guest(reserva, 1, { nome_completo: 'Marcos' }, 'pendente')

      await expect(enviar.execute('tk-1')).rejects.toThrow(
        ReservaValidationError
      )
    })

    it('rejeita token inexistente, link desativado, status final e link expirado', async () => {
      await seed_reserva({ token: 'tk-off', ativo: false })
      await seed_reserva({ token: 'tk-final', status: 'check_out' })
      await seed_reserva({ token: 'tk-expirado', check_out: '2026-12-01' })

      for (const token of ['tk-x', 'tk-off', 'tk-final', 'tk-expirado']) {
        await expect(enviar.execute(token)).rejects.toThrow(
          FnrhLinkInvalidoError
        )
      }
    })

    it('isolamento: enviar uma reserva não marca a reserva de outro hotel', async () => {
      const reserva_a = await seed_reserva({
        hotel_id: HOTEL_A,
        token: 'tk-a',
        adultos: 1,
      })
      const reserva_b = await seed_reserva({
        hotel_id: HOTEL_B,
        token: 'tk-b',
        adultos: 1,
      })
      await salvar.execute({ token: 'tk-a', posicao: 1, dados: FICHA_COMPLETA })

      await enviar.execute('tk-a')

      const a = await reservas_repo.find_by_id(reserva_a.id, HOTEL_A)
      const b = await reservas_repo.find_by_id(reserva_b.id, HOTEL_B)
      expect(a?.fnrh_enviada_em).toBeTruthy()
      expect(b?.fnrh_enviada_em ?? null).toBeNull()
    })
  })

  describe('GerenciarLinkFnrhUseCase', () => {
    it('regenera o link com novo token ativo e invalida o anterior', async () => {
      const reserva = await seed_reserva({ token: 'tk-antigo', ativo: false })

      const info = await link.regenerar(reserva.id, HOTEL_A)

      expect(info.ativo).toBe(true)
      expect(info.url_token).not.toBe('tk-antigo')
      expect(info.url_token.length).toBeGreaterThanOrEqual(32)
      await expect(buscar.execute('tk-antigo')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
      await expect(buscar.execute(info.url_token)).resolves.toBeDefined()
    })

    it('gera tokens diferentes a cada regeneração', async () => {
      const reserva = await seed_reserva()

      const primeiro = await link.regenerar(reserva.id, HOTEL_A)
      const segundo = await link.regenerar(reserva.id, HOTEL_A)

      expect(primeiro.url_token).not.toBe(segundo.url_token)
    })

    it.each([
      'check_out',
      'cancelada',
      'no_show',
    ] as ReservaStatus[])('rejeita regenerar link de reserva com status %s', async status => {
      const reserva = await seed_reserva({ status })

      await expect(link.regenerar(reserva.id, HOTEL_A)).rejects.toThrow(
        ReservaValidationError
      )
    })

    it('regenerar lança ReservaNotFoundError para reserva inexistente', async () => {
      await expect(link.regenerar('nao-existe', HOTEL_A)).rejects.toThrow(
        ReservaNotFoundError
      )
    })

    it('desativa o link e passa a recusar o token', async () => {
      const reserva = await seed_reserva({ token: 'tk-1' })

      const info = await link.desativar(reserva.id, HOTEL_A)

      expect(info).toEqual({ url_token: 'tk-1', ativo: false })
      await expect(buscar.execute('tk-1')).rejects.toThrow(
        FnrhLinkInvalidoError
      )
    })

    it('desativar é permitido mesmo em reserva com status final', async () => {
      const reserva = await seed_reserva({ status: 'cancelada' })

      const info = await link.desativar(reserva.id, HOTEL_A)

      expect(info.ativo).toBe(false)
    })

    it('desativar lança ReservaNotFoundError para reserva inexistente', async () => {
      await expect(link.desativar('nao-existe', HOTEL_A)).rejects.toThrow(
        ReservaNotFoundError
      )
    })

    it('isolamento: hotel B não regenera nem desativa link de reserva do hotel A', async () => {
      const reserva = await seed_reserva({ hotel_id: HOTEL_A, token: 'tk-a' })

      await expect(link.regenerar(reserva.id, HOTEL_B)).rejects.toThrow(
        ReservaNotFoundError
      )
      await expect(link.desativar(reserva.id, HOTEL_B)).rejects.toThrow(
        ReservaNotFoundError
      )
      const atual = await reservas_repo.find_by_id(reserva.id, HOTEL_A)
      expect(atual?.token_fnrh).toBe('tk-a')
      expect(atual?.token_fnrh_ativo).toBe(true)
    })
  })
})

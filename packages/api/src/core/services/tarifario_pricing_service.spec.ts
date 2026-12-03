import { describe, expect, it } from 'vitest'
import { Tarifario } from '@/core/entities/tarifario'
import { TarifarioSemCoberturaError } from '@/core/errors/tarifario_errors'
import { InMemoryCategoriaQuartoRepository } from '@/core/repositories/categorias_quartos/in-memory/in_memory_categoria_quarto_repository'
import { InMemoryTarifarioRepository } from '@/core/repositories/tarifarios/in-memory/in_memory_tarifario_repository'
import { CalcularTarifaReservaUseCase } from '@/core/usecases/tarifarios/calcular_tarifa_reserva_use_case'
import { TarifarioPricingService } from './tarifario_pricing_service'

function make_tarifario(
  overrides: Partial<{
    id: string
    hotel_id: string
    categoria_quarto_id: string
    regime_alimentacao_id: string
    nome: string
    datas: string[]
    valor_diaria: string
    ativo: boolean
  }>
) {
  return new Tarifario({
    id: overrides.id ?? crypto.randomUUID(),
    hotel_id: overrides.hotel_id ?? 'hotel-1',
    categoria_quarto_id: overrides.categoria_quarto_id ?? 'cat-1',
    regime_alimentacao_id: overrides.regime_alimentacao_id ?? 'regime-1',
    nome: overrides.nome ?? 'Tarifa Padrão',
    datas: overrides.datas ?? ['2027-03-01'],
    valor_diaria: overrides.valor_diaria ?? '200.00',
    ativo: overrides.ativo ?? true,
    categoria_quarto: { id: 'cat-1', nome: 'Suítes Luxo', status: 'S' },
    regime_alimentacao: {
      id: overrides.regime_alimentacao_id ?? 'regime-1',
      titulo: 'Meia Pensão',
      cor_pulseira: '#2563EB',
    },
    criado_em: '2026-11-02T12:00:00.000Z',
    atualizado_em: '2026-11-02T12:00:00.000Z',
  })
}

describe('TarifarioPricingService & CalcularTarifaReservaUseCase (CA10 & RN06)', () => {
  const service = new TarifarioPricingService()

  it('selects the lowest applicable daily rate for each night when multiple active rate plans are eligible', () => {
    const t_base = make_tarifario({
      id: 't-base',
      nome: 'Tarifa Base',
      datas: ['2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'],
      valor_diaria: '250.00',
    })
    const t_promo = make_tarifario({
      id: 't-promo',
      nome: 'Promoção Fim de Semana',
      datas: ['2027-03-10', '2027-03-11'],
      valor_diaria: '180.50',
    })
    const t_inativo = make_tarifario({
      id: 't-inativo',
      nome: 'Inativo Mais Barato',
      datas: ['2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12'],
      valor_diaria: '99.00',
      ativo: false,
    })

    const result = service.calcular_reserva({
      hotel_id: 'hotel-1',
      categoria_quarto_id: 'cat-1',
      check_in: '2027-03-09',
      check_out: '2027-03-13',
      tarifarios: [t_base, t_promo, t_inativo],
    })

    expect(result.noites).toEqual([
      {
        data: '2027-03-09',
        tarifario_id: 't-base',
        tarifario_nome: 'Tarifa Base',
        valor_diaria: '250.00',
      },
      {
        data: '2027-03-10',
        tarifario_id: 't-promo',
        tarifario_nome: 'Promoção Fim de Semana',
        valor_diaria: '180.50',
      },
      {
        data: '2027-03-11',
        tarifario_id: 't-promo',
        tarifario_nome: 'Promoção Fim de Semana',
        valor_diaria: '180.50',
      },
      {
        data: '2027-03-12',
        tarifario_id: 't-base',
        tarifario_nome: 'Tarifa Base',
        valor_diaria: '250.00',
      },
    ])
    expect(result.valor_total).toBe('861.00')
  })

  it('filters rates strictly by parceiro_id when provided in pricing service', () => {
    const t_publico = make_tarifario({
      id: 't-pub',
      nome: 'Tarifa Pública',
      datas: ['2027-03-10'],
      valor_diaria: '300.00',
    })
    const t_parceiro = new Tarifario({
      id: 't-parc',
      hotel_id: 'hotel-1',
      categoria_quarto_id: 'cat-1',
      regime_alimentacao_id: 'regime-1',
      parceiro_id: 'parceiro-1',
      nome: 'Tarifa Petrobras',
      datas: ['2027-03-10'],
      valor_diaria: '220.00',
      ativo: true,
      categoria_quarto: { id: 'cat-1', nome: 'Suítes Luxo', status: 'S' },
      regime_alimentacao: {
        id: 'regime-1',
        titulo: 'Meia Pensão',
        cor_pulseira: '#2563EB',
      },
      criado_em: '2026-11-02T12:00:00.000Z',
      atualizado_em: '2026-11-02T12:00:00.000Z',
    })

    const result = service.calcular_reserva({
      hotel_id: 'hotel-1',
      categoria_quarto_id: 'cat-1',
      check_in: '2027-03-10',
      check_out: '2027-03-11',
      parceiro_id: 'parceiro-1',
      tarifarios: [t_publico, t_parceiro],
    })

    expect(result.valor_total).toBe('220.00')
    expect(result.noites[0].tarifario_id).toBe('t-parc')
  })

  it('calculates across multiple rate plans via CalcularTarifaReservaUseCase and throws when a night has no active coverage', async () => {
    const tarifarios_repo = new InMemoryTarifarioRepository()
    const categorias_repo = new InMemoryCategoriaQuartoRepository()
    const cat = await categorias_repo.create({
      hotel_id: 'hotel-1',
      nome: 'Suítes Luxo',
      status: 'S',
    })

    await tarifarios_repo.create({
      hotel_id: 'hotel-1',
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: 'regime-1',
      nome: 'Março',
      datas: ['2027-03-31'],
      valor_diaria: '200.00',
      ativo: true,
    })
    await tarifarios_repo.create({
      hotel_id: 'hotel-1',
      categoria_quarto_ids: [cat.id],
      regime_alimentacao_id: 'regime-1',
      nome: 'Abril',
      datas: ['2027-04-01'],
      valor_diaria: '300.00',
      ativo: true,
    })

    const use_case = new CalcularTarifaReservaUseCase(
      tarifarios_repo,
      categorias_repo
    )
    const calculo = await use_case.execute({
      hotel_id: 'hotel-1',
      categoria_quarto_id: cat.id,
      check_in: '2027-03-31',
      check_out: '2027-04-02',
    })

    expect(calculo.noites).toHaveLength(2)
    expect(calculo.noites[0].valor_diaria).toBe('200.00')
    expect(calculo.noites[1].valor_diaria).toBe('300.00')
    expect(calculo.valor_total).toBe('500.00')

    await expect(
      use_case.execute({
        hotel_id: 'hotel-1',
        categoria_quarto_id: cat.id,
        check_in: '2027-05-01',
        check_out: '2027-05-03',
      })
    ).rejects.toThrow(TarifarioSemCoberturaError)
  })

  it('US2: enforces minimo_diarias restriction during pricing calculation', () => {
    const t_min_3 = new Tarifario({
      id: 't-min-3',
      hotel_id: 'hotel-1',
      categoria_quarto_ids: ['cat-1', 'cat-2'],
      regime_alimentacao_id: 'regime-1',
      nome: 'Feriadão Mínimo 3 Diárias',
      datas: ['2027-04-10', '2027-04-11', '2027-04-12'],
      valor_diaria: '150.00',
      minimo_diarias: 3,
      ativo: true,
      categorias: [{ id: 'cat-1', nome: 'Suítes Luxo', status: 'S' }],
      regime_alimentacao: {
        id: 'regime-1',
        titulo: 'Meia Pensão',
        cor_pulseira: '#2563EB',
      },
      criado_em: '2026-11-02T12:00:00.000Z',
      atualizado_em: '2026-11-02T12:00:00.000Z',
    })

    // Try booking 2 nights for cat-1 -> rejects because nights.length < 3
    expect(() =>
      service.calcular_reserva({
        hotel_id: 'hotel-1',
        categoria_quarto_id: 'cat-1',
        check_in: '2027-04-10',
        check_out: '2027-04-12', // 2 nights
        tarifarios: [t_min_3],
      })
    ).toThrow(TarifarioSemCoberturaError)

    // Booking 3 nights for cat-2 -> accepts and applies the multi-category rate
    const resultado = service.calcular_reserva({
      hotel_id: 'hotel-1',
      categoria_quarto_id: 'cat-2',
      check_in: '2027-04-10',
      check_out: '2027-04-13', // 3 nights
      tarifarios: [t_min_3],
    })

    expect(resultado.noites).toHaveLength(3)
    expect(resultado.valor_total).toBe('450.00')
    expect(resultado.noites[0].tarifario_id).toBe('t-min-3')
  })
})

describe('TarifarioPricingService.calcular_reserva - regression with discounts (spec 042)', () => {
  it('keeps returning the gross value per night and valor_total, without discount fields', () => {
    const service = new TarifarioPricingService()
    const tarifa = make_tarifario({
      id: 't-1',
      datas: ['2027-03-01', '2027-03-02', '2027-03-03'],
      valor_diaria: '200.00',
    })

    const result = service.calcular_reserva({
      hotel_id: 'hotel-1',
      categoria_quarto_id: 'cat-1',
      check_in: '2027-03-01',
      check_out: '2027-03-04',
      tarifarios: [tarifa],
    })

    expect(result.valor_total).toBe('600.00')
    expect(result.noites).toEqual([
      {
        data: '2027-03-01',
        tarifario_id: 't-1',
        tarifario_nome: 'Tarifa Padrão',
        valor_diaria: '200.00',
      },
      {
        data: '2027-03-02',
        tarifario_id: 't-1',
        tarifario_nome: 'Tarifa Padrão',
        valor_diaria: '200.00',
      },
      {
        data: '2027-03-03',
        tarifario_id: 't-1',
        tarifario_nome: 'Tarifa Padrão',
        valor_diaria: '200.00',
      },
    ])
  })
})

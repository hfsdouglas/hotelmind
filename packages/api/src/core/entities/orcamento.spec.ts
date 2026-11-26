import { describe, expect, it } from 'vitest'
import { OrcamentoValidationError } from '@/core/errors/orcamento_errors'
import { Orcamento } from './orcamento'

describe('Orcamento Entity', () => {
  const base_props = {
    id: 'orcamento-1',
    hotel_id: 'hotel-1',
    lead_id: 'lead-1',
    regime_alimentacao_id: 'regime-1',
    categoria_quarto_id: 'categoria-1',
    check_in: '2026-12-01',
    check_out: '2026-12-05',
    quantidade_adultos: 2,
    quantidade_criancas: 0,
    quantidade_pets: 0,
    valor_total: '1000.00',
    detalhamento_noites: [],
    token_publico: 'token-abc',
    status: 'pendente' as const,
    created_at: new Date(),
    updated_at: new Date(),
  }

  it('deve instanciar um orçamento válido', () => {
    const orcamento = new Orcamento(base_props)

    expect(orcamento.id).toBe('orcamento-1')
    expect(orcamento.check_in).toBe('2026-12-01')
    expect(orcamento.valor_total).toBe('1000.00')
    expect(orcamento.status).toBe('pendente')
    expect(orcamento.parceiro_id).toBeNull()
  })

  it('deve suportar vínculo opcional com parceiro comercial', () => {
    const orcamento = new Orcamento({
      ...base_props,
      parceiro_id: 'parceiro-1',
      parceiro: { id: 'parceiro-1', razao_social: 'CVC Viagens' },
    })

    expect(orcamento.parceiro_id).toBe('parceiro-1')
    expect(orcamento.parceiro?.razao_social).toBe('CVC Viagens')
  })

  it('deve lançar erro se lead_id for vazio', () => {
    expect(
      () =>
        new Orcamento({
          ...base_props,
          lead_id: '',
        })
    ).toThrow(OrcamentoValidationError)
  })

  it('deve lançar erro se regime_alimentacao_id for vazio', () => {
    expect(
      () =>
        new Orcamento({
          ...base_props,
          regime_alimentacao_id: '',
        })
    ).toThrow(OrcamentoValidationError)
  })

  it('deve lançar erro se datas forem inválidas', () => {
    expect(
      () =>
        new Orcamento({
          ...base_props,
          check_in: 'data-invalida',
        })
    ).toThrow(OrcamentoValidationError)

    expect(
      () =>
        new Orcamento({
          ...base_props,
          check_in: '2026-12-10',
          check_out: '2026-12-05',
        })
    ).toThrow(OrcamentoValidationError)
  })

  it('deve lançar erro se quantidade de adultos for menor que 1', () => {
    expect(
      () =>
        new Orcamento({
          ...base_props,
          quantidade_adultos: 0,
        })
    ).toThrow(OrcamentoValidationError)
  })
  describe('conversão em reserva', () => {
    it('reserva vinculada é null por padrão', () => {
      expect(new Orcamento(base_props).reserva).toBeNull()
    })

    it('expõe o resumo { id, codigo } da reserva quando informado', () => {
      const orcamento = new Orcamento({
        ...base_props,
        status: 'aprovado',
        reserva: { id: 'reserva-1', codigo: 'RES-0001' },
      })

      expect(orcamento.reserva).toEqual({ id: 'reserva-1', codigo: 'RES-0001' })
    })

    it.each([
      ['pendente', true],
      ['aprovado', true],
      ['cancelado', false],
      ['expirado', false],
    ] as const)('pode_ser_convertido para status %s é %s', (status, esperado) => {
      const orcamento = new Orcamento({ ...base_props, status })

      expect(orcamento.pode_ser_convertido).toBe(esperado)
    })

    it('orçamento com reserva vinculada está convertido e não pode ser convertido de novo', () => {
      const orcamento = new Orcamento({
        ...base_props,
        status: 'aprovado',
        reserva: { id: 'reserva-1', codigo: 'RES-0001' },
      })

      expect(orcamento.esta_convertido).toBe(true)
      expect(orcamento.pode_ser_convertido).toBe(false)
    })

    it.each([
      'pendente',
      'aprovado',
      'cancelado',
      'expirado',
    ] as const)('orçamento %s sem reserva vinculada não está convertido', status => {
      const orcamento = new Orcamento({ ...base_props, status })

      expect(orcamento.esta_convertido).toBe(false)
    })
  })
})

describe('Orcamento Entity - descontos (spec 042)', () => {
  const night = (data: string, gross: string, pct: number, net: string) => ({
    data,
    tarifario_id: 'tar-1',
    tarifario_nome: 'Tarifário Padrão',
    valor_diaria: gross,
    gross_value: gross,
    discount_percentage: pct,
    net_value: net,
  })

  const base_props = {
    id: 'orcamento-1',
    hotel_id: 'hotel-1',
    lead_id: 'lead-1',
    regime_alimentacao_id: 'regime-1',
    categoria_quarto_id: 'categoria-1',
    check_in: '2026-12-01',
    check_out: '2026-12-03',
    quantidade_adultos: 2,
    quantidade_criancas: 0,
    quantidade_pets: 0,
    gross_total: '400.00',
    discount_type: 'valor' as const,
    discount_value: 40,
    discount_total: '40.00',
    valor_total: '360.00',
    detalhamento_noites: [
      night('2026-12-01', '200.00', 10, '180.00'),
      night('2026-12-02', '200.00', 10, '180.00'),
    ],
    token_publico: 'token-abc',
    status: 'pendente' as const,
    discount_authorized_by_id: 'master-1',
    created_at: new Date(),
    updated_at: new Date(),
  }

  it('exposes the discount totals, type and authorizer', () => {
    const orcamento = new Orcamento(base_props)

    expect(orcamento.gross_total).toBe('400.00')
    expect(orcamento.discount_total).toBe('40.00')
    expect(orcamento.valor_total).toBe('360.00')
    expect(orcamento.discount_type).toBe('valor')
    expect(orcamento.discount_authorized_by_id).toBe('master-1')
  })

  it('defaults to no discount: bruto equals total and discount 0.00', () => {
    const orcamento = new Orcamento({
      ...base_props,
      gross_total: undefined,
      discount_type: undefined,
      discount_value: undefined,
      discount_total: undefined,
      discount_authorized_by_id: undefined,
      valor_total: '400.00',
      detalhamento_noites: [],
    })

    expect(orcamento.gross_total).toBe('400.00')
    expect(orcamento.discount_total).toBe('0.00')
    expect(orcamento.discount_type ?? null).toBeNull()
  })

  it('rejects when bruto - desconto differs from the net total', () => {
    expect(
      () => new Orcamento({ ...base_props, valor_total: '361.00' })
    ).toThrow(OrcamentoValidationError)
  })

  it('rejects when the sum of nightly net values differs from the net total', () => {
    expect(
      () =>
        new Orcamento({
          ...base_props,
          detalhamento_noites: [
            night('2026-12-01', '200.00', 10, '180.00'),
            night('2026-12-02', '200.00', 0, '200.00'),
          ],
        })
    ).toThrow(OrcamentoValidationError)
  })
})

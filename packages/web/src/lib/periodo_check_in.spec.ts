import { describe, expect, it } from 'vitest'
import {
  ajustar_periodo,
  is_data_iso_valida,
  PARAM_CHECK_IN_ATE,
  PARAM_CHECK_IN_DE,
  periodo_mes_atual,
  resolver_periodo_check_in,
} from './periodo_check_in'

const HOJE = new Date(2026, 10, 23)
const MES_ATUAL = { check_in_de: '2026-11-01', check_in_ate: '2026-11-30' }

describe('constantes de parâmetros', () => {
  it('expõe as chaves da URL', () => {
    expect(PARAM_CHECK_IN_DE).toBe('check_in_de')
    expect(PARAM_CHECK_IN_ATE).toBe('check_in_ate')
  })
})

describe('periodo_mes_atual', () => {
  it('retorna o primeiro e o último dia do mês de hoje', () => {
    expect(periodo_mes_atual(HOJE)).toEqual(MES_ATUAL)
  })

  it('considera fevereiro de ano bissexto', () => {
    expect(periodo_mes_atual(new Date(2028, 1, 15))).toEqual({
      check_in_de: '2028-02-01',
      check_in_ate: '2028-02-29',
    })
  })

  it('considera dezembro', () => {
    expect(periodo_mes_atual(new Date(2026, 11, 15))).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })
})

describe('is_data_iso_valida', () => {
  it('aceita uma data real em YYYY-MM-DD', () => {
    expect(is_data_iso_valida('2026-12-01')).toBe(true)
  })

  it.each([
    '2026-13-45',
    '2026-02-30',
    'abc',
    '',
    '2026/12/01',
  ])('rejeita %j', valor => {
    expect(is_data_iso_valida(valor)).toBe(false)
  })
})

describe('resolver_periodo_check_in', () => {
  const resolver = (de: string | null, ate: string | null) =>
    resolver_periodo_check_in({ de, ate }, HOJE)

  it('usa o mês atual quando os dois parâmetros estão ausentes', () => {
    expect(resolver(null, null)).toEqual(MES_ATUAL)
  })

  it('usa os valores quando os dois são válidos', () => {
    expect(resolver('2026-12-01', '2026-12-31')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })

  it('usa o mês atual quando os dois parâmetros estão presentes e vazios', () => {
    expect(resolver('', '')).toEqual(MES_ATUAL)
  })

  it('resolve o fim vazio como início + 30 dias', () => {
    expect(resolver('2026-11-01', '')).toEqual({
      check_in_de: '2026-11-01',
      check_in_ate: '2026-12-01',
    })
  })

  it('resolve o início vazio como fim - 30 dias', () => {
    expect(resolver('', '2026-12-31')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })

  it('resolve o limite ausente quando só um parâmetro existe', () => {
    expect(resolver('2026-12-01', null)).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
    expect(resolver(null, '2026-12-31')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })

  it('resolve o limite aberto atravessando a virada de ano', () => {
    expect(resolver('2026-12-15', '')).toEqual({
      check_in_de: '2026-12-15',
      check_in_ate: '2027-01-14',
    })
  })

  it('aceita um intervalo de exatamente 30 dias (mês de 31 dias)', () => {
    expect(resolver('2026-12-01', '2026-12-31')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })

  it('aceita 30 dias atravessando meses e ano bissexto', () => {
    expect(resolver('2026-10-15', '2026-11-14')).toEqual({
      check_in_de: '2026-10-15',
      check_in_ate: '2026-11-14',
    })
    expect(resolver('2028-02-01', '2028-03-02')).toEqual({
      check_in_de: '2028-02-01',
      check_in_ate: '2028-03-02',
    })
  })

  it('ignora intervalo de 31 dias e volta ao mês atual', () => {
    expect(resolver('2026-12-01', '2027-01-01')).toEqual(MES_ATUAL)
    expect(resolver('2026-10-15', '2026-11-15')).toEqual(MES_ATUAL)
  })

  it('ignora intervalo muito maior que 30 dias e volta ao mês atual', () => {
    expect(resolver('2026-01-01', '2026-12-31')).toEqual(MES_ATUAL)
  })

  it('usa o mês atual de 31 dias (dezembro) como padrão válido', () => {
    expect(
      resolver_periodo_check_in({ de: null, ate: null }, new Date(2026, 11, 15))
    ).toEqual({ check_in_de: '2026-12-01', check_in_ate: '2026-12-31' })
  })

  it('ignora data malformada e volta ao mês atual', () => {
    expect(resolver('2026-13-45', null)).toEqual(MES_ATUAL)
    expect(resolver('2026-12-01', 'abc')).toEqual(MES_ATUAL)
  })

  it('ignora intervalo invertido e volta ao mês atual', () => {
    expect(resolver('2026-12-31', '2026-12-01')).toEqual(MES_ATUAL)
  })
})

describe('ajustar_periodo', () => {
  const atual = { check_in_de: '2026-12-01', check_in_ate: '2026-12-10' }

  it('define o limite sem alterar o outro quando não inverte', () => {
    expect(ajustar_periodo(atual, 'check_in_de', '2026-12-05')).toEqual({
      check_in_de: '2026-12-05',
      check_in_ate: '2026-12-10',
    })
    expect(ajustar_periodo(atual, 'check_in_ate', '2026-12-20')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-20',
    })
  })

  it('move o fim para o mesmo dia quando o início passaria do fim', () => {
    expect(ajustar_periodo(atual, 'check_in_de', '2026-12-15')).toEqual({
      check_in_de: '2026-12-15',
      check_in_ate: '2026-12-15',
    })
  })

  it('move o início para o mesmo dia quando o fim ficaria antes do início', () => {
    const base = { check_in_de: '2026-12-15', check_in_ate: '2026-12-20' }
    expect(ajustar_periodo(base, 'check_in_ate', '2026-12-10')).toEqual({
      check_in_de: '2026-12-10',
      check_in_ate: '2026-12-10',
    })
  })

  it('aceita mover o fim até exatamente 30 dias após o início', () => {
    expect(ajustar_periodo(atual, 'check_in_ate', '2026-12-31')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: '2026-12-31',
    })
  })

  it('move o início para fim - 30 dias quando o fim passa de 30 dias', () => {
    expect(ajustar_periodo(atual, 'check_in_ate', '2027-01-01')).toEqual({
      check_in_de: '2026-12-02',
      check_in_ate: '2027-01-01',
    })
    expect(ajustar_periodo(atual, 'check_in_ate', '2027-03-15')).toEqual({
      check_in_de: '2027-02-13',
      check_in_ate: '2027-03-15',
    })
  })

  it('move o fim para início + 30 dias quando o início fica mais de 30 dias antes', () => {
    expect(ajustar_periodo(atual, 'check_in_de', '2026-11-01')).toEqual({
      check_in_de: '2026-11-01',
      check_in_ate: '2026-12-01',
    })
    expect(ajustar_periodo(atual, 'check_in_de', '2025-12-31')).toEqual({
      check_in_de: '2025-12-31',
      check_in_ate: '2026-01-30',
    })
  })

  it('mantém a regra de inversão para datas distantes (fim = início)', () => {
    expect(ajustar_periodo(atual, 'check_in_de', '2027-06-01')).toEqual({
      check_in_de: '2027-06-01',
      check_in_ate: '2027-06-01',
    })
  })

  it('apagar o fim (valor vazio) mantém o período atual inalterado', () => {
    expect(ajustar_periodo(atual, 'check_in_ate', '')).toEqual(atual)
  })

  it('apagar o início (valor vazio) mantém o período atual inalterado', () => {
    expect(ajustar_periodo(atual, 'check_in_de', '')).toEqual(atual)
  })
})

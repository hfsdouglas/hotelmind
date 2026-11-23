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

  it('trata vazio como limite aberto (fim)', () => {
    expect(resolver('2026-11-01', '')).toEqual({
      check_in_de: '2026-11-01',
      check_in_ate: undefined,
    })
  })

  it('trata os dois vazios como sem limites', () => {
    expect(resolver('', '')).toEqual({
      check_in_de: undefined,
      check_in_ate: undefined,
    })
  })

  it('mantém aberto o limite ausente quando só um parâmetro existe', () => {
    expect(resolver('2026-12-01', null)).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: undefined,
    })
    expect(resolver(null, '2026-12-01')).toEqual({
      check_in_de: undefined,
      check_in_ate: '2026-12-01',
    })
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

  it('torna o limite aberto (undefined) quando o valor é vazio', () => {
    expect(ajustar_periodo(atual, 'check_in_ate', '')).toEqual({
      check_in_de: '2026-12-01',
      check_in_ate: undefined,
    })
    expect(ajustar_periodo(atual, 'check_in_de', '')).toEqual({
      check_in_de: undefined,
      check_in_ate: '2026-12-10',
    })
  })

  it('nunca preenche um limite aberto', () => {
    const aberto = { check_in_de: undefined, check_in_ate: '2026-12-10' }
    expect(ajustar_periodo(aberto, 'check_in_ate', '2026-12-05')).toEqual({
      check_in_de: undefined,
      check_in_ate: '2026-12-05',
    })
    const aberto_fim = { check_in_de: '2026-12-10', check_in_ate: undefined }
    expect(ajustar_periodo(aberto_fim, 'check_in_de', '2026-12-20')).toEqual({
      check_in_de: '2026-12-20',
      check_in_ate: undefined,
    })
  })
})

import type {
  Hospede,
  HotelConfiguracaoDTO,
  Reserva,
} from '@hotelmind/contracts'
import { describe, expect, it } from 'vitest'
import {
  montar_fichas_impressao,
  nome_exibicao_hotel,
  OPCOES_DOCUMENTO,
  OPCOES_GENERO,
  OPCOES_MOTIVO,
  OPCOES_TRANSPORTE,
  resolver_marca_hotel,
  rota_impressao_fnrh,
} from './fnrh_impressao'

function make_hospede(
  posicao: number,
  overrides: Partial<Hospede> = {}
): Hospede {
  return {
    id: `hospede-${posicao}`,
    hospede_id: null,
    posicao,
    ficha_status: 'pendente',
    preenchido_por: null,
    preenchido_em: null,
    nome_completo: null,
    nacionalidade: null,
    data_nascimento: null,
    sexo: null,
    profissao: null,
    tipo_documento: null,
    numero_documento: null,
    logradouro: null,
    numero_endereco: null,
    complemento: null,
    bairro: null,
    cidade: null,
    estado: null,
    cep: null,
    pais_residencia: null,
    endereco_estrangeiro: false,
    cmun: null,
    telefone: null,
    email: null,
    motivo_viagem: null,
    meio_transporte: null,
    responsavel_posicao: null,
    ...overrides,
  }
}

function make_reserva(overrides: Partial<Reserva> = {}): Reserva {
  return {
    id: 'reserva-102',
    codigo: 'RES-0102',
    check_in: '2026-12-01',
    check_out: '2026-12-03',
    quarto: { id: 'q-102', identificacao: '102', categoria_nome: 'Suíte Luxo' },
    hospedes: [make_hospede(1)],
    ...overrides,
  } as Reserva
}

describe('rota_impressao_fnrh', () => {
  it('builds the print route from the reservation id', () => {
    expect(rota_impressao_fnrh('reserva-102')).toBe(
      '/reservas/reserva-102/fnrh/impressao'
    )
  })
})

describe('montar_fichas_impressao', () => {
  it('orders the sheets by position and numbers them', () => {
    const reserva = make_reserva({
      hospedes: [make_hospede(2), make_hospede(1)],
    })

    const fichas = montar_fichas_impressao(reserva)

    expect(fichas.map(f => f.chave)).toEqual(['hospede-1', 'hospede-2'])
    expect(fichas.map(f => f.ordem)).toEqual([1, 2])
    expect(fichas.every(f => f.total === 2)).toBe(true)
  })

  it('returns no sheets when guests are missing or empty', () => {
    expect(
      montar_fichas_impressao(make_reserva({ hospedes: undefined }))
    ).toEqual([])
    expect(montar_fichas_impressao(make_reserva({ hospedes: [] }))).toEqual([])
  })
})

function ficha_de(hospede: Partial<Hospede>, reserva: Partial<Reserva> = {}) {
  return montar_fichas_impressao(
    make_reserva({ hospedes: [make_hospede(1, hospede)], ...reserva })
  )[0]
}

const [IDENTIDADE, PASSAPORTE] = OPCOES_DOCUMENTO
const [MASC, FEM] = OPCOES_GENERO
const [AVIAO, ONIBUS, NAVIO, AUTOMOVEL, MOTO, TREM, OUTRO_T] = OPCOES_TRANSPORTE
const [
  LAZER,
  CONGRESSO,
  ESTUDOS,
  SAUDE,
  NEGOCIOS,
  PARENTES,
  RELIGIAO,
  COMPRAS,
  OUTRO_M,
] = OPCOES_MOTIVO

describe('montar_fichas_impressao: opcoes marcadas', () => {
  it.each([
    ['rg', IDENTIDADE],
    ['passaporte', PASSAPORTE],
    ['cpf', ''],
    ['outro', ''],
    [null, ''],
  ])('document type %s marks "%s"', (tipo, esperado) => {
    expect(
      ficha_de({ tipo_documento: tipo as Hospede['tipo_documento'] }).documento
    ).toBe(esperado)
  })

  it.each([
    ['M', MASC],
    ['F', FEM],
    ['Masculino', MASC],
    ['Feminino', FEM],
    ['  Feminino ', FEM],
    ['masculino', MASC],
    ['Outro', ''],
    ['X', ''],
    ['', ''],
    [null, ''],
  ])('sexo %j marks "%s"', (sexo, esperado) => {
    expect(ficha_de({ sexo }).genero).toBe(esperado)
  })

  it.each([
    ['Automóvel', AUTOMOVEL],
    ['Avião', AVIAO],
    ['Ônibus', ONIBUS],
    ['Trem', TREM],
    ['Embarcação', NAVIO],
    ['Outro', OUTRO_T],
    ['aviao', AVIAO],
    ['AUTOMÓVEL', AUTOMOVEL],
    ['Moto - Motorcycle', MOTO],
    ['navio/barco', NAVIO],
    ['  Trem  ', TREM],
    ['Bicicleta', ''],
    ['', ''],
    [null, ''],
  ])('transport %j marks "%s"', (valor, esperado) => {
    expect(ficha_de({ meio_transporte: valor }).transporte).toBe(esperado)
  })

  it.each([
    ['Lazer / Férias', LAZER],
    ['Lazer/Férias', LAZER],
    ['Negócios / Trabalho', NEGOCIOS],
    ['Congresso / Feira', CONGRESSO],
    ['Parentes / Amigos', PARENTES],
    ['Estudos / Cursos', ESTUDOS],
    ['Saúde / Tratamento', SAUDE],
    ['Saúde', SAUDE],
    ['Visita a Parentes', PARENTES],
    ['Outro', OUTRO_M],
    ['Religião', RELIGIAO],
    ['Compras', COMPRAS],
    ['LAZER  /  FERIAS', LAZER],
    ['Negócios', NEGOCIOS],
    ['Turismo espacial', ''],
    ['', ''],
    [null, ''],
  ])('purpose %j marks "%s"', (valor, esperado) => {
    expect(ficha_de({ motivo_viagem: valor }).motivo).toBe(esperado)
  })
})

describe('montar_fichas_impressao: CPF, acompanhantes e residencia', () => {
  it('moves the number to cpf when the document type is cpf', () => {
    const ficha = ficha_de({
      tipo_documento: 'cpf',
      numero_documento: ' 123.456.789-09 ',
    })

    expect(ficha.cpf).toBe('123.456.789-09')
    expect(ficha.numero_documento).toBe('')
    expect(ficha.documento).toBe('')
  })

  it.each([
    'rg',
    'passaporte',
    'outro',
    null,
  ])('keeps cpf empty and the number in the document box for %s', tipo => {
    const ficha = ficha_de({
      tipo_documento: tipo as Hospede['tipo_documento'],
      numero_documento: 'AB123',
    })

    expect(ficha.cpf).toBe('')
    expect(ficha.numero_documento).toBe('AB123')
  })

  it('leaves companions empty when there are none', () => {
    expect(
      ficha_de({}, { quantidade_adultos: 0, quantidade_criancas: 0 })
        .acompanhantes
    ).toBe('')
  })

  it('sums adults and children into companions', () => {
    expect(
      ficha_de({}, { quantidade_adultos: 2, quantidade_criancas: 1 })
        .acompanhantes
    ).toBe('3')
  })

  it('puts the street number in its own field, not in the residence', () => {
    const ficha = ficha_de({
      logradouro: 'Rua A',
      numero_endereco: ' 42 ',
      complemento: 'Apto 2',
      bairro: 'Centro',
    })
    expect(ficha.numero).toBe('42')
    expect(ficha.residencia).toBe('Rua A, Apto 2, Centro')
  })

  it('skips empty parts when joining the residence', () => {
    expect(
      ficha_de({
        logradouro: ' Rua A ',
        numero_endereco: '',
        complemento: null,
        bairro: 'Centro',
      }).residencia
    ).toBe('Rua A, Centro')
    expect(ficha_de({}).residencia).toBe('')
  })
})

describe('nome_exibicao_hotel', () => {
  function config(parcial: Partial<HotelConfiguracaoDTO>) {
    return parcial as HotelConfiguracaoDTO
  }

  it('prefers the trimmed trade name', () => {
    expect(
      nome_exibicao_hotel(
        config({ nome_fantasia: '  Pousada  ', nome_hotel: 'Hotel' })
      )
    ).toBe('Pousada')
  })

  it('falls back to the hotel name when the trade name is empty', () => {
    expect(
      nome_exibicao_hotel(config({ nome_fantasia: '', nome_hotel: 'Hotel' }))
    ).toBe('Hotel')
  })

  it('returns null when both are empty or there is no configuration', () => {
    expect(
      nome_exibicao_hotel(config({ nome_fantasia: ' ', nome_hotel: '' }))
    ).toBeNull()
    expect(nome_exibicao_hotel(null)).toBeNull()
  })
})

describe('resolver_marca_hotel', () => {
  const logo_src = 'data:image/png;base64,AAAA'

  it('returns the logo once loaded', () => {
    expect(
      resolver_marca_hotel({
        logo_src,
        nome_hotel: 'Pousada',
        estado_imagem: 'carregada',
      })
    ).toEqual({ tipo: 'logo', src: logo_src, alt: 'Pousada' })
  })

  it('keeps the logo while it is loading', () => {
    expect(
      resolver_marca_hotel({
        logo_src,
        nome_hotel: 'Pousada',
        estado_imagem: 'carregando',
      })
    ).toEqual({ tipo: 'logo', src: logo_src, alt: 'Pousada' })
  })

  it('falls back to the name when the logo failed', () => {
    expect(
      resolver_marca_hotel({
        logo_src,
        nome_hotel: 'Pousada',
        estado_imagem: 'falhou',
      })
    ).toEqual({ tipo: 'nome', texto: 'Pousada' })
  })

  it('uses the name when there is no logo', () => {
    expect(
      resolver_marca_hotel({
        logo_src: null,
        nome_hotel: 'Pousada',
        estado_imagem: 'ausente',
      })
    ).toEqual({ tipo: 'nome', texto: 'Pousada' })
  })

  it('uses a generic alt text when the logo has no hotel name', () => {
    expect(
      resolver_marca_hotel({
        logo_src,
        nome_hotel: null,
        estado_imagem: 'carregada',
      })
    ).toEqual({ tipo: 'logo', src: logo_src, alt: 'Logotipo do hotel' })
  })

  it('returns null with neither logo nor name', () => {
    expect(
      resolver_marca_hotel({
        logo_src: null,
        nome_hotel: null,
        estado_imagem: 'ausente',
      })
    ).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import { ReservaValidationError } from '@/core/errors/reserva_errors'
import { ReservaHospede } from './reserva_hospede'

describe('ReservaHospede Entity', () => {
  const base_props = {
    id: 'hospede-1',
    reserva_id: 'reserva-1',
    posicao: 1,
    ficha_status: 'pendente' as const,
    nome_completo: 'Carlos Alberto',
    tipo_documento: 'cpf' as const,
    numero_documento: '12345678900',
  }

  it('deve instanciar um hóspede de reserva válido', () => {
    const hospede = new ReservaHospede(base_props)

    expect(hospede.id).toBe('hospede-1')
    expect(hospede.reserva_id).toBe('reserva-1')
    expect(hospede.posicao).toBe(1)
    expect(hospede.ficha_status).toBe('pendente')
    expect(hospede.nome_completo).toBe('Carlos Alberto')
  })

  it('deve lançar erro se reserva_id não for fornecido', () => {
    expect(
      () =>
        new ReservaHospede({
          ...base_props,
          reserva_id: '',
        })
    ).toThrow(ReservaValidationError)
  })

  it('deve lançar erro se posicao for menor que 1', () => {
    expect(
      () =>
        new ReservaHospede({
          ...base_props,
          posicao: 0,
        })
    ).toThrow(ReservaValidationError)
  })

  it('deve formatar data de nascimento caso seja passada como Date', () => {
    const hospede = new ReservaHospede({
      ...base_props,
      data_nascimento: new Date('1990-05-15T00:00:00.000Z'),
    })

    expect(hospede.data_nascimento).toBe('1990-05-15')
  })

  describe('endereço: CEP e cmun pela flag endereco_estrangeiro', () => {
    it('armazena o CEP brasileiro só com dígitos e mantém o cmun', () => {
      const hospede = new ReservaHospede({
        ...base_props,
        cep: '01310-930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })

      expect(hospede.cep).toBe('01310930')
      expect(hospede.endereco_estrangeiro).toBe(false)
      expect(hospede.cmun).toBe('3550308')
    })

    it('assume endereco_estrangeiro false e cmun null quando omitidos', () => {
      const hospede = new ReservaHospede({ ...base_props, cep: '01310930' })

      expect(hospede.endereco_estrangeiro).toBe(false)
      expect(hospede.cmun).toBeNull()
    })

    it('mantém o código postal estrangeiro alfanumérico, apenas aparado', () => {
      const hospede = new ReservaHospede({
        ...base_props,
        cep: ' SW1A 1AA ',
        endereco_estrangeiro: true,
      })

      expect(hospede.cep).toBe('SW1A 1AA')
      expect(hospede.endereco_estrangeiro).toBe(true)
    })

    it('salva cmun como null quando o endereço é estrangeiro', () => {
      const hospede = new ReservaHospede({
        ...base_props,
        cep: 'SW1A 1AA',
        endereco_estrangeiro: true,
        cmun: '3550308',
      })

      expect(hospede.cmun).toBeNull()
    })

    it('rejeita CEP brasileiro sem 8 dígitos', () => {
      expect(
        () =>
          new ReservaHospede({
            ...base_props,
            cep: '01310-93',
            endereco_estrangeiro: false,
          })
      ).toThrow('CEP deve ter 8 dígitos.')
    })

    it('rejeita código postal estrangeiro com mais de 10 caracteres', () => {
      expect(
        () =>
          new ReservaHospede({
            ...base_props,
            cep: 'SW1A 1AA 12',
            endereco_estrangeiro: true,
          })
      ).toThrow('Código postal deve ter no máximo 10 caracteres.')
    })

    it('rejeita cmun fora do padrão de 7 dígitos', () => {
      expect(
        () =>
          new ReservaHospede({
            ...base_props,
            cep: '01310930',
            cmun: '355030X',
          })
      ).toThrow('Código IBGE do município inválido.')
    })
  })
})

describe('ReservaHospede.empty (Rev. 1, RF17)', () => {
  it('builds a virtual pending position with id and hospede_id null', () => {
    const vazia = ReservaHospede.empty('reserva-1', 3)

    expect(vazia.id).toBeNull()
    expect(vazia.hospede_id).toBeNull()
    expect(vazia.reserva_id).toBe('reserva-1')
    expect(vazia.posicao).toBe(3)
    expect(vazia.ficha_status).toBe('pendente')
    expect(vazia.preenchido_por).toBeNull()
    expect(vazia.preenchido_em).toBeNull()
  })

  it('has every personal, address and stay field null and endereco_estrangeiro false', () => {
    const vazia = ReservaHospede.empty('reserva-1', 2)

    for (const field of [
      'nome_completo',
      'nacionalidade',
      'data_nascimento',
      'sexo',
      'profissao',
      'tipo_documento',
      'numero_documento',
      'logradouro',
      'numero_endereco',
      'complemento',
      'bairro',
      'cidade',
      'estado',
      'cep',
      'cmun',
      'pais_residencia',
      'telefone',
      'email',
      'motivo_viagem',
      'meio_transporte',
      'responsavel_posicao',
    ] as const) {
      expect(vazia[field], field).toBeNull()
    }
    expect(vazia.endereco_estrangeiro).toBe(false)
  })

  it('marks position 1 as the titular', () => {
    expect(ReservaHospede.empty('reserva-1', 1).is_titular).toBe(true)
    expect(ReservaHospede.empty('reserva-1', 2).is_titular).toBe(false)
  })

  it('still rejects an invalid position or reservation', () => {
    expect(() => ReservaHospede.empty('reserva-1', 0)).toThrow(
      ReservaValidationError
    )
    expect(() => ReservaHospede.empty('', 1)).toThrow(ReservaValidationError)
  })
})

describe('ReservaHospede as a pivot row view (Rev. 1, RF16)', () => {
  it('keeps the linked hospede_id and the id of the pivot row', () => {
    const linha = new ReservaHospede({
      id: 'pivot-1',
      reserva_id: 'reserva-1',
      hospede_id: 'guest-1',
      posicao: 1,
      ficha_status: 'preenchida',
      preenchido_por: 'sistema',
      preenchido_em: '2026-11-01T12:00:00.000Z',
      nome_completo: 'Maria Silva',
    })

    expect(linha.id).toBe('pivot-1')
    expect(linha.hospede_id).toBe('guest-1')
    expect(linha.preenchido_por).toBe('sistema')
    expect(linha.preenchido_em?.toISOString()).toBe('2026-11-01T12:00:00.000Z')
  })
})

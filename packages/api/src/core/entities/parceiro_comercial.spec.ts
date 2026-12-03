import { describe, expect, it } from 'vitest'
import { ParceiroComercialValidationError } from '@/core/errors/parceiro_comercial_errors'
import {
  ParceiroComercial,
  validar_cnpj,
  validar_cpf,
} from './parceiro_comercial'

describe('ParceiroComercial Entity', () => {
  it('valida cpf e cnpj corretamente com algoritmos oficiais', () => {
    expect(validar_cpf('52998224725')).toBe(true)
    expect(validar_cpf('11111111111')).toBe(false)
    expect(validar_cpf('123')).toBe(false)

    expect(validar_cnpj('11222333000181')).toBe(true)
    expect(validar_cnpj('00000000000000')).toBe(false)
    expect(validar_cnpj('12345')).toBe(false)
  })

  it('deve instanciar um parceiro comercial válido', () => {
    const parceiro = new ParceiroComercial({
      id: 'parceiro-1',
      hotel_id: 'hotel-1',
      tipo_parceiro: 'agencia_viagens',
      tipo_pessoa: 'PJ',
      razao_social: 'Agência de Turismo ABC LTDA',
      documento: '11222333000181',
      modelo_tarifario: 'comissionada',
      comissao_padrao: 10,
      politica_faturamento: 'faturado',
      prazo_pagamento_dias: 15,
      limite_credito: 10000,
      allotment_quartos: 2,
      status: 'ativo',
      criado_em: new Date(),
      atualizado_em: new Date(),
    })

    expect(parceiro.id).toBe('parceiro-1')
    expect(parceiro.razao_social).toBe('Agência de Turismo ABC LTDA')
    expect(parceiro.comissao_padrao).toBe(10)
  })

  it('deve lançar erro se razão social for inválida', () => {
    expect(
      () =>
        new ParceiroComercial({
          id: 'parceiro-1',
          hotel_id: 'hotel-1',
          tipo_parceiro: 'agencia_viagens',
          tipo_pessoa: 'PJ',
          razao_social: ' ',
          modelo_tarifario: 'comissionada',
          comissao_padrao: 10,
          politica_faturamento: 'prepago',
          prazo_pagamento_dias: 0,
          limite_credito: 0,
          allotment_quartos: 0,
          status: 'ativo',
          criado_em: new Date(),
          atualizado_em: new Date(),
        })
    ).toThrow(ParceiroComercialValidationError)
  })

  it('deve lançar erro se comissão padrão for negativa ou maior que 100', () => {
    expect(
      () =>
        new ParceiroComercial({
          id: 'parceiro-1',
          hotel_id: 'hotel-1',
          tipo_parceiro: 'agencia_viagens',
          tipo_pessoa: 'PJ',
          razao_social: 'Agência Teste',
          documento: '11222333000181',
          modelo_tarifario: 'comissionada',
          comissao_padrao: -5,
          politica_faturamento: 'prepago',
          prazo_pagamento_dias: 0,
          limite_credito: 0,
          allotment_quartos: 0,
          status: 'ativo',
          criado_em: new Date(),
          atualizado_em: new Date(),
        })
    ).toThrow(ParceiroComercialValidationError)
  })

  describe('endereço: CEP e cmun pela flag endereco_estrangeiro', () => {
    const base_props = {
      id: 'parceiro-1',
      hotel_id: 'hotel-1',
      tipo_parceiro: 'agencia_viagens' as const,
      tipo_pessoa: 'PJ' as const,
      razao_social: 'Agência de Turismo ABC LTDA',
      documento: '11222333000181',
      modelo_tarifario: 'comissionada' as const,
      comissao_padrao: 10,
      politica_faturamento: 'faturado' as const,
      prazo_pagamento_dias: 15,
      limite_credito: 10000,
      allotment_quartos: 2,
      status: 'ativo' as const,
      criado_em: new Date('2026-01-01T00:00:00.000Z'),
      atualizado_em: new Date('2026-01-01T00:00:00.000Z'),
    }

    it('armazena o CEP brasileiro só com dígitos e mantém o cmun', () => {
      const parceiro = new ParceiroComercial({
        ...base_props,
        cep: '01310-930',
        endereco_estrangeiro: false,
        cmun: '3550308',
      })

      expect(parceiro.cep).toBe('01310930')
      expect(parceiro.endereco_estrangeiro).toBe(false)
      expect(parceiro.cmun).toBe('3550308')
    })

    it('assume endereco_estrangeiro false e cmun null quando omitidos', () => {
      const parceiro = new ParceiroComercial({ ...base_props, cep: '01310930' })

      expect(parceiro.endereco_estrangeiro).toBe(false)
      expect(parceiro.cmun).toBeNull()
    })

    it('rejeita CEP brasileiro sem 8 dígitos', () => {
      expect(
        () =>
          new ParceiroComercial({
            ...base_props,
            cep: '1310-930',
            endereco_estrangeiro: false,
          })
      ).toThrow('CEP deve ter 8 dígitos.')
    })

    it('mantém código postal estrangeiro e salva cmun como null', () => {
      const parceiro = new ParceiroComercial({
        ...base_props,
        cep: ' 1000-001 ',
        endereco_estrangeiro: true,
        cmun: '3550308',
      })

      expect(parceiro.cep).toBe('1000-001')
      expect(parceiro.endereco_estrangeiro).toBe(true)
      expect(parceiro.cmun).toBeNull()
    })

    it('rejeita código postal estrangeiro com mais de 10 caracteres', () => {
      expect(
        () =>
          new ParceiroComercial({
            ...base_props,
            cep: 'SW1A 1AA 12',
            endereco_estrangeiro: true,
          })
      ).toThrow('Código postal deve ter no máximo 10 caracteres.')
    })

    it('rejeita cmun fora do padrão de 7 dígitos', () => {
      expect(
        () =>
          new ParceiroComercial({
            ...base_props,
            cep: '01310930',
            cmun: '12345678',
          })
      ).toThrow('Código IBGE do município inválido.')
    })

    it('o estrangeiro do parceiro não decide a regra do CEP do endereço', () => {
      const parceiro = new ParceiroComercial({
        ...base_props,
        estrangeiro: true,
        documento: null,
        cep: '01310-930',
        endereco_estrangeiro: false,
      })

      expect(parceiro.cep).toBe('01310930')
    })
  })
})

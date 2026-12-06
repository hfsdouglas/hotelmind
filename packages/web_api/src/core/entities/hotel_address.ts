import type { HotelAddress as HotelAddressData } from '@hotelmind/contracts'
import { normalize_address_cep } from '@/core/entities/address_cep'
import { AddressValidationError } from '@/core/errors/address_errors'

export class HotelAddress {
  readonly cep: string
  readonly logradouro: string
  readonly numero: string
  readonly complemento: string | null
  readonly bairro: string
  readonly cidade: string
  readonly estado: string
  readonly pais: string
  readonly estrangeiro: boolean
  readonly cmun: string | null

  constructor(props: HotelAddressData) {
    const { cep, estrangeiro, cmun } = normalize_address_cep(props)
    if (!cep) throw new AddressValidationError('CEP obrigatório.')

    this.cep = cep
    this.estrangeiro = estrangeiro
    this.cmun = cmun
    this.logradouro = props.logradouro
    this.numero = props.numero
    this.complemento = props.complemento
    this.bairro = props.bairro
    this.cidade = props.cidade
    this.estado = props.estado
    this.pais = props.pais
  }
}

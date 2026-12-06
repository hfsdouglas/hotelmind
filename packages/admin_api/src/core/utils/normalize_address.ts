import type { Address } from '@/core/entities/address'
import { normalize_address_cep } from '@/core/entities/address_cep'
import { AddressValidationError } from '@/core/errors/address_errors'

/** CEP as digits only; a Brazilian state as its 2-letter code. */
export function normalize_address(address: Address): Address {
  const { cep, estrangeiro, cmun } = normalize_address_cep(address)
  if (!cep) throw new AddressValidationError('CEP obrigatório.')
  if (!estrangeiro && !/^[A-Za-z]{2}$/.test(address.estado)) {
    throw new AddressValidationError('Estado deve ser a sigla com 2 letras.')
  }
  return {
    ...address,
    cep,
    estrangeiro,
    cmun,
    estado: estrangeiro ? address.estado : address.estado.toUpperCase(),
  }
}

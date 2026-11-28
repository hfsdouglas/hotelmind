import type { GuestAddress, SaveFichaPayload } from '@hotelmind/contracts'
import { normalize_guest_input } from '@/core/entities/guest'
import { merge_guest_address } from '@/core/entities/guest_address'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'
import { GuestValidationError } from '@/core/errors/guest_errors'
import { ReservaValidationError } from '@/core/errors/reserva_errors'
import type { IGuestAddressRepository } from '@/core/repositories/guest_addresses/guest_address.repository'
import type { IGuestRepository } from '@/core/repositories/guests/guest.repository'

function pick<T>(value: T | undefined, current: T): T {
  return value !== undefined ? value : current
}

/** Runs a guest rule and reports its failure as a ficha validation error. */
function as_ficha_error<T>(run: () => T): T {
  try {
    return run()
  } catch (err) {
    if (err instanceof GuestValidationError) {
      throw new ReservaValidationError(err.message)
    }
    throw err
  }
}

/**
 * The FNRH address lives in the guest registry (`hospedes_enderecos`): a ficha
 * that saves an address is linked to a guest of the reservation's hotel,
 * found by document or created from the ficha's name and document.
 */
export class FichaGuestAddressService {
  constructor(
    private readonly guest_repository: IGuestRepository,
    private readonly address_repository: IGuestAddressRepository
  ) {}

  /**
   * Validates the address the save carries over the ficha's current address,
   * before anything is written. Returns null when it carries no address field.
   * Throws ReservaValidationError or AddressValidationError.
   */
  merge(current: ReservaHospede, dados: SaveFichaPayload): GuestAddress | null {
    const address = as_ficha_error(() =>
      merge_guest_address(
        {
          logradouro: dados.logradouro,
          numero_endereco: dados.numero_endereco,
          complemento: dados.complemento,
          bairro: dados.bairro,
          cidade: dados.cidade,
          estado: dados.estado,
          cep: dados.cep,
          estrangeiro: dados.endereco_estrangeiro,
          cmun: dados.cmun,
          pais_residencia: dados.pais_residencia,
        },
        current.hospede_id ? to_guest_address(current) : null
      )
    )
    if (address && !current.hospede_id && !this.name_of(current, dados)) {
      throw new ReservaValidationError(
        'Informe o nome completo para salvar o endereço.'
      )
    }
    return address
  }

  /** Links the ficha to a guest (when not linked yet) and saves the address. Returns the guest id. */
  async save(
    hotel_id: string,
    current: ReservaHospede,
    dados: SaveFichaPayload,
    address: GuestAddress
  ): Promise<string> {
    const guest_id =
      current.hospede_id ??
      (await this.find_or_create_guest(hotel_id, current, dados))
    const updated = await this.address_repository.update(
      hotel_id,
      guest_id,
      address
    )
    if (!updated) {
      await this.address_repository.create(hotel_id, guest_id, address)
    }
    return guest_id
  }

  private name_of(current: ReservaHospede, dados: SaveFichaPayload) {
    return pick(dados.nome_completo, current.nome_completo)?.trim() || null
  }

  private async find_or_create_guest(
    hotel_id: string,
    current: ReservaHospede,
    dados: SaveFichaPayload
  ): Promise<string> {
    const tipo_documento = pick(dados.tipo_documento, current.tipo_documento)
    const numero_documento = pick(
      dados.numero_documento,
      current.numero_documento
    )
    const has_document = Boolean(tipo_documento && numero_documento?.trim())
    const { endereco: _endereco, ...data } = as_ficha_error(() =>
      normalize_guest_input({
        nome_completo: this.name_of(current, dados) ?? '',
        ...(has_document ? { tipo_documento, numero_documento } : {}),
      })
    )

    if (data.tipo_documento && data.numero_documento) {
      const existing = await this.guest_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (existing) return existing.id
    }
    const guest = await this.guest_repository.create(hotel_id, data)
    return guest.id
  }
}

/** The save payload without the address keys (they go to the guest address). */
export function omit_ficha_address(dados: SaveFichaPayload) {
  const {
    logradouro: _logradouro,
    numero_endereco: _numero_endereco,
    complemento: _complemento,
    bairro: _bairro,
    cidade: _cidade,
    estado: _estado,
    cep: _cep,
    endereco_estrangeiro: _endereco_estrangeiro,
    cmun: _cmun,
    pais_residencia: _pais_residencia,
    concluir: _concluir,
    ...ficha
  } = dados
  return ficha
}

function to_guest_address(ficha: ReservaHospede): GuestAddress {
  return {
    logradouro: ficha.logradouro,
    numero_endereco: ficha.numero_endereco,
    complemento: ficha.complemento,
    bairro: ficha.bairro,
    cidade: ficha.cidade,
    estado: ficha.estado,
    cep: ficha.cep,
    pais_residencia: ficha.pais_residencia,
    estrangeiro: ficha.endereco_estrangeiro,
    cmun: ficha.cmun,
  }
}

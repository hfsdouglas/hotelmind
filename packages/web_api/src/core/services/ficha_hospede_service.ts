import type {
  FichaFnrh,
  HospedeEndereco,
  HospedeInput,
  SaveFichaPayload,
} from '@hotelmind/contracts'
import {
  type HospedeData,
  normalize_hospede_input,
} from '@/core/entities/hospede'
import { merge_hospede_endereco } from '@/core/entities/hospede_endereco'
import type { ReservaHospede } from '@/core/entities/reserva_hospede'
import {
  HospedeDocumentConflictError,
  HospedeValidationError,
} from '@/core/errors/hospede_errors'
import { ReservaValidationError } from '@/core/errors/reserva_errors'
import type { IHospedeEnderecoRepository } from '@/core/repositories/hospede_enderecos/hospede_endereco.repository'
import type {
  HospedeRecord,
  IHospedeRepository,
} from '@/core/repositories/hospedes/hospede.repository'

const PERSONAL_FIELDS = [
  'nome_completo',
  'nacionalidade',
  'data_nascimento',
  'sexo',
  'profissao',
  'tipo_documento',
  'numero_documento',
  'telefone',
  'email',
] as const

/** Runs a guest rule and reports its failure as a ficha validation error. */
function as_ficha_error<T>(run: () => T): T {
  try {
    return run()
  } catch (err) {
    if (err instanceof HospedeValidationError) {
      throw new ReservaValidationError(err.message)
    }
    throw err
  }
}

function pick<T>(value: T | undefined, current: T): T {
  return value !== undefined ? value : current
}

/** A ficha save resolved against the guest registry, before any write. */
export interface FichaHospedePlan {
  hotel_id: string
  /** Guest to update; null when a new guest will be created. */
  hospede_id: string | null
  data: Omit<HospedeData, 'endereco'>
  /** Address to write; null when the save touches no address field. */
  address: HospedeEndereco | null
  /** The ficha after the save: guest record + address + stay data + payload. */
  merged: Partial<FichaFnrh>
}

/**
 * The personal FNRH data and the address live only in the guest registry
 * (`hospedes`/`hospedes_enderecos`); a ficha save writes them there (RF21):
 * a linked position updates its guest (merge over the current record); an
 * empty one links the guest of the hotel with the same document or creates
 * one. A document of another guest throws HospedeDocumentConflictError (RF22).
 */
export class FichaHospedeService {
  constructor(
    private readonly hospede_repository: IHospedeRepository,
    private readonly address_repository: IHospedeEnderecoRepository
  ) {}

  /** Resolves the guest and normalizes the data; writes nothing. */
  async plan(
    hotel_id: string,
    current: ReservaHospede | null,
    dados: SaveFichaPayload
  ): Promise<FichaHospedePlan> {
    const linked_id = current?.hospede_id ?? null
    let base: HospedeRecord | null = linked_id
      ? await this.hospede_repository.find_by_id(hotel_id, linked_id)
      : null

    if (!base) {
      if (!dados.nome_completo?.trim()) {
        throw new ReservaValidationError('Informe o nome completo do hóspede.')
      }
      base = await this.find_by_document(hotel_id, dados)
    }

    const input: Record<string, unknown> = {}
    for (const field of PERSONAL_FIELDS) {
      input[field] = pick(dados[field], base?.[field] ?? null)
    }
    const { endereco: _endereco, ...data } = as_ficha_error(() =>
      normalize_hospede_input({
        ...(input as Omit<HospedeInput, 'nome_completo'>),
        nome_completo: (input.nome_completo as string | null) ?? '',
      })
    )

    if (data.tipo_documento && data.numero_documento) {
      const owner = await this.hospede_repository.find_by_document(
        hotel_id,
        data.tipo_documento,
        data.numero_documento
      )
      if (owner && owner.id !== base?.id) {
        throw new HospedeDocumentConflictError()
      }
    }

    const current_address = base
      ? await this.address_repository.find_by_hospede_id(hotel_id, base.id)
      : null
    const address = as_ficha_error(() =>
      merge_hospede_endereco(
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
        current_address
      )
    )
    const final_address = address ?? current_address

    const merged: Partial<FichaFnrh> = {
      ...data,
      logradouro: final_address?.logradouro ?? null,
      numero_endereco: final_address?.numero_endereco ?? null,
      complemento: final_address?.complemento ?? null,
      bairro: final_address?.bairro ?? null,
      cidade: final_address?.cidade ?? null,
      estado: final_address?.estado ?? null,
      cep: final_address?.cep ?? null,
      endereco_estrangeiro: final_address?.estrangeiro ?? false,
      cmun: final_address?.cmun ?? null,
      pais_residencia: final_address?.pais_residencia ?? null,
      motivo_viagem: pick(dados.motivo_viagem, current?.motivo_viagem ?? null),
      meio_transporte: pick(
        dados.meio_transporte,
        current?.meio_transporte ?? null
      ),
      responsavel_posicao: pick(
        dados.responsavel_posicao,
        current?.responsavel_posicao ?? null
      ),
    }

    return { hotel_id, hospede_id: base?.id ?? null, data, address, merged }
  }

  /** Writes the plan (guest + address). Returns the guest id. */
  async apply(plan: FichaHospedePlan): Promise<string> {
    const { hotel_id } = plan
    let hospede_id = plan.hospede_id
    if (hospede_id) {
      await this.hospede_repository.update(hotel_id, hospede_id, plan.data)
    } else {
      hospede_id = (await this.hospede_repository.create(hotel_id, plan.data))
        .id
    }
    if (plan.address) {
      const updated = await this.address_repository.update(
        hotel_id,
        hospede_id,
        plan.address
      )
      if (!updated) {
        await this.address_repository.create(hotel_id, hospede_id, plan.address)
      }
    }
    return hospede_id
  }

  /** plan + apply, without the reservation-level checks. */
  async save(
    hotel_id: string,
    current: ReservaHospede | null,
    dados: SaveFichaPayload
  ): Promise<string> {
    return this.apply(await this.plan(hotel_id, current, dados))
  }

  private async find_by_document(
    hotel_id: string,
    dados: SaveFichaPayload
  ): Promise<HospedeRecord | null> {
    if (!dados.tipo_documento || !dados.numero_documento?.trim()) return null
    const normalized = as_ficha_error(() =>
      normalize_hospede_input({
        nome_completo: dados.nome_completo ?? '',
        tipo_documento: dados.tipo_documento,
        numero_documento: dados.numero_documento,
      })
    )
    if (!normalized.tipo_documento || !normalized.numero_documento) return null
    return this.hospede_repository.find_by_document(
      hotel_id,
      normalized.tipo_documento,
      normalized.numero_documento
    )
  }
}

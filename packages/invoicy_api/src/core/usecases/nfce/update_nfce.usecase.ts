// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'

// Broker
import { publish_nfce_created } from '@/broker/messages/nfce/nfce_created'

// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'
import {
  NfceNotEditableError,
  NfceNotFoundError,
} from '@/core/errors/nfce_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type {
  NfceRepository,
  NfceRequest,
} from '@/core/repositories/nfce/nfce.repository'

// `pendente` entra para a nota sem resultado da SEFAZ (ex.: duplicidade de número).
const status_editaveis = ['salva', 'pendente', 'rejeitada']

export class UpdateNfceUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(
    id: string,
    body: Partial<Omit<NfceRequest, 'itens'>> & { emitente_id: string }
  ) {
    const { emitente_id, ...data } = body

    const nfce = await this.nfce_repository.find_by_id(id, emitente_id)

    if (!nfce) {
      throw new NfceNotFoundError()
    }

    // Nota já enviada à SEFAZ não pode mais ser alterada.
    if (!status_editaveis.includes(nfce.status)) {
      throw new NfceNotEditableError(nfce.status)
    }

    const emitente =
      await this.emitente_repository.find_by_emitente_id(emitente_id)

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    // A SEFAZ rejeita data de emissão atrasada, então a nota ganha a data do reenvio.
    const data_emissao = new Date()

    const numero = data.numero ?? nfce.numero

    // A chave contém a data de emissão e o número, então é gerada de novo.
    const chave = DocNFe.getChaveAcesso({
      uf: emitente.estado,
      data_emissao,
      cnpj: emitente.cnpj,
      serie: nfce.serie,
      numero,
      codigo_numerico: nfce.codigo_numerico,
    })

    const nfce_atualizada = await this.nfce_repository.update(id, emitente_id, {
      ...data,
      data_emissao,
      chave,
      status: 'salva',
    })

    // A nota volta para a fila de emissão.
    await publish_nfce_created(nfce_atualizada)

    return nfce_atualizada
  }
}

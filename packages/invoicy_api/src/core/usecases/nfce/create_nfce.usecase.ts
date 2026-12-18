// NFC-e
import { DocNFe } from '@/app/classes/DocNFCe'
import { gerar_codigo_numerico } from '@/app/utils/codigo_numerico'

// Broker
import { publish_nfce_created } from '@/broker/messages/nfce/nfce_created'
// Entities
import type { PagamentoType } from '@/core/entities/nfce'
// Errors
import { EmitenteNotFoundError } from '@/core/errors/emitente_errors'

// Repositories
import type { EmitenteRepository } from '@/core/repositories/emitente/emitente.repository'
import type {
  NfceRepository,
  NfceRequest,
} from '@/core/repositories/nfce/nfce.repository'

export class CreateNfceUseCase {
  constructor(
    private readonly nfce_repository: NfceRepository,
    private readonly emitente_repository: EmitenteRepository
  ) {}

  async execute(body: Omit<NfceRequest, 'pagamentos' | 'data_emissao'>) {
    const emitente = await this.emitente_repository.find_by_emitente_id(
      body.emitente_id
    )

    if (!emitente) {
      throw new EmitenteNotFoundError()
    }

    // A SEFAZ rejeita data de emissão atrasada, então ela é a do momento da criação.
    const data_emissao = new Date()

    // A chave é salva na criação para não mudar quando a nota for reenviada.
    const codigo_numerico = gerar_codigo_numerico(body.numero)
    const chave = DocNFe.getChaveAcesso({
      uf: emitente.estado,
      data_emissao,
      cnpj: emitente.cnpj,
      serie: body.serie,
      numero: body.numero,
      codigo_numerico,
    })

    // A nota é emitida sem pagamento (forma 90, valor zero).
    const pagamentos: PagamentoType[] = [{ forma: '90', valor: 0 }]

    const nfce_data = {
      ...body,
      data_emissao,
      pagamentos,
      chave,
      codigo_numerico,
      status: 'salva' as const,
    }

    const nfce = await this.nfce_repository.create(nfce_data)

    await publish_nfce_created(nfce)

    return nfce
  }
}

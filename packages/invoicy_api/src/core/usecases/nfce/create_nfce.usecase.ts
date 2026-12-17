import type {
  NfceRepository,
  NfceRequest,
} from '@/core/repositories/nfce/nfce.repository'

export class CreateNfceUseCase {
  constructor(private readonly nfce_repository: NfceRepository) {}

  async execute(body: NfceRequest) {
    const nfce_data: NfceRequest = {
      ...body,
      status: 'salva',
    }

    const nfce = await this.nfce_repository.create(nfce_data)

    return nfce
  }
}

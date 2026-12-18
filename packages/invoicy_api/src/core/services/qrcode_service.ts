import { gerar_qrcode_data_url } from '@/lib/qrcode'

export interface QrCodeProvider {
  gerar_data_url(conteudo: string): Promise<string>
}

const default_provider: QrCodeProvider = {
  gerar_data_url: gerar_qrcode_data_url,
}

export class QrCodeService {
  constructor(private readonly provider: QrCodeProvider = default_provider) {}

  /** Devolve a imagem do QR Code como data URL (PNG) do conteúdo informado. */
  gerar_imagem(conteudo: string): Promise<string> {
    return this.provider.gerar_data_url(conteudo)
  }
}

import QRCode from 'qrcode'

/** Gera a imagem do QR Code como data URL (PNG). */
export function gerar_qrcode_data_url(conteudo: string): Promise<string> {
  return QRCode.toDataURL(conteudo, { margin: 0, width: 300 })
}

export const FOTO_PERFIL_MAX_BYTES = 1_048_576
export const FOTO_PERFIL_TIPOS = ['image/png', 'image/jpeg', 'image/webp']
export const FOTO_PERFIL_ACCEPT = FOTO_PERFIL_TIPOS.join(',')

export function validar_foto_perfil(file: File): string | null {
  if (!FOTO_PERFIL_TIPOS.includes(file.type)) {
    return 'Formato inválido. Use PNG, JPEG ou WEBP.'
  }
  if (file.size > FOTO_PERFIL_MAX_BYTES) {
    return 'A foto deve ter no máximo 1 MB.'
  }
  return null
}

export function ler_arquivo_como_data_url(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

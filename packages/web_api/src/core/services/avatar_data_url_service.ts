import { AvatarInvalidoError } from '@/core/errors/perfil_errors'

export const AVATAR_MAX_BYTES = 1_048_576
export const AVATAR_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const

const AVATAR_DATA_URL_PATTERN =
  /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/

export function assert_valid_avatar_data_url(value: string): void {
  const match = AVATAR_DATA_URL_PATTERN.exec(value)
  if (!match) {
    throw new AvatarInvalidoError('Formato inválido. Use PNG, JPEG ou WEBP.')
  }

  const base64 = match[1]
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  const decoded_bytes = Math.floor((base64.length * 3) / 4) - padding
  if (decoded_bytes > AVATAR_MAX_BYTES) {
    throw new AvatarInvalidoError('A foto deve ter no máximo 1 MB.')
  }
}

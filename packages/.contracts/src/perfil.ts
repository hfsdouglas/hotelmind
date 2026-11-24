/** Authenticated user's own profile (web "Meu perfil"). */
export interface Perfil {
  id: string
  nome_completo: string
  email: string
  /** Base64 data URL (png | jpeg | webp); null when the user has no photo. */
  avatar: string | null
}

/**
 * PUT /perfil body. Omit `avatar` to keep it, send null to remove it.
 * Password fields are all-or-none.
 */
export interface UpdatePerfilPayload {
  avatar?: string | null
  senha_atual?: string
  nova_senha?: string
  confirmacao_nova_senha?: string
}

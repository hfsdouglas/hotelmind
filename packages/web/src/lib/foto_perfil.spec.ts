import { describe, expect, it } from 'vitest'
import { ler_arquivo_como_data_url, validar_foto_perfil } from './foto_perfil'

const MAX = 1_048_576
const MSG_FORMATO = 'Formato inválido. Use PNG, JPEG ou WEBP.'
const MSG_TAMANHO = 'A foto deve ter no máximo 1 MB.'

function make_file(type: string, bytes: number, name = 'foto') {
  return new File([new Uint8Array(bytes)], name, { type })
}

describe('validar_foto_perfil', () => {
  it.each([
    'image/png',
    'image/jpeg',
    'image/webp',
  ])('accepts %s up to 1,048,576 bytes', type => {
    expect(validar_foto_perfil(make_file(type, MAX))).toBeNull()
  })

  it('accepts a small file', () => {
    expect(validar_foto_perfil(make_file('image/png', 10))).toBeNull()
  })

  it('rejects 1,048,577 bytes with the size message', () => {
    expect(validar_foto_perfil(make_file('image/png', MAX + 1))).toBe(
      MSG_TAMANHO
    )
  })

  it.each([
    'image/gif',
    'image/svg+xml',
    'application/pdf',
  ])('rejects %s with the format message', type => {
    expect(validar_foto_perfil(make_file(type, 10))).toBe(MSG_FORMATO)
  })
})

describe('ler_arquivo_como_data_url', () => {
  it('resolves to a base64 data URL of the file', async () => {
    const file = new File([new Uint8Array([1, 2, 3])], 'a.png', {
      type: 'image/png',
    })

    const url = await ler_arquivo_como_data_url(file)

    expect(url).toMatch(/^data:image\/png;base64,/)
    expect(url).toBe('data:image/png;base64,AQID')
  })
})

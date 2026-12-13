// Criptografia reversível (AES-256-GCM). Não usa o bcrypt, que só gera hash.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { ENCRYPTION_KEY } from '@/config/env'

const ALGORITHM = 'aes-256-gcm'
const key = Buffer.from(ENCRYPTION_KEY, 'hex')

/** Devolve `iv:tag:conteudo`, cada parte em base64. */
export function encrypt(value: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const content = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])

  return [iv, cipher.getAuthTag(), content]
    .map(part => part.toString('base64'))
    .join(':')
}

/** Lança erro se o valor foi alterado ou criptografado com outra chave. */
export function decrypt(value: string): string {
  const [iv, tag, content] = value
    .split(':')
    .map(part => Buffer.from(part, 'base64'))

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: 16 })
  decipher.setAuthTag(tag)

  return Buffer.concat([decipher.update(content), decipher.final()]).toString(
    'utf8'
  )
}

import { randomInt } from 'node:crypto'

// Valores que a SEFAZ rejeita (regra B03-10, rejeição 897).
const CODIGOS_PROIBIDOS = new Set([
  '00000000',
  '11111111',
  '22222222',
  '33333333',
  '44444444',
  '55555555',
  '66666666',
  '77777777',
  '88888888',
  '99999999',
  '12345678',
  '23456789',
  '34567890',
  '45678901',
  '56789012',
  '67890123',
  '78901234',
  '89012345',
  '90123456',
  '01234567',
])

/**
 * Sorteia o código numérico (tag cNF) que compõe a chave de acesso. Deve ser
 * gerado uma única vez por nota, para a chave não mudar na retransmissão.
 *
 * @param numero - Número da nota (tag nNF), que o código não pode repetir.
 * @returns 8 dígitos.
 */
export function gerar_codigo_numerico(numero: number): string {
  let codigo: string

  do {
    codigo = String(randomInt(100_000_000)).padStart(8, '0')
  } while (CODIGOS_PROIBIDOS.has(codigo) || Number(codigo) === numero)

  return codigo
}

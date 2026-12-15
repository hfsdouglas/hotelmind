// Tipos
import type { ChaveAcessoData } from '@/app/types/chave_acesso'

// Utils
import { format_data_hora, UFS } from '@/app/utils/uf'

/**
 * Monta a chave de acesso da NF-e e da NFC-e.
 *
 * @param data - Campos que compõem a chave.
 * @returns Os 44 caracteres da chave. O último é o dígito verificador (tag cDV).
 * @example
 * gerar_chave_acesso({ uf: 'PR', modelo: '65', serie: 1, numero: 42, ... })
 * // '41261212345678000195650010000000421735076726'
 */
export function gerar_chave_acesso(data: ChaveAcessoData): string {
  const codigo_uf = UFS[data.uf].codigo

  // Ano e mês (AAMM) da emissão, no horário local do emitente.
  const data_hora = format_data_hora(data.data_emissao, data.uf)
  const ano_mes = data_hora.slice(2, 4) + data_hora.slice(5, 7)

  const chave_sem_digito = [
    codigo_uf,
    ano_mes,
    data.cnpj,
    data.modelo,
    String(data.serie).padStart(3, '0'),
    String(data.numero).padStart(9, '0'),
    data.tipo_emissao,
    data.codigo_numerico,
  ].join('')

  // Módulo 11, com pesos de 2 a 9 da direita para a esquerda. No CNPJ
  // alfanumérico o valor de cada caractere é o código ASCII menos 48.
  let soma = 0
  let peso = 2

  for (let posicao = chave_sem_digito.length - 1; posicao >= 0; posicao--) {
    const valor = chave_sem_digito.charCodeAt(posicao) - 48

    soma += valor * peso
    peso++

    if (peso > 9) {
      peso = 2
    }
  }

  const resto = soma % 11
  let digito = 11 - resto

  if (resto === 0 || resto === 1) {
    digito = 0
  }

  return `${chave_sem_digito}${digito}`
}

import type { PdvAdicional, PdvConta } from '@/types/pdv'

export const TAXA_SERVICO_PERCENTUAL = 10

export function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100
}

export function preco_unitario(
  preco_base: number,
  adicionais: PdvAdicional[]
): number {
  return arredondar(
    preco_base + adicionais.reduce((soma, a) => soma + a.preco, 0)
  )
}

export function calcular_conta(
  subtotais: number[],
  taxa_servico_percentual = TAXA_SERVICO_PERCENTUAL,
  desconto = 0
): PdvConta {
  const subtotal = arredondar(subtotais.reduce((soma, v) => soma + v, 0))
  const taxa_servico = arredondar((subtotal * taxa_servico_percentual) / 100)
  return {
    subtotal,
    taxa_servico_percentual,
    taxa_servico,
    desconto,
    total: arredondar(subtotal + taxa_servico - desconto),
  }
}

/** `94` -> `94,00` (no currency symbol, used on thermal receipts). */
export function formatar_valor_cupom(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatar_hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatar_data_hora(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR')} · ${formatar_hora(iso)}`
}

export function formatar_chave_acesso(chave: string): string {
  return chave.replace(/(\d{4})(?=\d)/g, '$1 ')
}

/** `12/12 18:26:14` (event timeline). */
export function formatar_evento_data(iso: string): string {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
  const hora = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  return `${dia} ${hora}`
}

/** `12/12/2026 18:26`. */
export function formatar_data_hora_simples(iso: string): string {
  return formatar_data_hora(iso).replace(' · ', ' ')
}

/** `Lucas Ferreira` -> `LUCAS F.` */
export function operador_curto(nome: string): string {
  const [primeiro, ...resto] = nome.split(' ')
  const ultimo = resto[resto.length - 1]
  return `${primeiro}${ultimo ? ` ${ultimo[0]}.` : ''}`.toUpperCase()
}

export interface MontarObservacoesConversaoInput {
  observacoes?: string | null
  quantidade_pets: number
  cupom_desconto?: string | null
}

export function montar_observacoes_conversao(
  input: MontarObservacoesConversaoInput
): string | null {
  const linhas: string[] = []

  const observacoes = input.observacoes?.trim()
  if (observacoes) linhas.push(observacoes)
  if (input.quantidade_pets > 0) linhas.push(`Pets: ${input.quantidade_pets}`)

  const cupom = input.cupom_desconto?.trim()
  if (cupom) linhas.push(`Cupom: ${cupom}`)

  return linhas.length > 0 ? linhas.join('\n') : null
}

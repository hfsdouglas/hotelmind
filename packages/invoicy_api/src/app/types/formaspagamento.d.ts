/** Meios de pagamento (tag tPag). */
export type NFCeFormaPagamento =
  | '01' // Dinheiro
  | '02' // Cheque
  | '03' // Cartão de crédito
  | '04' // Cartão de débito
  | '05' // Crédito loja
  | '10' // Vale alimentação
  | '11' // Vale refeição
  | '12' // Vale presente
  | '13' // Vale combustível
  | '15' // Boleto bancário
  | '16' // Depósito bancário
  | '17' // PIX
  | '18' // Transferência bancária, carteira digital
  | '19' // Programa de fidelidade, cashback, crédito virtual
  | '90' // Sem pagamento
  | '91' // Pagamento posterior
  | '99' // Outros

/** Bandeira do cartão (tag tBand). */
export type NFCeBandeira =
  | '01' // Visa
  | '02' // Mastercard
  | '03' // American Express
  | '04' // Sorocred
  | '05' // Diners Club
  | '06' // Elo
  | '07' // Hipercard
  | '08' // Aura
  | '09' // Cabal
  | '99' // Outros

export interface NFCePagamento {
  /** 0 = à vista, 1 = a prazo (tag indPag). */
  indicador?: 0 | 1
  forma: NFCeFormaPagamento
  valor: number
  /** Obrigatório para cartão de crédito, débito e PIX. */
  cartao?: {
    /** 1 = integrado ao sistema (TEF), 2 = não integrado (POS). */
    tipo_integracao: 1 | 2
    cnpj?: string
    bandeira?: NFCeBandeira
    autorizacao?: string
  }
}

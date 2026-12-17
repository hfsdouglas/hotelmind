/** Origem da mercadoria (tag orig). */
export type NFCeOrigem = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/** Modalidade de determinação da base de cálculo do ICMS (tag modBC). */
export type NFCeModalidadeBC = 0 | 1 | 2 | 3

/** ICMS do regime normal (CRT 3), informado por CST. */
export type NFCeICMSRegimeNormal =
  | {
      cst: '00'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      base_calculo: number
      aliquota: number
      valor: number
    }
  | {
      cst: '20'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      reducao_bc: number
      base_calculo: number
      aliquota: number
      valor: number
    }
  | { cst: '40' | '41' | '60'; origem: NFCeOrigem }

/** ICMS do Simples Nacional (CRT 1 e 2), informado por CSOSN. */
export type NFCeICMSSimplesNacional =
  | { csosn: '102' | '103' | '300' | '400'; origem: NFCeOrigem }
  | {
      csosn: '500'
      origem: NFCeOrigem
      /** ICMS ST retido anteriormente (campos N26, N26a e N27). */
      st_retido?: { base_calculo: number; aliquota: number; valor: number }
      /** ICMS efetivo (grupo N33), exigido a critério da UF (N12a-60). */
      efetivo?: {
        reducao_bc: number
        base_calculo: number
        aliquota: number
        valor: number
      }
    }
  | {
      csosn: '900'
      origem: NFCeOrigem
      modalidade_bc: NFCeModalidadeBC
      base_calculo: number
      aliquota: number
      valor: number
    }

/** Grupos de ICMS aceitos na NFC-e (regras N12-30 e N12a-20). */
export type NFCeICMS = NFCeICMSRegimeNormal | NFCeICMSSimplesNacional

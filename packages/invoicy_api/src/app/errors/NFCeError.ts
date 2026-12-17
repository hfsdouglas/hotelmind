import type { NFCeCRT } from '@/app/types/crt'

export class NFCeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NFCeError'
  }
}

/** CRT 4 (MEI): sem orientação nos documentos atuais. */
export class NFCeMEIError extends NFCeError {
  constructor() {
    super(
      'NFC-e não suportada para o CRT 4 (MEI): o grupo de ICMS depende de orientação de NT futura.'
    )
    this.name = 'NFCeMEIError'
  }
}

/** CSOSN fora dos CRT 1 e 2, ou CST fora do CRT 3 (rejeições 590 e 591). */
export class NFCeICMSRegimeError extends NFCeError {
  constructor(
    readonly numero_item: number,
    crt: NFCeCRT
  ) {
    const esperado = crt === 3 ? 'CST' : 'CSOSN'

    super(`Item ${numero_item}: o CRT ${crt} exige ICMS com ${esperado}.`)
    this.name = 'NFCeICMSRegimeError'
  }
}

/** CFOP não permitido para o CSOSN ou CST do item (rejeições 386 e 382). */
export class NFCeCFOPError extends NFCeError {
  constructor(
    readonly numero_item: number,
    cfop: string,
    permitidos: string[]
  ) {
    super(
      `Item ${numero_item}: CFOP ${cfop} não permitido para o ICMS informado. Use ${permitidos.join(', ')}.`
    )
    this.name = 'NFCeCFOPError'
  }
}

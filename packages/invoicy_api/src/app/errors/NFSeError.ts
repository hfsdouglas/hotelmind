export class NFSeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NFSeError'
  }
}

/** Dado obrigatório da DPS não informado. */
export class NFSeCampoObrigatorioError extends NFSeError {
  constructor(readonly campo: string) {
    super(`Dado obrigatório da DPS não informado: ${campo}.`)
    this.name = 'NFSeCampoObrigatorioError'
  }
}

/** Sem tributação do ISSQN só cabe `tpRetISSQN` 1 (sem retenção). */
export class NFSeRetencaoError extends NFSeError {
  constructor(n_dps: number, trib_issqn: number) {
    super(
      `DPS ${n_dps}: ISSQN sem tributação (tribISSQN ${trib_issqn}) só admite tpRetISSQN 1.`
    )
    this.name = 'NFSeRetencaoError'
  }
}

/** Descontos acima do valor do serviço. */
export class NFSeDescontoError extends NFSeError {
  constructor(n_dps: number) {
    super(`DPS ${n_dps}: os descontos superam o valor do serviço.`)
    this.name = 'NFSeDescontoError'
  }
}

/** Total aproximado de tributos incompatível com a situação no Simples Nacional. */
export class NFSeTotTribError extends NFSeError {
  constructor(n_dps: number, motivo: string) {
    super(`DPS ${n_dps}: ${motivo}`)
    this.name = 'NFSeTotTribError'
  }
}

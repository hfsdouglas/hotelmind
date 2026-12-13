export const CRT = {
  SIMPLES_NACIONAL: 1,
  SIMPLES_EXCESSO_SUBLIMITE: 2,
  REGIME_NORMAL: 3,
  MEI: 4,
} as const

export type CRTType = (typeof CRT)[keyof typeof CRT]

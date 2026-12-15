/** Autorizadores da NF-e (modelo 55). */
export type AutorizadorNFe =
  | 'AM'
  | 'BA'
  | 'GO'
  | 'MG'
  | 'MS'
  | 'MT'
  | 'PE'
  | 'PR'
  | 'RS'
  | 'SP'
  | 'SVAN'
  | 'SVRS'

/** Autorizadores da NFC-e (modelo 65). */
export type AutorizadorNFCe =
  | 'AM'
  | 'GO'
  | 'MG'
  | 'MS'
  | 'MT'
  | 'PR'
  | 'RS'
  | 'SP'
  | 'SVRS'

/** Sefaz Virtuais de Contingência (SVC). */
export type AutorizadorContigencia = 'SVC-AN' | 'SVC-RS'

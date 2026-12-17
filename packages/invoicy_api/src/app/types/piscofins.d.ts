// CST do PIS e da COFINS: 01 e 02 por alíquota, 04 a 09 não tributado e 49 a 99
// outras operações. O CST 03 (por quantidade) não é suportado.
type CstPisCofinsAliquota = '01' | '02'
type CstPisCofinsNaoTributado = '04' | '05' | '06' | '07' | '08' | '09'
type CstPisCofinsOutros =
  | '49'
  | '50'
  | '51'
  | '52'
  | '53'
  | '54'
  | '55'
  | '56'
  | '60'
  | '61'
  | '62'
  | '63'
  | '64'
  | '65'
  | '66'
  | '67'
  | '70'
  | '71'
  | '72'
  | '73'
  | '74'
  | '75'
  | '98'
  | '99'

export type NFCePISCOFINS =
  | { cst: CstPisCofinsNaoTributado }
  | {
      cst: CstPisCofinsAliquota | CstPisCofinsOutros
      base_calculo: number
      aliquota: number
      valor: number
    }

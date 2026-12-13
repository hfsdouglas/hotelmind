/**
 * Sefaz Virtuais de Contingência (SVC): valem só para NF-e (modelo 55).
 * A NFC-e (modelo 65) usa contingência off-line (tpEmis = 9).
 */
export const AUTORIZADORES_CONTIGENCIA = {
  'SVC-AN': {
    1: 'https://www.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
    2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
  },
  'SVC-RS': {
    1: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
    2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
  },
} as const

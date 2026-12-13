import type {
  AUTORIZADORES_NFCE,
  AUTORIZADORES_NFE,
} from '@/config/autorizadores'
import type { AUTORIZADORES_CONTIGENCIA } from '@/config/autorizadores_contigencia'
import { CONSULTA } from '@/config/consulta'
import type { UF } from '@/utils/uf'

interface UFEndpoints {
  nfe: {
    autorizador: keyof typeof AUTORIZADORES_NFE
    consulta: (typeof CONSULTA)['nfe']
    contigencia: keyof typeof AUTORIZADORES_CONTIGENCIA
  }
  nfce: {
    autorizador: keyof typeof AUTORIZADORES_NFCE
    consulta: (typeof CONSULTA)['nfce'][UF]
  }
}

export const UF_ENDPOINTS: Record<UF, UFEndpoints> = {
  AC: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.AC,
    },
  },
  AL: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.AL,
    },
  },
  AM: {
    nfe: {
      autorizador: 'AM',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'AM',
      consulta: CONSULTA.nfce.AM,
    },
  },
  AP: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.AP,
    },
  },
  BA: {
    nfe: {
      autorizador: 'BA',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.BA,
    },
  },
  CE: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.CE,
    },
  },
  DF: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.DF,
    },
  },
  ES: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.ES,
    },
  },
  GO: {
    nfe: {
      autorizador: 'GO',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'GO',
      consulta: CONSULTA.nfce.GO,
    },
  },
  MA: {
    nfe: {
      autorizador: 'SVAN',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.MA,
    },
  },
  MG: {
    nfe: {
      autorizador: 'MG',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'MG',
      consulta: CONSULTA.nfce.MG,
    },
  },
  MS: {
    nfe: {
      autorizador: 'MS',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'MS',
      consulta: CONSULTA.nfce.MS,
    },
  },
  MT: {
    nfe: {
      autorizador: 'MT',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'MT',
      consulta: CONSULTA.nfce.MT,
    },
  },
  PA: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.PA,
    },
  },
  PB: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.PB,
    },
  },
  PE: {
    nfe: {
      autorizador: 'PE',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.PE,
    },
  },
  PI: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.PI,
    },
  },
  PR: {
    nfe: {
      autorizador: 'PR',
      contigencia: 'SVC-RS',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'PR',
      consulta: CONSULTA.nfce.PR,
    },
  },
  RJ: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.RJ,
    },
  },
  RN: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.RN,
    },
  },
  RO: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.RO,
    },
  },
  RR: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.RR,
    },
  },
  RS: {
    nfe: {
      autorizador: 'RS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'RS',
      consulta: CONSULTA.nfce.RS,
    },
  },
  SC: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.SC,
    },
  },
  SE: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.SE,
    },
  },
  SP: {
    nfe: {
      autorizador: 'SP',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SP',
      consulta: CONSULTA.nfce.SP,
    },
  },
  TO: {
    nfe: {
      autorizador: 'SVRS',
      contigencia: 'SVC-AN',
      consulta: CONSULTA.nfe,
    },
    nfce: {
      autorizador: 'SVRS',
      consulta: CONSULTA.nfce.TO,
    },
  },
}

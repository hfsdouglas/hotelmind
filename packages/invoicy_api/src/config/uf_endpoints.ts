import type { NFCeAmbiente } from '@hotelmind/contracts'
import type { AUTORIZADORES } from '@/config/autorizadores'
import type { AUTORIZADORES_CONTIGENCIA } from '@/config/autorizadores_contigencia'
import type { UF } from '@/utils/uf'

interface UFEndpoints {
  autorizador: keyof typeof AUTORIZADORES
  contigencia: keyof typeof AUTORIZADORES_CONTIGENCIA
  consulta: Record<NFCeAmbiente, { url_qrcode: string; url_chave: string }>
}

export const UF_ENDPOINTS: Record<UF, UFEndpoints> = {
  AC: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.sefaznet.ac.gov.br/nfce/qrcode',
        url_chave: 'www.sefaznet.ac.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.hml.sefaznet.ac.gov.br/nfce/qrcode',
        url_chave: 'www.sefaznet.ac.gov.br/nfce/consulta',
      },
    },
  },
  AL: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp',
        url_chave: 'www.sefaz.al.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp',
        url_chave: 'www.sefaz.al.gov.br/nfce/consulta',
      },
    },
  },
  AM: {
    autorizador: 'AM',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode:
          'https://sistemas.sefaz.am.gov.br/nfceweb/consultarNFCe.jsp',
        url_chave: 'www.sefaz.am.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode:
          'https://sistemas.sefaz.am.gov.br/nfceweb-hom/consultarNFCe.jsp',
        url_chave: 'www.sefaz.am.gov.br/nfce/consulta',
      },
    },
  },
  AP: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://www.sefaz.ap.gov.br/nfce/nfcep.php',
        url_chave: 'www.sefaz.ap.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://www.sefaz.ap.gov.br/nfcehml/nfce.php',
        url_chave: 'www.sefaz.ap.gov.br/nfce/consulta',
      },
    },
  },
  BA: {
    autorizador: 'SVRS',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://nfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx',
        url_chave: 'http://www.sefaz.ba.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://hnfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx',
        url_chave: 'http://hinternet.sefaz.ba.gov.br/nfce/consulta',
      },
    },
  },
  CE: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html',
        url_chave: 'www.sefaz.ce.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfceh.sefaz.ce.gov.br/pages/ShowNFCe.html',
        url_chave: 'www.sefaz.ce.gov.br/nfce/consulta',
      },
    },
  },
  DF: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.fazenda.df.gov.br/nfce/qrcode',
        url_chave: 'www.fazenda.df.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://dec.fazenda.df.gov.br/ConsultarNFCe.aspx',
        url_chave: 'www.fazenda.df.gov.br/nfce/consulta',
      },
    },
  },
  ES: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://app.sefaz.es.gov.br/ConsultaNFCe/qrcode.aspx',
        url_chave: 'www.sefaz.es.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode:
          'http://homologacao.sefaz.es.gov.br/ConsultaNFCe/qrcode.aspx',
        url_chave: 'www.sefaz.es.gov.br/nfce/consulta',
      },
    },
  },
  GO: {
    autorizador: 'GO',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode:
          'https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/danfeNFCe',
        url_chave: 'www.sefaz.go.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode:
          'https://nfewebhomolog.sefaz.go.gov.br/nfeweb/sites/nfce/danfeNFCe',
        url_chave:
          'www.nfce.go.gov.br/post/ver/214413/consulta-nfc-e-homologacao',
      },
    },
  },
  MA: {
    autorizador: 'SVRS',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://www.nfce.sefaz.ma.gov.br/portal/consultarNFCe.jsp',
        url_chave: 'www.sefaz.ma.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode:
          'http://www.hom.nfce.sefaz.ma.gov.br/portal/consultarNFCe.jsp',
        url_chave: 'www.sefaz.ma.gov.br/nfce/consulta',
      },
    },
  },
  MG: {
    autorizador: 'MG',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode:
          'https://portalsped.fazenda.mg.gov.br/portalnfce/sistema/qrcode.xhtml',
        url_chave: 'https://portalsped.fazenda.mg.gov.br/portalnfce',
      },
      2: {
        url_qrcode:
          'https://portalsped.fazenda.mg.gov.br/portalnfce/sistema/qrcode.xhtml',
        url_chave: 'https://hportalsped.fazenda.mg.gov.br/portalnfce',
      },
    },
  },
  MS: {
    autorizador: 'MS',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://www.dfe.ms.gov.br/nfce/qrcode',
        url_chave: 'http://www.dfe.ms.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.dfe.ms.gov.br/nfce/qrcode',
        url_chave: 'http://www.dfe.ms.gov.br/nfce/consulta',
      },
    },
  },
  MT: {
    autorizador: 'MT',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://www.sefaz.mt.gov.br/nfce/consultanfce',
        url_chave: 'http://www.sefaz.mt.gov.br/nfce/consultanfce',
      },
      2: {
        url_qrcode: 'http://homologacao.sefaz.mt.gov.br/nfce/consultanfce',
        url_chave: 'http://homologacao.sefaz.mt.gov.br/nfce/consultanfce',
      },
    },
  },
  PA: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode:
          'https://appnfc.sefa.pa.gov.br/portal/view/consultas/nfce/nfceForm.seam',
        url_chave: 'www.sefa.pa.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode:
          'https://appnfc.sefa.pa.gov.br/portal-homologacao/view/consultas/nfce/nfceForm.seam',
        url_chave: 'www.sefa.pa.gov.br/nfce/consulta',
      },
    },
  },
  PB: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.sefaz.pb.gov.br/nfce',
        url_chave: 'www.sefaz.pb.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.sefaz.pb.gov.br/nfcehom',
        url_chave: 'www.sefaz.pb.gov.br/nfcehom',
      },
    },
  },
  PE: {
    autorizador: 'SVRS',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://nfce.sefaz.pe.gov.br/nfce/consulta',
        url_chave: 'nfce.sefaz.pe.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfcehomolog.sefaz.pe.gov.br/nfce/consulta',
        url_chave: 'nfce.sefaz.pe.gov.br/nfce/consulta',
      },
    },
  },
  PI: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.sefaz.pi.gov.br/nfce/qrcode',
        url_chave: 'www.sefaz.pi.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.sefaz.pi.gov.br/nfce/qrcode',
        url_chave: 'www.sefaz.pi.gov.br/nfce/consulta',
      },
    },
  },
  PR: {
    autorizador: 'PR',
    contigencia: 'SVC-RS',
    consulta: {
      1: {
        url_qrcode: 'http://www.fazenda.pr.gov.br/nfce/qrcode',
        url_chave: 'http://www.fazenda.pr.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.fazenda.pr.gov.br/nfce/qrcode',
        url_chave: 'http://www.fazenda.pr.gov.br/nfce/consulta',
      },
    },
  },
  RJ: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://consultadfe.fazenda.rj.gov.br/consultaNFCe/QRCode',
        url_chave: 'www.fazenda.rj.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode',
        url_chave: 'www.fazenda.rj.gov.br/nfce/consulta',
      },
    },
  },
  RN: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://nfce.set.rn.gov.br/consultarNFCe.aspx',
        url_chave: 'www.set.rn.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://hom.nfce.set.rn.gov.br/consultarNFCe.aspx',
        url_chave: 'www.set.rn.gov.br/nfce/consulta',
      },
    },
  },
  RO: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.nfce.sefin.ro.gov.br/consultanfce/consulta.jsp',
        url_chave: 'www.sefin.ro.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.nfce.sefin.ro.gov.br/consultanfce/consulta.jsp',
        url_chave: 'www.sefin.ro.gov.br/nfce/consulta',
      },
    },
  },
  RR: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://www.sefaz.rr.gov.br/servlet/qrcode',
        url_chave: 'www.sefaz.rr.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://200.174.88.103:8080/nfce/servlet/qrcode',
        url_chave: 'www.sefaz.rr.gov.br/nfce/consulta',
      },
    },
  },
  RS: {
    autorizador: 'RS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx',
        url_chave: 'www.sefaz.rs.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx',
        url_chave: 'www.sefaz.rs.gov.br/nfce/consulta',
      },
    },
  },
  SC: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://sat.sef.sc.gov.br/nfce/consulta',
        url_chave: 'https://sat.sef.sc.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://hom.sat.sef.sc.gov.br/nfce/consulta',
        url_chave: 'https://hom.sat.sef.sc.gov.br/nfce/consulta',
      },
    },
  },
  SE: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.nfce.se.gov.br/nfce/qrcode',
        url_chave: 'http://www.nfce.se.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.hom.nfe.se.gov.br/nfce/qrcode',
        url_chave: 'http://www.hom.nfe.se.gov.br/nfce/consulta',
      },
    },
  },
  SP: {
    autorizador: 'SP',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'https://www.nfce.fazenda.sp.gov.br/qrcode',
        url_chave: 'https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica',
      },
      2: {
        url_qrcode: 'https://www.homologacao.nfce.fazenda.sp.gov.br/qrcode',
        url_chave:
          'https://www.homologacao.nfce.fazenda.sp.gov.br/NFCeConsultaPublica',
      },
    },
  },
  TO: {
    autorizador: 'SVRS',
    contigencia: 'SVC-AN',
    consulta: {
      1: {
        url_qrcode: 'http://www.sefaz.to.gov.br/nfce/qrcode',
        url_chave: 'www.sefaz.to.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://homologacao.sefaz.to.gov.br/nfce/qrcode',
        url_chave: 'http://homologacao.sefaz.to.gov.br/nfce/consulta.jsf',
      },
    },
  },
}

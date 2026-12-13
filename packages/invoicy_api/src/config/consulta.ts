import type { NFCeAmbiente } from '@hotelmind/contracts'
import type { UF } from '@/utils/uf'

interface Consulta {
  /** A consulta da NF-e é no portal nacional, igual para todas as UFs. */
  nfe: Record<NFCeAmbiente, { url_chave: string }>
  nfce: Record<
    UF,
    Record<NFCeAmbiente, { url_qrcode: string; url_chave: string }>
  >
}

export const CONSULTA = {
  nfe: {
    1: { url_chave: 'www.nfe.fazenda.gov.br/portal' },
    2: { url_chave: 'hom.nfe.fazenda.gov.br/portal' },
  },
  nfce: {
    AC: {
      1: {
        url_qrcode: 'http://www.sefaznet.ac.gov.br/nfce/qrcode',
        url_chave: 'www.sefaznet.ac.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.hml.sefaznet.ac.gov.br/nfce/qrcode',
        url_chave: 'www.sefaznet.ac.gov.br/nfce/consulta',
      },
    },
    AL: {
      1: {
        url_qrcode: 'http://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp',
        url_chave: 'www.sefaz.al.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp',
        url_chave: 'www.sefaz.al.gov.br/nfce/consulta',
      },
    },
    AM: {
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
    AP: {
      1: {
        url_qrcode: 'https://www.sefaz.ap.gov.br/nfce/nfcep.php',
        url_chave: 'www.sefaz.ap.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://www.sefaz.ap.gov.br/nfcehml/nfce.php',
        url_chave: 'www.sefaz.ap.gov.br/nfce/consulta',
      },
    },
    BA: {
      1: {
        url_qrcode: 'http://nfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx',
        url_chave: 'http://www.sefaz.ba.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://hnfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx',
        url_chave: 'http://hinternet.sefaz.ba.gov.br/nfce/consulta',
      },
    },
    CE: {
      1: {
        url_qrcode: 'http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html',
        url_chave: 'www.sefaz.ce.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfceh.sefaz.ce.gov.br/pages/ShowNFCe.html',
        url_chave: 'www.sefaz.ce.gov.br/nfce/consulta',
      },
    },
    DF: {
      1: {
        url_qrcode: 'http://www.fazenda.df.gov.br/nfce/qrcode',
        url_chave: 'www.fazenda.df.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://dec.fazenda.df.gov.br/ConsultarNFCe.aspx',
        url_chave: 'www.fazenda.df.gov.br/nfce/consulta',
      },
    },
    ES: {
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
    GO: {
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
    MA: {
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
    MG: {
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
    MS: {
      1: {
        url_qrcode: 'http://www.dfe.ms.gov.br/nfce/qrcode',
        url_chave: 'http://www.dfe.ms.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.dfe.ms.gov.br/nfce/qrcode',
        url_chave: 'http://www.dfe.ms.gov.br/nfce/consulta',
      },
    },
    MT: {
      1: {
        url_qrcode: 'http://www.sefaz.mt.gov.br/nfce/consultanfce',
        url_chave: 'http://www.sefaz.mt.gov.br/nfce/consultanfce',
      },
      2: {
        url_qrcode: 'http://homologacao.sefaz.mt.gov.br/nfce/consultanfce',
        url_chave: 'http://homologacao.sefaz.mt.gov.br/nfce/consultanfce',
      },
    },
    PA: {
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
    PB: {
      1: {
        url_qrcode: 'http://www.sefaz.pb.gov.br/nfce',
        url_chave: 'www.sefaz.pb.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.sefaz.pb.gov.br/nfcehom',
        url_chave: 'www.sefaz.pb.gov.br/nfcehom',
      },
    },
    PE: {
      1: {
        url_qrcode: 'http://nfce.sefaz.pe.gov.br/nfce/consulta',
        url_chave: 'nfce.sefaz.pe.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://nfcehomolog.sefaz.pe.gov.br/nfce/consulta',
        url_chave: 'nfce.sefaz.pe.gov.br/nfce/consulta',
      },
    },
    PI: {
      1: {
        url_qrcode: 'http://www.sefaz.pi.gov.br/nfce/qrcode',
        url_chave: 'www.sefaz.pi.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.sefaz.pi.gov.br/nfce/qrcode',
        url_chave: 'www.sefaz.pi.gov.br/nfce/consulta',
      },
    },
    PR: {
      1: {
        url_qrcode: 'http://www.fazenda.pr.gov.br/nfce/qrcode',
        url_chave: 'http://www.fazenda.pr.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.fazenda.pr.gov.br/nfce/qrcode',
        url_chave: 'http://www.fazenda.pr.gov.br/nfce/consulta',
      },
    },
    RJ: {
      1: {
        url_qrcode: 'https://consultadfe.fazenda.rj.gov.br/consultaNFCe/QRCode',
        url_chave: 'www.fazenda.rj.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode',
        url_chave: 'www.fazenda.rj.gov.br/nfce/consulta',
      },
    },
    RN: {
      1: {
        url_qrcode: 'http://nfce.set.rn.gov.br/consultarNFCe.aspx',
        url_chave: 'www.set.rn.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://hom.nfce.set.rn.gov.br/consultarNFCe.aspx',
        url_chave: 'www.set.rn.gov.br/nfce/consulta',
      },
    },
    RO: {
      1: {
        url_qrcode: 'http://www.nfce.sefin.ro.gov.br/consultanfce/consulta.jsp',
        url_chave: 'www.sefin.ro.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.nfce.sefin.ro.gov.br/consultanfce/consulta.jsp',
        url_chave: 'www.sefin.ro.gov.br/nfce/consulta',
      },
    },
    RR: {
      1: {
        url_qrcode: 'https://www.sefaz.rr.gov.br/servlet/qrcode',
        url_chave: 'www.sefaz.rr.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://200.174.88.103:8080/nfce/servlet/qrcode',
        url_chave: 'www.sefaz.rr.gov.br/nfce/consulta',
      },
    },
    RS: {
      1: {
        url_qrcode: 'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx',
        url_chave: 'www.sefaz.rs.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx',
        url_chave: 'www.sefaz.rs.gov.br/nfce/consulta',
      },
    },
    SC: {
      1: {
        url_qrcode: 'https://sat.sef.sc.gov.br/nfce/consulta',
        url_chave: 'https://sat.sef.sc.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'https://hom.sat.sef.sc.gov.br/nfce/consulta',
        url_chave: 'https://hom.sat.sef.sc.gov.br/nfce/consulta',
      },
    },
    SE: {
      1: {
        url_qrcode: 'http://www.nfce.se.gov.br/nfce/qrcode',
        url_chave: 'http://www.nfce.se.gov.br/nfce/consulta',
      },
      2: {
        url_qrcode: 'http://www.hom.nfe.se.gov.br/nfce/qrcode',
        url_chave: 'http://www.hom.nfe.se.gov.br/nfce/consulta',
      },
    },
    SP: {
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
    TO: {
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
} as const satisfies Consulta

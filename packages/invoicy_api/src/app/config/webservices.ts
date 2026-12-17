// Tipos
import type { Ambiente } from '@/app/types/ambiente'
import type {
  AutorizadorContigencia,
  AutorizadorNFCe,
  AutorizadorNFe,
} from '@/app/types/autorizador'
import type { ServicoSefaz } from '@/app/types/servico'

interface Webservice {
  wsdl: string
  nfe: Partial<
    Record<AutorizadorNFe | AutorizadorContigencia, Record<Ambiente, string>>
  >
  nfce: Partial<Record<AutorizadorNFCe, Record<Ambiente, string>>>
}

/**
 * URLs dos web services da SEFAZ por serviço, documento e autorizador.
 * Coletadas em 14/12/2026 (a autorização já estava cadastrada):
 * - https://dfe-portal.svrs.rs.gov.br/NFE/Servicos (NF-e)
 * - https://dfe-portal.svrs.rs.gov.br/Nfce/Servicos (NFC-e)
 * - https://portalsped.fazenda.mg.gov.br/spedmg/nfce/web-services/ (NFC-e MG)
 * - https://portal.fazenda.sp.gov.br/servicos/nfe/Paginas/URL-WEBSERVICES.aspx (SVC-AN)
 * Os nomes de WSDL dos serviços além da autorização vêm da biblioteca
 * nfephp-org/sped-nfe (storage/wsnfe_4.00_mod65.xml), não de um WSDL lido da SEFAZ.
 */
export const WEBSERVICES: Record<ServicoSefaz, Webservice> = {
  autorizacao: {
    wsdl: 'NFeAutorizacao4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      },
      // Sefaz Virtuais de Contingência (SVC): valem só para NF-e (modelo 55).
      'SVC-AN': {
        1: 'https://www.svc.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
        2: 'https://hom.svc.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      },
      'SVC-RS': {
        1: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeAutorizacao4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeAutorizacao4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeAutorizacao4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeAutorizacao4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeAutorizacao4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeAutorizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeAutorizacao4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeAutorizacao4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeAutorizacao4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeAutorizacao4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeAutorizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      },
    },
  },
  retorno_autorizacao: {
    wsdl: 'NFeRetAutorizacao4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeRetAutorizacao4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeRetAutorizacao4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeRetAutorizacao4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeRetAutorizacao4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeRetAutorizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeRetAutorizacao4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeRetAutorizacao4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeRetAutorizacao4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeRetAutorizacao4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeRetAutorizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      },
    },
  },
  consulta_protocolo: {
    wsdl: 'NFeConsultaProtocolo4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/NfeConsulta4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeConsulta4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeConsulta4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeConsulta4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeConsultaProtocolo4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeConsultaProtocolo4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeConsulta4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeConsulta4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeConsultaProtocolo4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeConsultaProtocolo4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeConsultaProtocolo4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeConsultaProtocolo4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      },
    },
  },
  status_servico: {
    wsdl: 'NFeStatusServico4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/NfeStatusServico4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeStatusServico4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeStatusServico4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeStatusServico4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeStatusServico4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeStatusServico4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeStatusServico4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeStatusServico4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeStatusServico4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeStatusServico4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeStatusServico4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeStatusServico4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeStatusServico4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeStatusServico4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeStatusServico4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeStatusServico4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeStatusServico4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeStatusServico4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      },
    },
  },
  inutilizacao: {
    wsdl: 'NFeInutilizacao4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeInutilizacao4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeInutilizacao4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeInutilizacao4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeInutilizacao4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeInutilizacao4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeInutilizacao4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeInutilizacao4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeInutilizacao4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeInutilizacao4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeInutilizacao4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeInutilizacao4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      },
    },
  },
  recepcao_evento: {
    wsdl: 'NFeRecepcaoEvento4',
    nfe: {
      AM: {
        1: 'https://nfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4',
        2: 'https://homnfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4',
      },
      BA: {
        1: 'https://nfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
        2: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
      },
      MG: {
        1: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4',
        2: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4',
      },
      MS: {
        1: 'https://nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
        2: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      },
      MT: {
        1: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4',
      },
      PE: {
        1: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4',
        2: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4',
      },
      PR: {
        1: 'https://nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4',
        2: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4',
      },
      RS: {
        1: 'https://nfe.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
        2: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      },
      SP: {
        1: 'https://nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
        2: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
      },
      SVAN: {
        1: 'https://www.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
        2: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      },
      SVRS: {
        1: 'https://nfe.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
        2: 'https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      },
    },
    nfce: {
      AM: {
        1: 'https://nfce.sefaz.am.gov.br/nfce-services/services/RecepcaoEvento4',
        2: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/RecepcaoEvento4',
      },
      GO: {
        1: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
        2: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
      },
      MG: {
        1: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeRecepcaoEvento4',
        2: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeRecepcaoEvento4',
      },
      MS: {
        1: 'https://nfce.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
        2: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      },
      MT: {
        1: 'https://nfce.sefaz.mt.gov.br/nfcews/services/RecepcaoEvento4',
        2: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/RecepcaoEvento4',
      },
      PR: {
        1: 'https://nfce.sefa.pr.gov.br/nfce/NFeRecepcaoEvento4',
        2: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeRecepcaoEvento4',
      },
      RS: {
        1: 'https://nfce.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
        2: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      },
      SP: {
        1: 'https://nfce.fazenda.sp.gov.br/ws/NFeRecepcaoEvento4.asmx',
        2: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeRecepcaoEvento4.asmx',
      },
      SVRS: {
        1: 'https://nfce.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
        2: 'https://nfce-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      },
    },
  },
}

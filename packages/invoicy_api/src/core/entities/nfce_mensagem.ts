export type TipoMensagemNfceType =
  | 'autorizacao'
  | 'consulta'
  | 'cancelamento'
  | 'inutilizacao'

interface NfceMensagemProps {
  id: string
  nfce_id: string
  tipo: TipoMensagemNfceType
  codigo_status: number | null
  motivo: string | null
  xml_retorno: string | null
  created_at: Date
  updated_at: Date
}

export class NfceMensagem {
  constructor(private props: NfceMensagemProps) {}

  get id() {
    return this.props.id
  }

  get nfce_id() {
    return this.props.nfce_id
  }

  get tipo() {
    return this.props.tipo
  }

  get codigo_status() {
    return this.props.codigo_status
  }

  get motivo() {
    return this.props.motivo
  }

  get xml_retorno() {
    return this.props.xml_retorno
  }

  get created_at() {
    return this.props.created_at
  }

  get updated_at() {
    return this.props.updated_at
  }
}

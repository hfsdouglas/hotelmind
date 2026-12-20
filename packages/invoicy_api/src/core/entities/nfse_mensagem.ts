export type TipoMensagemNfseType = 'emissao' | 'consulta' | 'cancelamento'

interface NfseMensagemProps {
  id: string
  nfse_id: string
  tipo: TipoMensagemNfseType
  codigo: string | null
  descricao: string | null
  retorno: string | null
  created_at: Date
  updated_at: Date
}

export class NfseMensagem {
  constructor(private props: NfseMensagemProps) {}

  get id() {
    return this.props.id
  }

  get nfse_id() {
    return this.props.nfse_id
  }

  get tipo() {
    return this.props.tipo
  }

  get codigo() {
    return this.props.codigo
  }

  get descricao() {
    return this.props.descricao
  }

  get retorno() {
    return this.props.retorno
  }

  get created_at() {
    return this.props.created_at
  }

  get updated_at() {
    return this.props.updated_at
  }
}

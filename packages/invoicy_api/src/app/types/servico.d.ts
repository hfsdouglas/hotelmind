/** Web services da SEFAZ usados pelo provider (MOC 7.0, seção 5). */
export type ServicoSefaz =
  | 'autorizacao'
  | 'retorno_autorizacao'
  | 'consulta_protocolo'
  | 'status_servico'
  | 'inutilizacao'
  | 'recepcao_evento'

/** Dados que cada web service precisa para montar o XML. */
export type DadosServico =
  | { servico: 'autorizacao'; xml_nfe: string; id_lote: string }
  | { servico: 'retorno_autorizacao'; recibo: string }
  | { servico: 'consulta_protocolo'; chave: string }
  | { servico: 'status_servico' }
  | { servico: 'inutilizacao'; xml_inutilizacao: string }
  | { servico: 'recepcao_evento'; xml_evento: string; id_lote: string }

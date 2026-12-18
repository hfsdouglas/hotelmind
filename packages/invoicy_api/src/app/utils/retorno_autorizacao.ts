export interface RetornoAutorizacao {
  /** `pendente`: a resposta não decide a nota. */
  status: 'autorizada' | 'denegada' | 'rejeitada' | 'pendente'
  codigo_status: number | null
  motivo: string
  protocolo: string | null
  data_autorizacao: Date | null
}

// Respostas que não decidem a nota: lote em processamento, serviço parado,
// duplicidade, consumo indevido e erro não catalogado.
const SEM_RESULTADO = new Set([105, 108, 109, 204, 539, 656, 999])
const AUTORIZADA = new Set([100, 150])
const DENEGADA = new Set([110, 301, 302, 303])

/**
 * Lê o XML de resposta da autorização síncrona. O resultado da nota vem em
 * `infProt`; sem esse grupo, o lote inteiro foi recusado.
 *
 * @param xml - Resposta SOAP da SEFAZ.
 * @returns O status da nota e, se houver, o protocolo.
 */
export function ler_retorno_autorizacao(xml: string): RetornoAutorizacao {
  const inf_prot = xml.match(/<(?:\w+:)?infProt[\s>][\s\S]*?infProt>/)?.[0]
  const origem = inf_prot ?? xml

  const ler_tag = (tag: string) =>
    origem.match(new RegExp(`<(?:\\w+:)?${tag}>([^<]*)<`))?.[1]

  const codigo_status = Number(ler_tag('cStat')) || null
  const motivo = ler_tag('xMotivo') ?? 'Resposta da SEFAZ sem motivo.'

  let status: RetornoAutorizacao['status'] = 'rejeitada'

  if (!codigo_status || SEM_RESULTADO.has(codigo_status)) {
    status = 'pendente'
  } else if (AUTORIZADA.has(codigo_status)) {
    status = 'autorizada'
  } else if (DENEGADA.has(codigo_status)) {
    status = 'denegada'
  }

  const data_recebimento = ler_tag('dhRecbto')
  let data_autorizacao: Date | null = null

  if (status === 'autorizada' && data_recebimento) {
    data_autorizacao = new Date(data_recebimento)
  }

  return {
    status,
    codigo_status,
    motivo,
    protocolo: status === 'pendente' ? null : (ler_tag('nProt') ?? null),
    data_autorizacao,
  }
}

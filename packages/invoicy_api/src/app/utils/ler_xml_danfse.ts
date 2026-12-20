import { XMLParser } from 'fast-xml-parser'
import { NFSeError } from '@/app/errors/NFSeError'

/** Nó do XML: tags viram propriedades e os atributos levam o prefixo `@_`. */
export type NoNfse = { [campo: string]: string | NoNfse | NoNfse[] | undefined }

/** Dados do DANFSe, lidos do XML da NFS-e. */
export interface DanfseDados {
  /** Chave de acesso, o `id` da NFS-e sem o prefixo "NFS". */
  chave: string
  /** Nó `NFSe/infNFSe`, com a DPS dentro. */
  inf: NoNfse
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  // Mantém tudo como texto, para não perder zeros à esquerda (CNPJ, códigos).
  parseTagValue: false,
  parseAttributeValue: false,
})

/**
 * Lê o texto de um caminho do XML, como `DPS.infDPS.prest.CNPJ`, a partir de
 * `infNFSe`. Devolve `undefined` se o caminho não existir ou não for texto.
 */
export function ler_caminho(inf: NoNfse, caminho: string): string | undefined {
  let atual: string | NoNfse | NoNfse[] | undefined = inf

  for (const chave of caminho.split('.')) {
    if (!atual || typeof atual !== 'object' || Array.isArray(atual)) {
      return undefined
    }

    atual = atual[chave]
  }

  return typeof atual === 'string' && atual !== '' ? atual : undefined
}

/** Indica se o grupo do XML existe, como `DPS.infDPS.toma`. */
export function existe_grupo(inf: NoNfse, caminho: string): boolean {
  let atual: string | NoNfse | NoNfse[] | undefined = inf

  for (const chave of caminho.split('.')) {
    if (!atual || typeof atual !== 'object' || Array.isArray(atual)) {
      return false
    }

    atual = atual[chave]
  }

  return atual !== undefined
}

/**
 * Lê o XML da NFS-e autorizada. O DANFSe só imprime o que consta no arquivo.
 *
 * @param xml - XML da NFS-e (`NFSe/infNFSe`), como devolvido pela Sefin.
 */
export function ler_xml_danfse(xml: string): DanfseDados {
  const documento = parser.parse(xml) as { NFSe?: { infNFSe?: NoNfse } }
  const inf = documento.NFSe?.infNFSe

  if (!inf) {
    throw new NFSeError('XML da NFS-e sem o grupo infNFSe.')
  }

  const id = typeof inf['@_Id'] === 'string' ? inf['@_Id'] : ''

  return { chave: id.replace(/^NFS/, ''), inf }
}

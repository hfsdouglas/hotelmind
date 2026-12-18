import forge from 'node-forge'

export interface ChavesPem {
  chave_privada: string
  certificado: string
}

/**
 * Abre um certificado A1 (.pfx em base64) e devolve a chave privada e o
 * certificado em PEM. Lança erro se a senha estiver errada, o arquivo for
 * inválido ou não houver um par de chave e certificado.
 */
export function extrair_pem(pfx: string, senha: string): ChavesPem {
  const der = forge.util.decode64(pfx)
  const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), senha)

  const { pkcs8ShroudedKeyBag, keyBag, certBag } = forge.pki.oids
  const chaves = [
    ...(p12.getBags({ bagType: pkcs8ShroudedKeyBag })[pkcs8ShroudedKeyBag] ??
      []),
    ...(p12.getBags({ bagType: keyBag })[keyBag] ?? []),
  ]
  const certificados = p12.getBags({ bagType: certBag })[certBag] ?? []

  const chave = chaves[0]?.key as forge.pki.rsa.PrivateKey | undefined

  if (!chave) {
    throw new Error('O arquivo não tem chave privada.')
  }

  // O .pfx pode trazer a cadeia inteira: o certificado do titular é o que tem
  // o mesmo módulo da chave privada.
  const titular = certificados.find(bag => {
    const chave_publica = bag.cert?.publicKey as forge.pki.rsa.PublicKey
    return chave_publica?.n.equals(chave.n)
  })

  if (!titular?.cert) {
    throw new Error('O arquivo não tem o certificado da chave privada.')
  }

  return {
    chave_privada: forge.pki.privateKeyToPem(chave),
    certificado: forge.pki.certificateToPem(titular.cert),
  }
}

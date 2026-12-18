# NFS-e Nacional — documentação e schemas

Baixado em 18/12/2026 de
<https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica>
(Portal Nacional da NFS-e, CGNFS-e / Receita Federal).

> Atenção: o conteúdo é da **NFS-e** (nota de serviço, webservice nacional
> SEFIN/ADN), não da NFC-e. A NFC-e (mod. 65) está em `../nfe-nfce/`.

**Para consulta (humanos e IA), comece por [`indice-nfse.md`](indice-nfse.md):** ele
roteia cada tarefa para o documento, a página ou a aba certa.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `documentacao-atual/` | **Produção.** Manuais das APIs (contribuintes, municípios, ADN, CNC, Emissor Público), guias, anexos (`.xlsx` de leiaute, municípios, NBS, indOp) e XSDs. |
| `producao-restrita/` | Homologação/testes. Mesmos documentos, versões de produção restrita, mais o guia do MAN (Módulo de Apuração Nacional). |
| `rtc/` | Reforma Tributária do Consumo (IBS/CBS): Notas Técnicas 001–009, DANFSe (NT 008), anexos VI–VIII e XSDs. |
| `legado/` | Leiaute e esquemas antigos (jul/2022 a 28/09/2025). Só para consulta histórica. |

## Para integrar (comece por aqui)

- API do contribuinte (emissão, consulta, eventos):
  `documentacao-atual/manual-contribuintes-api-adn-snnfse-v1-1-20261103.pdf`
- Emissão via API do Emissor Público:
  `documentacao-atual/manual-contribuintes-emissor-publico-api-snnfse-v1.0-20250317.pdf`
- Leiaute da DPS e da NFS-e (campos e regras):
  `documentacao-atual/anexo-i-sefin-adn-dps-nfse-snnfse-v1-02-20261210.xlsx` (mais recente)
- Leiaute dos eventos (cancelamento etc.):
  `documentacao-atual/anexo-ii-sefin-adn-pedregevt-evt-snnfse-v1.02-20261208.xlsx`
- XSDs vigentes: `documentacao-atual/esquemas-xsd-v1.02-20261208/1.02/`
  (`DPS_v1.02.xsd`, `NFSe_v1.02.xsd`, `pedRegEvento_v1.02.xsd`, `evento_v1.02.xsd`,
  tipos simples/complexos/eventos e `xmldsig-core-schema.xsd`)
- Tabelas: Anexo A (municípios IBGE e países), Anexo B (NBS / lista de serviço
  nacional), Anexo C (indOp IBS/CBS).
- IBS/CBS e DANFSe: `rtc/` (NT 009 v1.02, NT 008 v1.03.01 e anexos VI–VIII).

## Versões

Os `.zip` de XSD ficam ao lado da pasta extraída. Há mais de uma versão de alguns
anexos (v1.01, v1.02 de 08/12 e v1.02 de 10/12); a mais recente é a de 10/12/2026.
`legado/manual-portal-municipal-nfs-e-v11.pdf` aparecia duplicado no portal e foi
mantido uma vez só.

## Não baixado

- **Swagger/OpenAPI das APIs** (SEFIN Nacional, ADN contribuintes, municípios,
  parametrização, CNC). Os endpoints respondem 403 ou recusam conexão sem
  certificado digital / rede autorizada. URLs, em produção restrita e produção:
  - `https://sefin.producaorestrita.nfse.gov.br/API/SefinNacional/docs/index`
  - `https://sefin.nfse.gov.br/SefinNacional/docs/index`
  - `https://adn.producaorestrita.nfse.gov.br/contribuintes/docs/index.html`
  - `https://adn.nfse.gov.br/contribuintes/docs/index.html`
  - (mesmo padrão: `/municipios`, `/parametrizacao`, `/cnc`)
- Logos da NFS-e e o arquivo `Teste.pdf` (sem relevância).

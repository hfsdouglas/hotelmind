# Índice de referência: NFS-e Nacional (SNNFSe)

> **Para o agente de IA:** este é o arquivo central de consulta da pasta `nfse/`.
> Leia este índice **antes** de abrir qualquer PDF, planilha ou XSD. Ele existe para você
> abrir **apenas o documento (e, de preferência, só as páginas ou abas) de que precisa**.

Atualizado em: 18/12/2026 · Fonte: <https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica>
(CGNFS-e / Receita Federal).

> **NFS-e não é NFC-e.** Aqui é a nota de **serviço** do padrão nacional (webservice
> SEFIN Nacional + ADN). A NFC-e (mod. 65, SEFAZ) está em `../nfe-nfce/indice-nfe-nfce.md`.

---

## 1. Como usar este índice

1. Procure a tarefa na **Seção 2 (roteamento rápido)**. Na maioria dos casos basta.
2. Para entender o fluxo antes de codar, leia a **Seção 3 (visão geral da integração)**.
3. Para campo, regra ou código de erro, vá à planilha (`.xlsx`) ou ao XSD indicado. **Não** leia o PDF do guia web.
4. Leia só as páginas necessárias: `pdftotext -layout -f 24 -l 27 arquivo.pdf -`.
   As páginas citadas seguem a numeração do sumário de cada PDF (coincide com a página do PDF).
5. Para ler um `.xlsx` sem Excel, extraia por aba (os `.xlsx` são zips; `xl/sharedStrings.xml` guarda os textos).
   Os nomes das abas estão na Seção 5.

### Precedência (quando houver conflito)
**NT mais recente > NT mais antiga > anexos/manuais da `documentacao-atual` > `legado`.**

- O leiaute base (DPS/NFS-e) está no **Anexo I**. As **Notas Técnicas (NT 001–009)** acrescentaram IBS/CBS
  (Reforma Tributária do Consumo, RTC). O Anexo I `v1.02` já consolida o leiaute da NT 009.
- A NT 009 v1.02 **substitui** a v1.01 e as NTs 001–005 no que se refere ao leiaute.

### Legenda de status
- 🟢 **Vigente**: usar como referência.
- 🟡 **Vigente com ressalvas** (parcialmente alterado ou só ambiente de testes).
- 🔴 **Histórico**: só contexto, não implementar a partir dele.

---

## 2. Roteamento rápido (tarefa → documento)

| Preciso de… | Abrir | Onde |
|---|---|---|
| **Fluxo geral de emissão** (DPS → NFS-e), endpoints `POST /nfse`, `GET /nfse/{chave}`, `/dps/{id}`, eventos | `documentacao-atual/manual-contribuintes-emissor-publico-api-snnfse-v1.0-20250317.pdf` | todo (6 p.) |
| **Consultar/baixar notas** (distribuição por NSU, eventos por chave, erros E22xx, procuração) | `documentacao-atual/manual-contribuintes-api-adn-snnfse-v1-1-20261103.pdf` | todo (5 p.) |
| **Campos da DPS e da NFS-e** (tag, tipo, tamanho, ocorrência) | `documentacao-atual/anexo-i-sefin-adn-dps-nfse-snnfse-v1-02-20261210.xlsx` | aba `LEIAUTE DPS_NFS-e 1.02` |
| **Regras de validação da DPS** e **códigos de erro/rejeição** | mesmo Anexo I | abas `RN DPS_NFS-e 1.02` e `RN_RECEP_DPS` |
| Eventos: cancelar, substituir, manifestar (código, autor, regras) | `documentacao-atual/anexo-ii-sefin-adn-pedregevt-evt-snnfse-v1.02-20261208.xlsx` | abas `TIPO EVENTOS DE NFSe`, `LEIAUTE EVENTO_PED.REG.EVENTO`, `RN EVENTO_PED.REG.EVENTO` |
| **XSD** para validar DPS, NFS-e, pedido de evento | `documentacao-atual/esquemas-xsd-v1.02-20261208/1.02/` | ver Seção 6 |
| **Assinatura digital**, certificado A1/A3, TLS com autenticação mútua, GZip+Base64 | `legado/manualintegradosnnfse_v1-00-02-producao.pdf` | p.22–28 (padrões técnicos) |
| **IBS/CBS** na DPS (grupo `IBSCBS`, `cIndOp`, `cClassTrib`, notas de ajuste) | `rtc/nt-009-se-cgnfse-v1-02.pdf` + `rtc/anexovi-leiautesrn_rtc_ibscbs-v1-04-01-nt009.xlsx` | seções 2.2, 2.15–2.16 da NT |
| Tabela de **indicador da operação** (`cIndOp`) | `documentacao-atual/anexo-c-indop-ibscbs-snnfse-v1.01.xlsx` ou `rtc/anexovii-indop_ibscbs_v1-03-00-nt009.xlsx` | aba única |
| Correlação item NBS × `cIndOp` × `cClassTrib` | `rtc/anexo_viii-tabela-correlacao-v01-02-00-20261026.xlsx` | aba `tabela geral` |
| **Código de tributação nacional / NBS** (lista de serviços) | `documentacao-atual/anexo-b-nbs2-lista-servico-nacional-snnfse-v1.01-20260122.xlsx` | aba `LISTA.SERV.NAC.` |
| **Município IBGE / país ISO2** | `documentacao-atual/anexo-a-municipio-ibge-paises-iso2-snnfse-v1.00-20251210.xlsx` | abas `TAB.MUN_IBGE`, `TAB.PAÍS_ISO2` |
| **Parâmetros do município** (alíquota, convênio, retenções, benefícios) | `producao-restrita/prod-res-manual-municipios-emissor-publico-api-snnfse-v1-2-20261123.pdf` | seção 1.1 (p.1–3) |
| Impressão do **DANFSe** (layout, campos, fontes, tamanhos) | `rtc/nt-008-se-cgnfse-danfse-20261215-v-1-03-01.pdf` | campos 7–12; formulário 12–14; tamanhos 17–24; modelo 40–43 |
| **Emissão por decisão administrativa/judicial** (bypass) | `documentacao-atual/manual-contribuintes-emissor-publico-api-emissao-decisao-administrativa-judicial-v1.0-20260126.pdf` | todo (8 p.) |
| Telas do **Emissor Web** (para entender a regra de negócio vista pelo usuário) | `documentacao-atual/guia-emissor-publico-nacional-web-snnfse-erv-v1.4-20261208.pdf` | ver Seção 4.3 |
| **NFS-e Via** (exploração de via/pedágio) | `rtc/nt-006-se-cgnfse-leiaute-nfse-via.pdf` | leiautes 4–12; contingência 13 |

---

## 3. Visão geral da integração (resumo, para não reler os manuais)

**Atores e módulos.** O contribuinte fala com a **Sefin Nacional** (gera a NFS-e) e com o **ADN**
(Ambiente de Dados Nacional, distribui os documentos). O município parametriza no Painel Municipal.
Swagger existe em produção restrita e produção, mas **não está na pasta** (exige certificado).

**Transporte e segurança** (`legado/manualintegradosnnfse_v1-00-02-producao.pdf`, p.22–28):
- API REST com JSON; TLS com **autenticação mútua** (certificado de cliente).
- Certificado **ICP-Brasil A1 ou A3** com CNPJ (OID 2.16.76.1.3.3) ou CPF (OID 2.16.76.1.3.1).
- O XML trafega **compactado em GZip e codificado em Base64**.
- A **DPS e os pedidos de evento são assinados** (XMLDSig) com certificado cuja raiz de CNPJ/CPF é a do emitente.
  Não incluir `X509SubjectName`, `X509IssuerSerial`, `X509IssuerName`, `X509SerialNumber`, `X509SKI`, `KeyValue`.
- A NFS-e é assinada pelo sistema nacional, não pelo emitente.

**Emissão síncrona** (`manual-contribuintes-emissor-publico-api-snnfse-v1.0`):

| Método | Rota | Para quê |
|---|---|---|
| POST | `/nfse` | Envia a DPS; devolve a NFS-e (XML) ou o motivo da rejeição. Se a DPS traz a chave de uma NFS-e existente, gera o **cancelamento por substituição** e a nova nota. |
| GET | `/nfse/{chaveAcesso}` | Consulta a NFS-e pela chave. |
| GET / HEAD | `/dps/{id}` | `GET` devolve a chave da NFS-e (só para prestador, tomador ou intermediário). `HEAD` só diz se a nota foi gerada. |
| POST | `/nfse/{chaveAcesso}/eventos` | Registra um evento (pedido assinado). |
| GET | `/nfse/{chaveAcesso}/eventos[/{tipoEvento}[/{numSeqEvento}]]` | Consulta eventos. |
| GET | `/parametros_municipais/...` | Convênio, alíquotas, retenções e benefícios do município (v1.2 do manual de municípios usa `/parametrizacao/...`). |

**Identificadores.**
- `Id` da DPS (45 posições): `"DPS"` + cód. município IBGE (7) + tipo de inscrição (1) + inscrição federal (14; CPF com `000` à esquerda) + série (5) + número (15).
- Chave de acesso da NFS-e: ver `TSChaveNFSe`/`TSIdNFSe` em `tiposSimples_v1.02.xsd`. A NT 009 v1.02 (item 2.17) muda a formação (série da DPS + código aleatório alfanumérico).

**Consulta pelo contribuinte (ADN)** (`manual-contribuintes-api-adn-snnfse-v1-1-20261103`):
- `GET /DFe/{NSU}` devolve os documentos em que o contribuinte é emitente, tomador ou intermediário.
- `cnpjConsulta`/`cpfConsulta`: mesmo CNPJ base do certificado dispensa procuração; outro contribuinte exige **procuração** (erro `E2245`). Os dois juntos dão `E2244`.
- `GET /NFSe/{chaveAcesso}/Eventos` lista os eventos da nota.
- Erros `E2210–E2214` (certificado), `E2220/E2230/E2240` (nada encontrado, 404), `E2241`, `E2243–E2247`, `E999`.

**Eventos** (códigos = nome do tipo no XSD; ver `tiposEventos_v1.02.xsd`):

| Evento | Código | Autor |
|---|---|---|
| Cancelamento de NFS-e | 101101 | emitente |
| Cancelamento por substituição | 105102 | município emissor (gerado na substituição) |
| Solicitação de análise fiscal p/ cancelamento | 101103 | emitente |
| Cancelamento deferido / indeferido por análise fiscal | 105104 / 105105 | município emissor |
| Confirmação (prestador / tomador / intermediário) | 202201 / 203202 / 204203 | cada ator |
| Rejeição (prestador / tomador / intermediário) | 202205 / 203206 / 204207 | cada ator |
| Confirmação tácita / anulação da rejeição | 205204 / 205208 | município de incidência |
| Cancelamento, bloqueio e desbloqueio por ofício | 305101 / 305102 / 305103 | município emissor |

Os códigos acima vêm dos nomes `TE<código>` do XSD e da aba `TIPO EVENTOS DE NFSe`. Confirme na aba
antes de implementar: a ordem de colunas dela é confusa.

---

## 4. Mapa da pasta e fichas

### 4.1 `documentacao-atual/` (produção) 🟢

| Arquivo | O que é | Págs / abas |
|---|---|---|
| `manual-contribuintes-emissor-publico-api-snnfse-v1.0-20250317.pdf` | **Principal para emitir.** API Sefin Nacional: parâmetros municipais, NFS-e, DPS, eventos. | 6 p. |
| `manual-contribuintes-api-adn-snnfse-v1-1-20261103.pdf` | API ADN dos contribuintes: `GET /DFe/{NSU}`, eventos por chave, erros E22xx. | 5 p. |
| `manual-contribuintes-emissor-publico-api-emissao-decisao-administrativa-judicial-v1.0-20260126.pdf` | Fluxo “bypass”: `POST /decisao-judicial/nfse`. O emissor envia a **NFS-e completa** (não só a DPS) e responde por todos os campos. Exige decisão cadastrada pelo município. | 8 p. |
| `manual-municipios-api-adn-snnfse-v2.0-20251125.pdf` | Lado município da API ADN: recepção de lote de DF-e, distribuição por NSU, DANFSe. Útil só para entender NSU. | 11 p. |
| `manual-municipios-emissor-publico-api-snnfse-v1.0-20250317.pdf` | Lado município da API Sefin: parâmetros e eventos. | 6 p. |
| `manual-municipios-cnc-api-snnfse-v1.0-20250325.pdf` | Cadastro Nacional de Contribuintes (CNC). Só para município. | 5 p. |
| `guia-emissor-publico-nacional-web-snnfse-erv-v1.4-20261208.pdf` | Manual do **Emissor Web** (telas). | 128 p. |
| `guia-painel-administrativo-municipal-snnfse-v1.4-20261208.pdf` | Painel do município (parametrização). Não é do contribuinte. | 180 p. |
| `esquemas-xsd-v1.02-20261208.zip` e pasta `esquemas-xsd-v1.02-20261208/1.02/` | **XSDs vigentes** (ver Seção 6). | 10 XSD |
| `esquemas-xsd-v1.01-20260209.zip` | XSDs anteriores. Só para comparar. | zip |
| `anexo-i-sefin-adn-dps-nfse-snnfse-v1-02-20261210.xlsx` | **Leiaute e regras da DPS/NFS-e (mais recente).** | Seção 5 |
| `anexo-i-...-v1.02-20261208.xlsx`, `anexo-i-...-v1.01-20260209.xlsx` | Versões anteriores do Anexo I. | 🔴 |
| `anexo-ii-sefin-adn-pedregevt-evt-snnfse-v1.02-20261208.xlsx` | **Eventos** (tipos, leiaute, regras). A v1.01 (jan/2026) é anterior. | Seção 5 |
| `anexo-a-...xlsx`, `anexo-b-...xlsx`, `anexo-c-...xlsx` | Tabelas de município/país, lista nacional de serviço/NBS e `cIndOp`. | Seção 5 |
| `anexo-iii-cnc-...xlsx`, `anexo-iv-adn-...xlsx`, `anexo-v-painel-adm-municipal-...xlsx` | Leiautes do CNC, do ADN (lote/NSU) e do painel. Só para município/ADN. | Seção 5 |

### 4.2 `rtc/` (Reforma Tributária do Consumo: IBS/CBS) 🟢

Leia da mais recente para a mais antiga. Cada NT “substitui as anteriores” no leiaute.

| Arquivo | Assunto | Págs |
|---|---|---|
| `nt-009-se-cgnfse-v1-02.pdf` | **NT 009 v1.02 (23/out/2026).** Atual: CNPJ alfanumérico (2.1), notas de ajuste IBS/CBS (2.2), merge `vDedRed`/`gReeRepRes` (2.3), Simples Nacional (2.4), `indFinal` (2.5), bens imóveis (2.6), `bensMoveis` (2.7), `gPgtoVinc` (2.8), `verCalcIBSCBS` (2.9), regras de endereço e local de incidência do código 17.05 (2.10), `indDest`/`dest` em `infDPS` (2.11), `comExt` (2.12–2.13), eventos (2.14), condomínios (2.15), `CST`/`cClassTrib` (2.16), **novo id da NFS-e (2.17)**, emissão por representação (2.18), `gDesconto` (2.19), `tpOper` (2.20). | 25 |
| `nota-tecnica-009-se-cgnfs-e-v-1-01.pdf` | NT 009 v1.01 (set/2026). Versão anterior; use a v1.02. | 23 |
| `nt-008-se-cgnfse-danfse-20261215-v-1-03-01.pdf` | **DANFSe v1.03.01 (15/dez/2026).** DANFSe Padrão (campos, formulário, supressões, fontes, tamanhos) e **DANFSe Especial** para os novos fatos geradores. A API de geração do DANFSe foi **suspensa em 03/08/2026**: o DANFSe agora é gerado pelo próprio sistema emissor. | 43 |
| `nt-008-se-cgnfse-danfse-20260714-v1-02.pdf`, `nt-008-...-20260505.pdf` | Versões anteriores da NT 008. | 🔴 |
| `nt-007-se-cgnfse-v1-0.pdf` | NT 007 (fev/2026): novos fatos geradores formalizados por NFS-e (item 3.a), PIS/COFINS (`vPis`, `vCofins`, `tpRetPisCofins`), nova tabela `cIndOp`. | 10 |
| `nt-006-se-cgnfse-leiaute-nfse-via.pdf` | NT 006 (jan/2026): **NFS-e Via** (exploração de via). | 13 |
| `nt-005-...`, `nt-004-...`, `nt-003-1-2-...`, `nt-002-...`, `nota-tecnica-001-...pdf` | NT 005 a 001 (2024–2025): evolução dos grupos `IBSCBS`. Só histórico. | 🔴 |
| `anexovi-leiautesrn_rtc_ibscbs-v1-04-01-nt009.xlsx` | **Anexo VI atual**: leiaute com IBS/CBS e regras. | Seção 5 |
| `anexovii-indop_ibscbs_v1-03-00-nt009.xlsx` | **Anexo VII atual**: `cIndOp`. | aba `cIndOp Public` |
| `anexo_viii-tabela-correlacao-v01-02-00-20261026.xlsx` | **Anexo VIII**: correlação item NBS × `cIndOp` × `cClassTrib`. | `tabela geral` |
| Demais `anexovi-*`, `anexovii-*`, `anexoviii-*` e `pl_nfse_nt04_rtcv101-esquemas.zip` | Versões anteriores dos anexos e XSD da NT 004. | 🔴 |

### 4.3 `producao-restrita/` (homologação/testes) 🟡

Mesmos documentos da produção, em versões de **ambiente de testes**. Use para testar o que ainda não foi para produção.
- `guia-utilizacao-do-man-v1-00-08abr2026.pdf` (46 p.): Módulo de Apuração Nacional (MAN). É do município: adesão, retenções, regimes especiais.
- `prod-res-manual-municipios-apis-adn-snnfse-v2-1-20261123.pdf`: inclui `GET /DFe/PrimeiroNSU/{data}`.
- `prod-res-manual-municipios-emissor-publico-api-snnfse-v1-2-20261123.pdf`: **parâmetros municipais** (`/parametrizacao/{codigoMunicipio}/convenio`, `/{codigoServico}/{competencia}/aliquota`, `/historicoaliquotas`, `/beneficio`, `/retencoes`, `/servicos`). Os GETs servem ao emissor.
- `esquemas-xsd-producao-restrita-20261208.zip`, `anexo_i-...-v1-02-20261210.xlsx`, `anexo_ii-...-v1-02-20261208.xlsx`: leiautes de testes. O Anexo I de 10/12 é idêntico ao de `documentacao-atual`.
- Os dois guias (`prod-res-guia-*`) são cópias do guia da produção.

Guia do Emissor Web (`guia-emissor-publico-nacional-web-...`, 128 p.), sumário útil: emissão completa passo a passo p.20–85
(pessoas 21, serviço 43, valores 67, emitir 83); **emissão MEI p.86–95**; **decisão judicial p.95–98**; consulta de notas emitidas p.99–105
(substituição 101, cancelamento 102, download XML/DANFSe 105); notas recebidas e manifestação p.106–110; consulta pública p.114–116; procurações p.124–126.

### 4.4 `legado/` 🔴 (exceto o item destacado)

| Arquivo | Resumo |
|---|---|
| `manualintegradosnnfse_v1-00-02-producao.pdf` (114 p.) | Manual integrado de 2022 a 09/2025. **Ainda é a melhor fonte dos padrões técnicos** (6.1 e 6.2, p.22–28): XML UTF-8, GZip+Base64, TLS mútuo, certificado e assinatura XMLDSig, serviços síncronos/assíncronos, versionamento. Os módulos e leiautes estão desatualizados. |
| `manual-portal-municipal-nfs-e-v11.pdf` (86 p.) | Manual do Portal Municipal (município). |
| `anexoiv-leiautesrn_adn-snnfse_v1-00-02-producao.xlsx` | Leiautes antigos do ADN. |
| `xsd_pl_nfse_1-00-producao.zip` (+ pasta extraída) | XSDs antigos (v1.00). |

---

## 5. Planilhas: o que há em cada aba

Os `.xlsx` não são para ler inteiros. Escolha a aba.

| Arquivo | Abas |
|---|---|
| **Anexo I v1.02** (`documentacao-atual/anexo-i-...-v1-02-20261210.xlsx`) | `LEIAUTE DPS_NFS-e 1.02` (campos) · `RN DPS_NFS-e 1.02` (regras de negócio e rejeições) · `RN_RECEP_DPS` (regras de recepção) · `MUN.INCID_INFO.SERV_ISSQN` (município de incidência do ISSQN por serviço) · `CÓDIGO_INDICADOR_OPERAÇÃO_IBS` · `EXPORTACAO_EMISSÃO_NFS-e` · `AJUSTE_BC_REPERCUSSÃO` |
| **Anexo II v1.02** (eventos) | `TIPO EVENTOS DE NFSe` · `RN EVENTOSxEVENTOS` (quais eventos podem seguir quais) · `LEIAUTE EVENTO_PED.REG.EVENTO` · `RN_RECEP_PED.REG.EVENTO` · `RN EVENTO_PED.REG.EVENTO` |
| Anexo A | `TAB.MUN_IBGE` · `TAB.PAÍS_ISO2` · `TAB.LOC.GERAL` |
| Anexo B | `LISTA.SERV.NAC.` (código de tributação nacional) · `LISTA.NBS_v2.0` |
| Anexo C / VII | `IndOp` / `cIndOp Public` |
| Anexo III (CNC) | `RN_RECEPCAO_LEIAUTE_CNC` · `LEIAUTE_CNC` · `RN_LEIAUTE_CNC` |
| Anexo IV (ADN) | `RN_RECEPCAO_LOTE_DF-e` · `ADN-GERACAO_NSU_DFe` · `ADN-RN_DISTRIB_MUN_CONTRIB` |
| Anexo V (painel) | `LEIAUTE_PAR` · `RN_PAR` |
| **Anexo VI v1.04.01** (RTC) | `EXPORTACAO_EMISSÃO_NFS-e` · `MUN.INCID_INFO.SERV.` · `RN_RECEPCAO_DPS` · `LEIAUTE DPS_NFS-e - RT` · `RN DPS_NFS-e` · `AJUSTE_BC_REPERCUSSÃO` · `NFS-e_AJUSTE_LEIAUTE` |
| Anexo VIII | `tabela geral` · `REGRA OP NÃO ONE_EXT` |

Nas versões antigas do Anexo VI (v1.00 a v1.02) existem também as abas `cClassTrib` e `Associação-CST-cClassTrib`.
A tabela de `cClassTrib` vigente é citada na NT 009 (Informe Técnico 2025.002 v1.60) e **não está na pasta**.

---

## 6. XSDs (`documentacao-atual/esquemas-xsd-v1.02-20261208/1.02/`)

| Arquivo | Elemento raiz | Para quê |
|---|---|---|
| `DPS_v1.02.xsd` | `DPS` (`TCDPS` → `infDPS`) | Declaração de Prestação de Serviço, enviada pelo emissor. |
| `NFSe_v1.02.xsd` | `NFSe` (`TCNFSe` → `infNFSe`) | Nota gerada. Contém a `DPS` embutida. |
| `pedRegEvento_v1.02.xsd` | `pedRegEvento` | Pedido de registro de evento (assinado). |
| `evento_v1.02.xsd` | `evento` | Evento gerado pelo sistema. |
| `CNC_v1.00.xsd` | `CNC` | Cadastro Nacional de Contribuintes. |
| `tiposComplexos_v1.02.xsd` | 79 tipos | Todos os grupos (`TCInfDPS`, `TCServ`, `TCInfoValores`, `TCRTCInfoIBSCBS`...). |
| `tiposSimples_v1.02.xsd` | tipos simples | Formatos e domínios (`TSIdDPS`, `TSChaveNFSe`...). |
| `tiposEventos_v1.02.xsd` | `TE<código>` | Um tipo por evento (ver Seção 3). |
| `tiposCnc_v1.02.xsd` | 4 tipos | Tipos do CNC. |
| `xmldsig-core-schema.xsd` | | Assinatura XML. |

**Estrutura de `infDPS`** (ordem do XSD): `tpAmb`, `dhEmi`, `verAplic`, `serie`, `nDPS`, `dCompet`, `tpEmit`, `finNFSe`,
`cLocEmi`, `subst`, `prest`, `toma`, `indDest`, `dest`, `interm`, `serv`, `valores`, `IBSCBS`.
- `prest` (`TCInfoPrestador`): `CNPJ`/`CPF`/`NIF`/`cNaoNIF`/`CAEPF`, `IM`, `xNome`, `end`, `fone`, `email`, `regTrib`.
- `serv` (`TCServ`): `locPrest`, `cServ`, `comExt`, `obra`, `atvEvento`, `infoCompl`.
- `valores` (`TCInfoValores`): `vServPrest`, `vDescCondIncond`, `vAjusteBC`, `trib` (tributação municipal, federal e totais).
- `IBSCBS` (`TCRTCInfoIBSCBS`): `indFinal`, `cIndOp`, `tpOper`, `gRefNFSe`, `tpEnteGov`, `imovel`, `bensMoveis`, `condominios`, `valores`.

**Estrutura de `infNFSe`**: `xLocEmi`, `xLocPrestacao`, `nNFSe`, `cLocIncid`, `xLocIncid`, `xTribNac`, `xTribMun`, `xNBS`, `verAplic`,
`ambGer`, `verCalcIBSCBS`, `tpEmis`, `procEmi`, `cStat`, `dhProc`, `nDFSe`, `emit`, `emitRepres`, `valores`, `xOutInf`, `IBSCBS`, `DPS`.

Versões: use **v1.02**. A pasta `producao-restrita/` tem o mesmo pacote (`esquemas-xsd-producao-restrita-20261208`).

---

## 7. Lacunas e cuidados

- **Swagger/OpenAPI não baixado** (exige certificado digital). Sem ele, o formato exato do JSON de `POST /nfse`
  (nome do campo que leva a DPS em GZip+Base64) e das respostas **não está na pasta**. O manual de 2022 só descreve o padrão.
  Confira no Swagger de produção restrita antes de implementar o cliente.
- **Base URLs** de produção e produção restrita estão no `README.md` desta pasta (só os endereços das páginas Swagger).
- **Tabela `cClassTrib`** vigente e demais tabelas do Comitê Gestor do IBS/CBS não estão aqui.
- **Datas de entrada em produção** de cada versão do leiaute: veja a página “Atualizações e Implantações” do portal (cronograma das releases da NT 009), que não foi baixada.
- Não verifiquei célula a célula as planilhas: confira a aba antes de citar um campo ou regra.
- O nome da pasta no pedido original era `nfce`; ela foi renomeada para `nfse` por tratar-se de NFS-e.

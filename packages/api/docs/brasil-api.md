# BrasilAPI — Referência para LLMs

> Documento gerado a partir do OpenAPI 3.0 oficial da BrasilAPI (https://brasilapi.com.br/docs).
> Feito para ser lido por agentes/LLMs: contexto primeiro, depois índice de rotas, rotas detalhadas e schemas.

## Contexto

- **O que é:** API pública, gratuita e open source (licença MIT, https://github.com/BrasilAPI/BrasilAPI) mantida pela comunidade. Agrega dados públicos brasileiros (CEP, CNPJ, bancos, feriados, FIPE, IBGE, câmbio, CPTEC, saúde etc.) atrás de endpoints modernos e de baixa latência.
- **URL base:** `https://brasilapi.com.br/api`
  - Os paths no spec omitem o prefixo `/api`; neste documento ele já está incluído. Ex.: `GET https://brasilapi.com.br/api/cep/v2/01310930`.
- **Autenticação:** nenhuma. Sem chave, sem token. CORS habilitado (pode ser chamada do navegador).
- **Métodos:** todas as rotas são `GET`, somente leitura.
- **Formato:** respostas em JSON (UTF-8). Parâmetros vão no path ou na query string.
- **Versionamento:** cada recurso tem a versão no path (`/v1`, `/v2`, `/v3`). Prefira a maior versão disponível (ex.: CEP v2 traz geolocalização).
- **Uso responsável (termos):** projeto comunitário. Não faça crawling/varredura em massa (ex.: iterar todos os CEPs), use cache no seu lado e trate falhas temporárias (`500`/`503`) com retry e backoff exponencial. Termos: https://brasilapi.com.br/#termos-de-uso
- **Fontes upstream:** vários endpoints repassam dados de terceiros (Correios/ViaCEP/OpenCEP, Minha Receita, Banco Central, CVM, B3, CPTEC/INPE, IBGE, TSE, Registro.br, MapaSUS). A disponibilidade depende dessas fontes.

### Formato padrão de erro (`ErrorMessage`)

```json
{ "name": "NotFoundError", "message": "CEP NAO ENCONTRADO", "type": "service_error" }
```

Códigos usuais: `400` parâmetro inválido · `404` não encontrado · `422` parâmetro não suportado · `500` erro interno/todos os providers falharam · `503` upstream indisponível (não cachear).
O CEP v1/v3 devolve `CepError`, que inclui a lista `errors[]` com o erro de cada provider.

### Regras práticas para o agente

1. Normalize identificadores antes de chamar: CEP com 8 dígitos; CNPJ com 14 caracteres (o CNPJ alfanumérico já é aceito); UF com 2 letras; datas em `YYYY-MM-DD`.
2. Para descobrir códigos, use primeiro as rotas de listagem: `/cambio/v1/moedas`, `/cptec/v1/cidade/{nome}`, `/fipe/tabelas/v1`, `/fipe/marcas/v1/{tipo}`, `/hospitais/v1/opcoes`, `/eleicoes/anos-eleitorais`.
3. Fluxo FIPE sem código: `marcas/{tipo}` → `veiculos/{tipo}/{marca}` → `anos/{tipo}/{marca}/{modelo}` → `detalhes/{tipo}/{marca}/{modelo}/{ano}`. Com código FIPE: `preco/{fipeCode}`.
4. Previsão CPTEC: obtenha `cityCode` em `/cptec/v1/cidade/{nome}`; previsões aceitam de 1 a 6 dias.
5. Câmbio em fim de semana ou feriado devolve o último dia útil.
6. **HOSPITAIS:** a base cobre apenas peçonhentos, oncologia e doenças raras e **não é serviço oficial** do Ministério da Saúde. Toda resposta traz o bloco `emergencia`; repasse ao usuário final: em emergência, ligar 192 (SAMU); em acidente com animal peçonhento, ligar ao CIATOX (Disque-Intoxicação 0800 722 6001) antes de se deslocar.
7. Paginação: `cvm/fundos` usa `page`/`size` (1–200); `hospitais` e `tuss` usam `limit`/`offset`.

### Grupos temáticos

- **Empresarial:** CNPJ, NCM, REGISTRO BR, IBPT, CPF
- **Financeiro:** BANKS, CAMBIO, Corretoras, FIPE, Fundos de investimento, PIX, TAXAS, TICKERS, INDICES (IGP-M)
- **Geográfico:** CEP (v1/v2/v3), CPTEC, DDD, IBGE, Geolocalização, Solar Incidence
- **Geral:** Feriados, Dias Úteis, ISBN, UNIVERSITY, Eleições/Candidaturas, Status
- **Saúde:** HOSPITAIS, TUSS, OMS (CID-10)

Convenções abaixo: em schemas, `*` = campo obrigatório, `?` = pode ser nulo, `X[]` = array de X; nomes em `CamelCase` remetem à seção **Schemas**.

## Índice rápido de rotas

| Rota | Descrição |
|---|---|
| `GET /api/banks/v1` | [BANKS] Retorna informações de todos os bancos do Brasil |
| `GET /api/banks/v1/{code}` | [BANKS] Busca as informações de um banco a partir de um código |
| `GET /api/cambio/v1/moedas` | [CAMBIO] Lista todas as moedas disponíveis para consulta de câmbio. |
| `GET /api/cambio/v1/cotacao/{moeda}/{data}` | [CAMBIO] Busca pelo câmbio do Real com outra moeda, em uma data específica |
| `GET /api/eleicoes/candidaturas` | [Candidaturas] Lista candidaturas por município, cargo e eleição |
| `GET /api/eleicoes/candidaturas/{candidato}` | [Candidaturas] Busca as informações completas de um candidato específico |
| `GET /api/cep/v1/{cep}` | [CEP] Busca por CEP com múltiplos providers de fallback. |
| `GET /api/cep/v2/{cep}` | [CEP V2] Busca por CEP com múltiplos providers e geolocalização. |
| `GET /api/cep/v3/{cep}` | [CEP V3] Versão 3 do serviço de busca por CEP com múltiplos providers de fallback, com autocomplete de faixas de CEP. |
| `GET /api/cnpj/v1/{cnpj}` | [CNPJ] Busca por CNPJ na API Minha Receita. |
| `GET /api/cvm/corretoras/v1` | [Corretoras] Retorna as corretoras nos arquivos da CVM. |
| `GET /api/cvm/corretoras/v1/{cnpj}` | [Corretoras] Busca por corretoras nos arquivos da CVM. |
| `GET /api/cpf/v1/{cpf}` | [CPF] Verifica o CPF e caso válido retorna sua região |
| `GET /api/cptec/v1/cidade` | [CPTEC] Listar localidades |
| `GET /api/cptec/v1/cidade/{name}` | [CPTEC] Buscar localidades |
| `GET /api/cptec/v1/clima/capital` | [CPTEC] Condições atuais nas capitais |
| `GET /api/cptec/v1/clima/aeroporto/{airport}` | [CPTEC] Condições atuais no aeroporto (/cptec/v1/clima/aeroporto/:icaoCode) |
| `GET /api/cptec/v1/clima/previsao/{cityCode}` | [CPTEC] Previsão meteorológica para uma cidade |
| `GET /api/cptec/v1/clima/previsao/{cityCode}/{days}` | [CPTEC] Previsão meteorológica para, até, 6 dias |
| `GET /api/cptec/v1/clima/previsao/semana/{lat}/{long}` | [CPTEC] Previsão meteorológica com base na latitude e longitude |
| `GET /api/cptec/v1/ondas/{cityCode}` | [CPTEC] Previsão oceânica |
| `GET /api/cptec/v1/ondas/{cityCode}/{days}` | [CPTEC] Previsão oceânica para, até, 6 dias |
| `GET /api/ddd/v1` | [DDD] Retorna estado e lista de DDD |
| `GET /api/ddd/v1/{ddd}` | [DDD] Retorna estado e lista de cidades por DDD |
| `GET /api/ddd/uf/v1/{uf}` | [DDD] Retorna lista de DDD contendo as cidades |
| `GET /api/ddd/v2/{ddd}` | [DDD] Retorna lista de estados e lista de cidades por DDD |
| `GET /api/diasuteis/v1` | [Dias Úteis] Busca todos os dias úteis entre duas datas |
| `GET /api/eleicoes/anos-eleitorais` | [Eleições] Lista todos os anos eleitorais disponíveis |
| `GET /api/eleicoes/cargos-por-municipio` | [Eleições] Lista cargos disponíveis em determinado município |
| `GET /api/eleicoes/ordinarias` | [Eleições] Lista todas as eleições ordinárias da base do TSE |
| `GET /api/feriados/v1` | [Feriados] Feriados nacionais (requer ano) |
| `GET /api/feriados/v1/{ano}` | [Feriados Nacionais] Lista os feriados nacionais de determinado ano. |
| `GET /api/fipe/marcas/v1/{vehicleType}` | [FIPE] Lista as marcas de veículos referente ao tipo de veículo |
| `GET /api/fipe/preco/v1/{fipeCode}` | [FIPE] Consulta o preço do veículo segundo a tabela FIPE. |
| `GET /api/fipe/tabelas/v1` | [FIPE] Lista as tabelas de referência existentes. |
| `GET /api/fipe/veiculos/v1/{vehicleType}/{makerCode}` | [FIPE] Lista os veículos de acordo com a marca e o tipo de veículo |
| `GET /api/fipe/anos/v1/{vehicleType}/{makerCode}/{modelCode}` | [FIPE] Lista os anos e combustíveis disponíveis para um modelo de veículo específico |
| `GET /api/fipe/detalhes/v1/{vehicleType}/{makerCode}/{modelCode}/{yearCode}` | [FIPE] Consulta os dados completos de um veículo (preço e código FIPE) usando a hierarquia de navegação |
| `GET /api/fipe/marcas/v1` | [FIPE] Lista as marcas de todos os tipos de veículo |
| `GET /api/cvm/fundos/v1` | [Fundos de investimento] Retorna lista de fundos de investimentos registrados na CVM. |
| `GET /api/cvm/fundos/v1/{cnpj}` | [Fundos de investimento] Busca por detalhes de um registro de fundo na CVM. |
| `GET /api/geolocation/v1` | [Geolocalização] Retorna cidade e país pela latitude e longitude |
| `GET /api/hospitais/v1` | [HOSPITAIS] Pesquisa hospitais habilitados para animais peçonhentos, oncologia ou doenças raras |
| `GET /api/hospitais/v1/proximos` | [HOSPITAIS] Encontra o hospital habilitado mais próximo para peçonhentos, oncologia ou doenças raras |
| `GET /api/hospitais/v1/opcoes` | [HOSPITAIS] Lista os soros antiveneno e as habilitações de oncologia e doenças raras pesquisáveis |
| `GET /api/hospitais/v1/ciatox` | [HOSPITAIS] Lista os centros CIATOX de informação e assistência toxicológica |
| `GET /api/hospitais/v1/cnes/{cnes}` | [HOSPITAIS] Busca hospitais pelo código CNES do estabelecimento |
| `GET /api/hospitais/v1/estados` | [HOSPITAIS] Totais e frescor dos dados por unidade federativa |
| `GET /api/ibge/municipios/v1/{uf}` | [IBGE] Retorna os municípios da unidade federativa |
| `GET /api/ibge/uf/v1` | [IBGE] Retorna informações de todos estados do Brasil |
| `GET /api/ibge/uf/v1/{code}` | [IBGE] Busca as informações de um estado a partir da sigla ou código |
| `GET /api/ibge/cnae/v1/classes` | [IBGE] Retorna as classes CNAE registradas no IBGE |
| `GET /api/ibge/cnae/v1/classes/{classe}` | [IBGE] Busca as classes CNAE a partir do código da classe |
| `GET /api/ibge/cnae/v1/divisoes/{divisao}` | [IBGE] Busca as classes CNAE a partir do código da divisão |
| `GET /api/ibge/cnae/v1/grupos/{grupo}` | [IBGE] Busca as classes CNAE a partir do código do grupo |
| `GET /api/ibge/regioes/v1/{regionCode}` | [IBGE] Busca as informações de uma região à partir da sigla ou código |
| `GET /api/ibge/regioes/v1` | [IBGE] Retorna as informações das regiões do Brasil |
| `GET /api/ibge/uf/v1/regiao/{regionCode}` | [IBGE] Lista as UFs de uma região do Brasil |
| `GET /api/ibpt/versao/v1` | [IBPT] Retorna a versão atual da Tabela do IBPT |
| `GET /api/ibpt/ncm/v1/{uf}` | [IBPT] Retorna as alíquotas de todos os NCMs do estado |
| `GET /api/ibpt/ncm/v1/{uf}/{codigo}` | [IBPT] Retorna as alíquotas do NCM específico |
| `GET /api/ibpt/nbs/v1/{uf}` | [IBPT] Retorna as alíquotas de todos os NBSs do estado |
| `GET /api/ibpt/nbs/v1/{uf}/{codigo}` | [IBPT] Retorna as alíquotas do NBS específico |
| `GET /api/ibpt/lc116/v1/{uf}` | [IBPT] Retorna as alíquotas de todos os LCs 116 do estado |
| `GET /api/ibpt/lc116/v1/{uf}/{codigo}` | [IBPT] Retorna as alíquotas do LC 116 específico |
| `GET /api/indices/igpm/v1` | [INDICES] IGPM - Lista de indices |
| `GET /api/indices/igpm/v1/ultimos` | [INDICES] IGPM - Últimos indices |
| `GET /api/indices/igpm/v1/intervalo` | [INDICES] IGPM - Lista de indices por Intervalo |
| `GET /api/isbn/v1/{isbn}` | [ISBN] Informações sobre o livro a partir do ISBN |
| `GET /api/ncm/v1` | [NCM] Retorna informações de todos os NCMs |
| `GET /api/ncm/v1?search={termo}` | [NCM] Pesquisa por NCMs a partir de um código ou descrição. |
| `GET /api/ncm/v1/{code}` | [NCM] Busca as informações de um NCM a partir de um código |
| `GET /api/oms/cid10/v1` | [OMS] Lista todos os códigos CID-10 |
| `GET /api/oms/cid10/v1/{code}` | [OMS] Busca um código CID-10 |
| `GET /api/pix/v1/participants` | [PIX] Retorna informações de todos os participantes do PIX no dia atual ou último dia útil. |
| `GET /api/registrobr/v1/{domain}` | [REGISTRO BR] Avalia o status de um dominio .br |
| `GET /api/solar/v1` | [Solar Incidence] Busca por incidência solar para um local específico. |
| `GET /api/status/v1` | [Status] Status da API |
| `GET /api/taxas/v1` | [TAXAS] Retorna as taxas de juros e alguns índices oficiais do Brasil |
| `GET /api/taxas/v1/{sigla}` | [TAXAS] Busca as informações de uma taxa a partir do seu nome/sigla |
| `GET /api/tickers/b3/acoes/v1` | [TICKERS] Retorna a lista de tickers das empresas listadas na B3 |
| `GET /api/tickers/b3/fundos/v1/{typeFund}` | [TICKERS] Retorna a lista de tickers de fundos de investimento listados na B3 |
| `GET /api/tuss/v1` | [TUSS] Lista termos TUSS (Terminologia Unificada da Saúde Suplementar) com suporte a busca por nome e código |
| `GET /api/tuss/v1/{tuss}` | [TUSS] Detalhe de um termo TUSS pelo código |
| `GET /api/tuss/v1/search` | [TUSS] Busca avançada de termos TUSS |
| `GET /api/tuss/v1/autocomplete` | [TUSS] Autocomplete de termos TUSS |
| `GET /api/universities/v1` | [UNIVERSITY] Busca as informações de universidades do brasil |
| `GET /api/universities/v1/{id}` | [UNIVERSITY] Filtra uma universidade pelo id |

## Rotas detalhadas

### BANKS

Informações sobre sistema bancário

#### `GET /api/banks/v1`

Retorna informações de todos os bancos do Brasil — Retorna uma lista com os dados de todos os bancos. Exemplo de uso: `GET https://brasilapi.com.br/api/banks/v1`.

- **200** Success → `Bank[]`

#### `GET /api/banks/v1/{code}`

Busca as informações de um banco a partir de um código — Retorna os dados de um banco a partir do código informado. Exemplo de uso: `GET https://brasilapi.com.br/api/banks/v1/1`.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `code` | path | sim | integer | O código do banco **Pode ser obtido nesse endpoint** Ex: `1` |

- **200** Success → `Bank`
- **404** O código do banco não foi encontrado → `ErrorMessage`

### CAMBIO

Informações referentes ao Cambio

#### `GET /api/cambio/v1/moedas`

Lista todas as moedas disponíveis para consulta de câmbio. — Retorna a lista completa de moedas que podem ser utilizadas como parâmetros nos endpoints de consulta de câmbio, incluindo informações sobre símbolo, nome e tipo de cada moeda.

- **200** Success → `Moedas[]`
- **500** Erro interno ao buscar moedas. → `ErrorMessage`

#### `GET /api/cambio/v1/cotacao/{moeda}/{data}`

Busca pelo câmbio do Real com outra moeda, em uma data específica — Consulta o câmbio da moeda desejada em relação ao Real, em uma data específica. **OBS: Para finais de semana e feriados, a data retornada será o último dia útil disponível.**

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `moeda` | path | sim | string | A moeda alvo desejada (AUD, CAD, CHF, DKK, EUR, GBP, JPY, SEK, USD). Para maiores informações, consulte: /cambio/v1/moedas |
| `data` | path | sim | string | A data desejada, o formato deve ser: YYYY-MM-DD. Os dados só estão disponíveis a partir de 28/11/1984. |

- **200** Success → `CambioRetorno`
- **404** API de Câmbio retorna Erro → `ErrorMessage`

### Candidaturas

#### `GET /api/eleicoes/candidaturas`

Lista candidaturas por município, cargo e eleição

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `election` | query | sim | string |  |
| `year` | query | sim | string |  |
| `municipality` | query | sim | string |  |
| `position` | query | sim | string |  |

- **200** Lista de candidaturas encontradas → `Candidatura[]`
- **400** Parâmetros inválidos → `—`
- **500** Erro interno ao buscar candidaturas → `—`

#### `GET /api/eleicoes/candidaturas/{candidato}`

Busca as informações completas de um candidato específico

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `candidato` | path | sim | string |  |
| `election` | query | sim | string |  |
| `year` | query | sim | string |  |
| `municipality` | query | sim | string |  |

- **200** Dados detalhados do candidato → `CandidatoDetalhado`
- **400** Parâmetros inválidos → `—`
- **404** Candidato não encontrado → `—`

### CEP

Informações referentes a CEPs

#### `GET /api/cep/v1/{cep}`

Busca por CEP com múltiplos providers de fallback. — A busca utiliza como fonte principal o OpenCep, caso não encontre o CEP é buscado em diversos outros providers de CEP.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cep` | path | sim | integer | O CEP (Código de Endereçamento Postal) é um sistema de códigos que visa racionalizar o processo de encaminhamento e entrega de correspondências através da divisão do país em regiões postais. ... Atualmente, o CEP é composto por oito dígitos, cinco de um lado e três de outro. Cada algarismo do CEP possui um significado. |

- **200** Success → `Address`
- **404** Todos os serviços de CEP retornaram erro. → `CepError`

### CEP V2

A geolocalização dos CEPs estão suscetíveis a erros, pois as coordenadas são provindas do OpenStreetMap. Quando disponível, o CEP também é utilizado para refinar a busca e reduzir ambiguidades. Caso encontre algum erro você poderá corrigir no próprio OpenStreetMap que será refletido no CEP V2.

#### `GET /api/cep/v2/{cep}`

Busca por CEP com múltiplos providers e geolocalização. — Versão 2 do serviço de busca por CEP que inclui informações de geolocalização (latitude e longitude) além dos dados básicos de endereço. Utiliza múltiplos provedores com sistema de fallback para garantir maior disponibilidade.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cep` | path | sim | string | CEP a ser consultado. Deve conter exatamente 8 dígitos, com ou sem formatação (hífen). Exemplo: 01310-930 ou 01310930. Ex: `01310930` Padrão: `^[0-9]{8}$|^[0-9]{5}-[0-9]{3}$` |

- **200** Success → `AddressV2`
- **400** CEP inválido ou mal formatado. → `ErrorMessage`
- **404** CEP não encontrado em nenhum provedor. → `ErrorMessage`
- **500** Erro interno no serviço de CEP. → `ErrorMessage`

### CEP V3

#### `GET /api/cep/v3/{cep}`

Versão 3 do serviço de busca por CEP com múltiplos providers de fallback, com autocomplete de faixas de CEP.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cep` | path | sim | integer | O CEP (Código de Endereçamento Postal) é um sistema de códigos que visa racionalizar o processo de encaminhamento e entrega de correspondências através da divisão do país em regiões postais. ... Atualmente, o CEP é composto por oito dígitos, cinco de um lado e três de outro. Cada algarismo do CEP possui um significado. |

- **200** Success → `AddressV3`
- **404** Todos os serviços de CEP retornaram erro. → `CepError`

### CNPJ

Consulta de informações empresariais através do CNPJ. Retorna dados cadastrais completos, situação fiscal, sócios, atividades econômicas e outras informações da Receita Federal.

#### `GET /api/cnpj/v1/{cnpj}`

Busca por CNPJ na API Minha Receita. — Retorna informações completas de uma empresa a partir do CNPJ, incluindo dados cadastrais, situação, sócios e atividades econômicas.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cnpj` | path | sim | string | O Cadastro Nacional da Pessoa Jurídica é um número único que identifica uma pessoa jurídica junto à Receita Federal. Deve conter 14 caracteres alfanuméricos (dígitos e letras de A a Z), com ou sem formatação (pontos, barras e hífen). Ex: `19131243000197` Padrão: `^[0-9A-Z]{12}[0-9]{2}$|^[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}/[0-9A-Z]{4}-[0-9]{2}$` |

- **200** Success → `CNPJ`
- **400** CNPJ inválido ou mal formatado. → `ErrorMessage`
- **404** CNPJ não encontrado na API Minha Receita. → `ErrorMessage`
- **503** Serviço de consulta temporariamente indisponível: falha ou tempo limite de 5 segundos na API Minha Receita. A resposta não deve ser armazenada em cache. → `ErrorMessage`

### Corretoras

Informações referentes a Corretoras ativas listadas na CVM

#### `GET /api/cvm/corretoras/v1`

Retorna as corretoras nos arquivos da CVM.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | query | não | string | Sigla da UF para filtrar corretoras (ex: SP). Opcional. Ex: `SP` |

- **200** Success → `Corretora[]`

#### `GET /api/cvm/corretoras/v1/{cnpj}`

Busca por corretoras nos arquivos da CVM.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cnpj` | path | sim | string | O Cadastro Nacional da Pessoa Jurídica é um número único que identifica uma pessoa jurídica e outros tipos de arranjo jurídico sem personalidade jurídica junto à Receita Federal. |

- **200** Success → `Corretora`
- **404** Não foi encontrado este CNPJ na listagem da CVM. → `ErrorMessage`

### CPF

Informações referentes a CPFs

#### `GET /api/cpf/v1/{cpf}`

Verifica o CPF e caso válido retorna sua região

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `CPF` | path | sim | string | O CPF (Cadastro de Pessoas Físicas) é um sistema de códigos de registro de contribuintes mantido pela Receita Federal que representa unicamente uma pessoa física no Brasil. |
| `cpf` | path | sim | string | (não documentado no spec) |

- **200** Success → `CPFInfo`
- **400** CPF em um padrão inválido → `ErrorMessage`

### CPTEC

Dados meteorológicos e oceanográficos do Centro de Previsão de Tempo e Estudos Climáticos (CPTEC/INPE). Inclui previsões do tempo, condições atuais, informações sobre cidades e previsões oceânicas.

#### `GET /api/cptec/v1/cidade`

Listar localidades — Retorna listagem com todas as cidades junto a seus respectivos códigos presentes nos serviços da CPTEC. O Código destas cidades será utilizado para os serviços de meteorologia e a ondas (previsão oceânica) fornecido pelo centro. Leve em consideração que o WebService do CPTEC as vezes é instável, então se não encontrar uma determinada cidade na listagem completa, tente buscando por parte de seu nome no endpoint de busca.

- **200**  → `City[]`

#### `GET /api/cptec/v1/cidade/{name}`

Buscar localidades — Retorna listagem com todas as cidades correspondentes ao termo pesquisado junto a seus respectivos códigos presentes nos serviços da CPTEC. O Código destas cidades será utilizado para os serviços de meteorologia e a ondas (previsão oceânica) fornecido pelo centro.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `name` | path | sim | string | Nome ou parte do nome da cidade a ser buscada Ex: `Chiforímpola` |

- **200**  → `City[]`
- **404** Not Found → `ErrorMessage`

#### `GET /api/cptec/v1/clima/capital`

Condições atuais nas capitais — Retorna condições meteorológicas atuais nas capitais do país, com base nas estações de solo de seu aeroporto.

- **200**  → `Currentcondicao[]`

#### `GET /api/cptec/v1/clima/aeroporto/{airport}`

Condições atuais no aeroporto (/cptec/v1/clima/aeroporto/:icaoCode) — Retorna condições meteorológicas atuais no aeroporto solicitado. Este endpoint utiliza o código ICAO (4 dígitos) do aeroporto.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `airport` | path | sim | string | Código ICAO (4 dígitos) do aeroporto desejado Ex: `SBGR` |

- **200**  → `Currentcondicao`
- **404** Not Found → `ErrorMessage`

#### `GET /api/cptec/v1/clima/previsao/{cityCode}`

Previsão meteorológica para uma cidade — Retorna Pervisão meteorológica para 1 dia na cidade informada.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cityCode` | path | sim | integer | Código da cidade fornecido pelo endpoint /cidade Ex: `999` |

- **200**  → `ClimaPrediction`
- **404** Not Found → `ErrorMessage`

#### `GET /api/cptec/v1/clima/previsao/{cityCode}/{days}`

Previsão meteorológica para, até, 6 dias — Retorna a previsão meteorológica para a cidade informada para um período de 1 até 6 dias. Devido a inconsistências encontradas nos retornos da CPTEC nossa API só consegue retornar com precisão o período máximo de 6 dias.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cityCode` | path | sim | integer | Código da cidade fornecido pelo endpoint /cidade Ex: `999` |
| `days` | path | sim | integer | Quantidade de dias desejado para a previsão Ex: `5` |

- **200**  → `ClimaPrediction`

#### `GET /api/cptec/v1/clima/previsao/semana/{lat}/{long}`

Previsão meteorológica com base na latitude e longitude — Retorna a previsão meteorológica para a cidade com base na latitude e longitude informada para um período de até 7 dias. Devido a inconsistências encontradas nos retornos da CPTEC nossa API só consegue retornar com precisão o período máximo de 6 dias.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `lat` | path | sim | float | Latitude de uma cidade Ex: `-21.166666` |
| `long` | path | sim | float | Longitude de uma cidade Ex: `-50.184665928` |

- **200**  → `ClimaPrediction`

#### `GET /api/cptec/v1/ondas/{cityCode}`

Previsão oceânica — Retorna a previsão oceânica para a cidade informada para 1 dia

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cityCode` | path | sim | integer | Código da cidade fornecido pelo endpoint /cidade Ex: `241` |

- **200**  → `OndasPrediction`

#### `GET /api/cptec/v1/ondas/{cityCode}/{days}`

Previsão oceânica para, até, 6 dias — Retorna a previsão oceânica para a cidade informada para um período de, até, 6 dias.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cityCode` | path | sim | integer | Código da cidade fornecido pelo endpoint /cidade Ex: `241` |
| `days` | path | sim | integer | Quantidade de dias desejada para a previsão Ex: `2` |

- **200**  → `OndasPrediction`
- **400** Bad Request → `ErrorMessage`
- **404** Not Found → `ErrorMessage`

### DDD

Informações relacionadas a DDDs

#### `GET /api/ddd/v1`

Retorna estado e lista de DDD

- **200** Success → `DDDAll[]`
- **404** DDD não encontrado → `ErrorMessage`
- **500** Todos os serviços de DDD retornaram erro. → `ErrorMessage`

#### `GET /api/ddd/v1/{ddd}`

Retorna estado e lista de cidades por DDD

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `ddd` | path | sim | integer | DDD significa Discagem Direta à Distância. É um sistema de ligação telefônica automática entre diferentes áreas urbanas nacionais. O DDD é um código constituído por 2 dígitos que identificam as principais cidades do país e devem ser adicionados ao nº de telefone, juntamente com o código da operadora. |

- **200** Success → `DDDInfo`
- **404** DDD não encontrado → `ErrorMessage`
- **500** Todos os serviços de DDD retornaram erro. → `ErrorMessage`

#### `GET /api/ddd/uf/v1/{uf}`

Retorna lista de DDD contendo as cidades

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | UF representa a sigla dos estados brasileiros. |

- **200** Success → `DDDInfo[]`
- **404** DDD não encontrado → `ErrorMessage`
- **500** Todos os serviços de DDD retornaram erro. → `ErrorMessage`

#### `GET /api/ddd/v2/{ddd}`

Retorna lista de estados e lista de cidades por DDD

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `ddd` | path | sim | integer | DDD significa Discagem Direta à Distância. É um sistema de ligação telefônica automática entre diferentes áreas urbanas nacionais. O DDD é um código constituído por 2 dígitos que identificam as principais cidades do país e devem ser adicionados ao nº de telefone, juntamente com o código da operadora. |

- **200** Success → `DDDInfo[]`
- **404** DDD não encontrado → `ErrorMessage`
- **500** Todos os serviços de DDD retornaram erro. → `ErrorMessage`

### Dias Úteis

Busca de dias úteis com base em um intervalo de datas.

#### `GET /api/diasuteis/v1`

Busca todos os dias úteis entre duas datas — Retorna todos os dias úteis entre `dataInicial` e `dataFinal`, considerando ou não os feriados nacionais.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `dataInicial` | query | sim | string | Data inicial no formato YYYY-MM-DD |
| `dataFinal` | query | sim | string | Data final no formato YYYY-MM-DD |
| `incluirFeriadosNacionais` | query | não | boolean | Define se os feriados nacionais devem ser considerados. Aceita 'true' ou 'false'. |

- **200** Dias úteis retornados com sucesso → `DiasUteisResponse`
- **400** Parâmetro(s) ausente(s) ou inválido(s) → `ErrorMessage`

### Eleições

#### `GET /api/eleicoes/anos-eleitorais`

Lista todos os anos eleitorais disponíveis

- **200** Lista de anos eleitorais → `integer[]`
- **500** Erro ao buscar anos eleitorais → `—`

#### `GET /api/eleicoes/cargos-por-municipio`

Lista cargos disponíveis em determinado município

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `election` | query | sim | string |  |
| `municipality` | query | sim | string |  |

- **200** Cargos encontrados → `CargosPorMunicipio`
- **400** Parâmetros inválidos → `—`
- **500** Erro interno → `—`

#### `GET /api/eleicoes/ordinarias`

Lista todas as eleições ordinárias da base do TSE

- **200** Lista de eleições ordinárias → `EleicoesOrdinarias`
- **500** Erro ao buscar eleições ordinárias → `—`

### Feriados

#### `GET /api/feriados/v1`

Feriados nacionais (requer ano) — Informe um ano no path para obter os feriados. Sem o ano, retorna erro 400.

- **400** Ano obrigatório → `ErrorMessage`

### Feriados Nacionais

Consulta de feriados nacionais brasileiros. Calcula automaticamente feriados móveis (como Páscoa, Carnaval) e inclui todos os feriados fixos estabelecidos pela legislação federal.

#### `GET /api/feriados/v1/{ano}`

Lista os feriados nacionais de determinado ano. — Retorna a lista completa de feriados nacionais para o ano especificado. Calcula automaticamente os feriados móveis baseados na data da Páscoa e inclui todos os feriados fixos estabelecidos pela legislação brasileira.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `ano` | path | sim | integer | Ano para calcular os feriados. Deve ser um número inteiro entre 1900 e 2199. mín: 1900. máx: 2199. |
| `uf` | query | não | string | Sigla da UF (opcional) para incluir os feriados estaduais. Ex: SP, RJ, MG. |

- **200** Success → `Holiday[]`
- **400** Ano não informado. → `ErrorMessage`
- **404** Ano fora do intervalo suportado. → `ErrorMessage`
- **500** Erro interno no serviço de feriados. → `ErrorMessage`

### FIPE

Tabela FIPE de preços de veículos. Consulta valores de carros, motos e caminhões usados segundo a Fundação Instituto de Pesquisas Econômicas. Inclui dados históricos e atuais.

#### `GET /api/fipe/marcas/v1/{vehicleType}`

Lista as marcas de veículos referente ao tipo de veículo

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `vehicleType` | path | sim | string | Os tipos suportados são `caminhoes`, `carros` e `motos`. Quando o tipo não é específicado são buscada as marcas de todos os tipos de veículos |
| `tabela_referencia` | query | não | integer | Código da tabela fipe de referência. Por padrão é utilizado o código da tabela fipe atual. |

- **200** Success → `MarcaFIPE[]`
- **400** Tabela de referência inválida → `ErrorMessage`

#### `GET /api/fipe/preco/v1/{fipeCode}`

Consulta o preço do veículo segundo a tabela FIPE. — Retorna informações detalhadas sobre o preço de um veículo específico de acordo com a tabela FIPE, incluindo valor, marca, modelo e outras informações relevantes.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `fipeCode` | path | sim | string | Código FIPE do veículo que identifica unicamente um modelo específico na tabela FIPE. Exemplo: 001004-9 para Fiat Palio EX 1.0. Ex: `001004-9` Padrão: `^[0-9]{6}-[0-9]$` |
| `tabela_referencia` | query | não | integer | Código da tabela FIPE de referência para consulta. Se não especificado, utiliza a tabela mais atual disponível. Ex: `295` |

- **200** Success → `VeiculoFIPE[]`
- **400** Requisição inválida → `ErrorMessage`

#### `GET /api/fipe/tabelas/v1`

Lista as tabelas de referência existentes.

- **200** Success → `TabelaFIPE[]`

#### `GET /api/fipe/veiculos/v1/{vehicleType}/{makerCode}`

Lista os veículos de acordo com a marca e o tipo de veículo — Retorna todos os modelos de veículos disponíveis para uma determinada marca. Utilizado como o segundo passo no fluxo de consultas aninhadas (Marca -> Modelo -> Ano -> Detalhes). O campo `valor` retornado pode ser utilizado para consultas de anos.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `vehicleType` | path | sim | string | Os tipos suportados são `caminhoes`, `carros` e `motos`. |
| `makerCode` | path | sim | integer | Código da marca do veiculo. Para consultar as marcas acesse a rota `/fipe/marcas/v1/` |
| `tabela_referencia` | query | não | integer | Código da tabela fipe de referência. Por padrão é utilizado o código da tabela fipe atual. |

- **200** Success → `VeiculoMarcaFIPE[]`
- **400** Requisição inválida → `ErrorMessage`

#### `GET /api/fipe/anos/v1/{vehicleType}/{makerCode}/{modelCode}`

Lista os anos e combustíveis disponíveis para um modelo de veículo específico — Retorna a lista de anos de fabricação e os respectivos tipos de combustível para um modelo. Utilizado como o terceiro passo do fluxo de consultas (Marca -> Modelo -> Ano -> Detalhes) para identificar exatamente qual versão do veículo se deseja obter o preço.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `vehicleType` | path | sim | string | Os tipos suportados são `caminhoes`, `carros` e `motos`. |
| `makerCode` | path | sim | integer | Código da marca. |
| `modelCode` | path | sim | integer | Código do modelo. |
| `tabela_referencia` | query | não | integer | Código da tabela FIPE de referência. |

- **200** Success → `AnoFIPE[]`
- **400** Requisição inválida → `ErrorMessage`

#### `GET /api/fipe/detalhes/v1/{vehicleType}/{makerCode}/{modelCode}/{yearCode}`

Consulta os dados completos de um veículo (preço e código FIPE) usando a hierarquia de navegação — Retorna o preço final, código FIPE e demais detalhes do veículo. É o último passo do fluxo de consultas (Marca -> Modelo -> Ano -> Detalhes) para obter o valor na tabela FIPE quando você ainda não possui o código FIPE em mãos.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `vehicleType` | path | sim | string |  |
| `makerCode` | path | sim | integer |  |
| `modelCode` | path | sim | integer |  |
| `yearCode` | path | sim | string | Código do ano. Exemplo: `1998-1` |
| `tabela_referencia` | query | não | integer |  |

- **200** Success → `VeiculoFIPE`
- **400** Requisição inválida → `ErrorMessage`

#### `GET /api/fipe/marcas/v1`

Lista as marcas de todos os tipos de veículo — Retorna as marcas de veículos de todos os tipos (carros, motos e caminhões), com tabela de referência opcional.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `tabela_referencia` | query | não | string | Código da tabela de referência (opcional). |

- **200** Lista de marcas → `{nome: string, valor: string}[]`
- **400** Tabela de referência inválida → `ErrorMessage`

### Fundos de investimento

Informações referentes a Fundos de investimentos registrados na CVM

#### `GET /api/cvm/fundos/v1`

Retorna lista de fundos de investimentos registrados na CVM. — Lista de dados cadastrais de fundos de investimento estruturados e não Estruturados (ICVM 555/ICVM 175). São retornados fundos ativos e cancelados. Devido ao grande volume, utilizamos paginação para acesso dos dados.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `page` | query | não | number | Indica paginação necessária para pesquisa. |
| `size` | query | não | number | Tamanho de elementos em cada página (1 a 200). |

- **200** Success → `FundListResponse`

#### `GET /api/cvm/fundos/v1/{cnpj}`

Busca por detalhes de um registro de fundo na CVM.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cnpj` | path | sim | string | O Cadastro Nacional da Pessoa Jurídica é um número único que identifica uma pessoa jurídica e outros tipos de arranjo jurídico sem personalidade jurídica junto à Receita Federal. |

- **200** Success → `FundDetails`
- **404** Não foi encontrado este CNPJ na listagem da CVM. → `ErrorMessage`

### Geolocalização

Informações relacionadas à geolocalização

#### `GET /api/geolocation/v1`

Retorna cidade e país pela latitude e longitude

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `latitude` | query | sim | string | Latitude geográfica. Um número decimal que representa a coordenada norte-sul. |
| `longitude` | query | sim | string | Longitude geográfica. Um número decimal que representa a coordenada leste-oeste. |

- **200** Success → `GeolocationInfo`
- **400** Geolocalização inválida → `ErrorMessage`
- **500** Erro ao buscar informações sobre a geolocalização → `ErrorMessage`

### HOSPITAIS

Estabelecimentos que o Ministério da Saúde habilitou por portaria para um atendimento específico: manter soro antiveneno, ou ser referência em oncologia ou em doenças raras. Inclui os centros CIATOX. Em emergência ligue 192 (SAMU); em acidente com peçonhento, ligue ao CIATOX antes de se deslocar. Extraído de documentos do Ministério da Saúde pelo MapaSUS — não é serviço oficial do órgão.

#### `GET /api/hospitais/v1`

Pesquisa hospitais habilitados para animais peçonhentos, oncologia ou doenças raras — A base cobre apenas essas três habilitações — não é um cadastro geral de hospitais. Devolve nome, endereço, telefone, código CNES, coordenadas e a lista de atendimentos habilitados de cada estabelecimento. Todos os filtros são opcionais e se combinam com E lógico; sem nenhum, devolve o conjunto completo paginado. O filtro principal é atendimento, que sozinho descobre em qual das três procurar.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `vertical` | query | não | string (peconhentos \| oncologia \| raras) | Restringe a uma categoria inteira. Opcional e raramente necessário, já que atendimento identifica a vertical sozinho. Use para listar tudo de uma categoria, como todos os hospitais de oncologia de um estado. Ex: `peconhentos` |
| `uf` | query | não | string | Sigla da unidade federativa. Ex: `SP` Padrão: `^[A-Za-z]{2}$` |
| `municipio` | query | não | string | Busca parcial pelo nome do município (ignora acentos e caixa). Ex: `campinas` |
| `atendimento` | query | não | string | Filtro principal: um só termo e ele descobre a vertical. Aceita nome popular do animal (escorpiao, cascavel, jararaca), nome do soro (crotalico, Crotalic), habilitação (radioterapia, cacon, terapia-genica) ou código de portaria (17.07, 35.16). Acento, caixa e hífen são indiferentes. Lista completa em /hospitais/v1/opcoes. Ex: `escorpiao` |
| `q` | query | não | string | Busca livre por nome ou endereço do estabelecimento. Ex: `santa casa` |
| `limit` | query | não | integer | Quantidade máxima de itens a retornar. Valores acima de 500 são limitados a 500. Ex: `50` mín: 1. máx: 500. padrão: 100. |
| `offset` | query | não | integer | Deslocamento inicial para paginação. Ex: `0` mín: 0. padrão: 0. |

- **200** Success → `HospitaisResponse`
- **400** Parâmetro inválido → `ErrorMessage`

#### `GET /api/hospitais/v1/proximos`

Encontra o hospital habilitado mais próximo para peçonhentos, oncologia ou doenças raras — Considera apenas os hospitais habilitados nas três verticais, não a rede de saúde inteira. Devolve os que estão dentro de um raio, ordenados da menor para a maior distância, cada um com distancia_km. Informe a origem por cep, por latitude e longitude, ou por municipio e uf. Só entram estabelecimentos com coordenada conhecida, hoje 99,7% do total.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cep` | query | não | string | CEP de origem. Alternativo a `latitude`/`longitude` e a `municipio`/`uf`. Ex: `13280000` |
| `latitude` | query | não | number | Latitude de origem. Deve ser usada junto de `longitude`. Ex: `-22.9` mín: -90. máx: 90. |
| `longitude` | query | não | number | Longitude de origem. Deve ser usada junto de `latitude`. Ex: `-47.05` mín: -180. máx: 180. |
| `municipio` | query | não | string | Município de origem. Deve ser usado junto de `uf`. Ex: `Campinas` |
| `uf` | query | não | string | UF de origem. Deve ser usada junto de `municipio`. Ex: `SP` Padrão: `^[A-Za-z]{2}$` |
| `raio_km` | query | não | number | Raio da busca em quilômetros. Ex: `50` mín: 0. máx: 200. padrão: 50. |
| `vertical` | query | não | string (peconhentos \| oncologia \| raras) | Restringe a uma categoria inteira. Opcional e raramente necessário, já que atendimento identifica a vertical sozinho. Use para listar tudo de uma categoria, como todos os hospitais de oncologia de um estado. Ex: `peconhentos` |
| `atendimento` | query | não | string | Restringe a busca a um atendimento. Mesmos valores aceitos em /hospitais/v1; a lista completa está em /hospitais/v1/opcoes. Ex: `escorpiao` |
| `limit` | query | não | integer | Quantidade máxima de itens a retornar. Ex: `20` mín: 1. máx: 500. padrão: 50. |
| `offset` | query | não | integer | Deslocamento inicial para paginação. Ex: `0` mín: 0. padrão: 0. |

- **200** Success → `HospitaisProximosResponse`
- **400** Origem não informada ou parâmetro inválido → `ErrorMessage`

#### `GET /api/hospitais/v1/opcoes`

Lista os soros antiveneno e as habilitações de oncologia e doenças raras pesquisáveis — Ponto de partida da API. Lista os 27 atendimentos aceitos em atendimento — nove soros antiveneno, nove habilitações de oncologia e nove áreas de doenças raras — cada um com rótulo em português, grafias alternativas, códigos de portaria cobertos e quantos estabelecimentos o oferecem. Serve para montar seletores sem depender desta documentação.

- **200** Success → `OpcoesResponse`

#### `GET /api/hospitais/v1/ciatox`

Lista os centros CIATOX de informação e assistência toxicológica — Em acidente com animal peçonhento ou intoxicação, a orientação oficial é ligar ao CIATOX antes de ir ao hospital: eles confirmam qual unidade tem o soro no momento e orientam os primeiros cuidados. O Disque-Intoxicação nacional é 0800 722 6001.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | query | não | string | Sigla da unidade federativa. Ex: `SP` Padrão: `^[A-Za-z]{2}$` |

- **200** Success → `CiatoxResponse`
- **400** UF inválida → `ErrorMessage`

#### `GET /api/hospitais/v1/cnes/{cnes}`

Busca hospitais pelo código CNES do estabelecimento — Localiza os registros de um estabelecimento pelo CNES (Cadastro Nacional de Estabelecimentos de Saúde), o identificador oficial nacional. A comparação ignora zeros à esquerda, pois parte dos documentos de origem os omite. A resposta é uma lista: o mesmo CNES pode aparecer em mais de um registro quando o estabelecimento é habilitado em programas diferentes. Um 404 significa apenas que o estabelecimento não está nos programas cobertos por esta API — ele pode existir no CNES.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `cnes` | path | sim | string | Código CNES do estabelecimento (apenas dígitos). Ex: `2077485` Padrão: `^\d{1,11}$` |

- **200** Success → `HospitalCnesResponse`
- **400** CNES inválido → `ErrorMessage`
- **404** Nenhum hospital com esse CNES nos programas cobertos → `ErrorMessage`

#### `GET /api/hospitais/v1/estados`

Totais e frescor dos dados por unidade federativa — Para cada UF, o total de hospitais e centros CIATOX no dataset e o frescor reportado pela fonte no momento da coleta do snapshot: `synced_at` é a última checagem dos documentos do Ministério da Saúde, `updated_at` é a data de publicação informada pelo gov.br e `status` indica o resultado da extração. Os campos de frescor podem ser nulos em snapshots antigos ou quando a fonte está despublicada.

- **200** Success → `EstadosResponse`

### IBGE

Informações sobre estados Provenientes do IBGE

#### `GET /api/ibge/municipios/v1/{uf}`

Retorna os municípios da unidade federativa — Retorna uma lista de municípios pertencentes à unidade federativa. Cada município contém o nome e o código IBGE correspondente.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |
| `providers` | query | não | string | Lista de provedores separados por vírgula. Provedores disponíveis: ; dados-abertos-br; gov; wikipedia |

- **200** Successo → `JSON (ver exemplo)`
- **400** UF ausente ou com formato inválido (deve ser exatamente duas letras A–Z) → `JSON (ver exemplo)`
- **404** Sigla com formato válido, mas não corresponde a um estado brasileiro → `JSON (ver exemplo)`
- **422** Parâmetro providers vazio ou com valores não suportados → `JSON (ver exemplo)`
- **500** Erro interno ao consultar os provedores → `—`

#### `GET /api/ibge/uf/v1`

Retorna informações de todos estados do Brasil

- **200** Success → `State[]`

#### `GET /api/ibge/uf/v1/{code}`

Busca as informações de um estado a partir da sigla ou código

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `code` | path | sim | string | (não documentado no spec) |

- **200** Success → `State`
- **404** O código / sigla do estado não foi encontrado → `ErrorMessage`

#### `GET /api/ibge/cnae/v1/classes`

Retorna as classes CNAE registradas no IBGE

- **200** Success → `Class[]`

#### `GET /api/ibge/cnae/v1/classes/{classe}`

Busca as classes CNAE a partir do código da classe

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `classe` | path | sim | string | Código da Classe CNAE como 01113 |

- **200** Success → `Class[]`
- **404** Classe CNAE não encontrada. → `ErrorMessage`

#### `GET /api/ibge/cnae/v1/divisoes/{divisao}`

Busca as classes CNAE a partir do código da divisão

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `divisao` | path | sim | string | Código da divisão CNAE como 99, 01, 05... |

- **200** Success → `Class[]`
- **404** Divisão CNAE não encontrada. → `ErrorMessage`

#### `GET /api/ibge/cnae/v1/grupos/{grupo}`

Busca as classes CNAE a partir do código do grupo

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `grupo` | path | sim | string | Código do grupo CNAE como 990, 239, etc. |

- **200** Success → `Class[]`
- **404** Grupo CNAE não encontrado. → `ErrorMessage`

#### `GET /api/ibge/regioes/v1/{regionCode}`

Busca as informações de uma região à partir da sigla ou código

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `regionCode` | path | sim | string | (não documentado no spec) |

- **200** Success → `State[]`
- **404** O código / sigla da região não foi encontrado → `ErrorMessage`

#### `GET /api/ibge/regioes/v1`

Retorna as informações das regiões do Brasil

- **200** Success → `Region[]`

#### `GET /api/ibge/uf/v1/regiao/{regionCode}`

Lista as UFs de uma região do Brasil — Retorna todas as Unidades Federativas (estados) pertencentes a uma região, identificada pelo código numérico (1=Norte, 2=Nordeste, 3=Sudeste, 4=Sul, 5=Centro-Oeste).

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `regionCode` | path | sim | integer | Código numérico da região (1 a 5). |

- **200** Lista de UFs da região → `State[]`
- **404** Região não encontrada → `ErrorMessage`

### IBPT

Informações sobre as alíquotas aplicadas ao NCM, NBS e LC 116 por estado

#### `GET /api/ibpt/versao/v1`

Retorna a versão atual da Tabela do IBPT — Essa rota pode ser utilizada para consultar qual a versão atual dos dados, ajudando na automatização de scripts de atualização.

- **200** Successo → `JSON (ver exemplo)`

#### `GET /api/ibpt/ncm/v1/{uf}`

Retorna as alíquotas de todos os NCMs do estado

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |

- **200** Successo → `ListaNCM`
- **400** UF inválida → `ErrorMessage`

#### `GET /api/ibpt/ncm/v1/{uf}/{codigo}`

Retorna as alíquotas do NCM específico

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |
| `codigo` | path | sim | string | Código do NCM, por exemplo 00000000, 01012100, etc. |
| `ex` | query | não | string | Exceção aplicada ao código do NCM, por exemplo 01, 02, etc. |

- **200** Successo → `ObjetoNCM`
- **400** NCM inválido → `ErrorMessage`
- **404** NCM inexistente → `ErrorMessage`

#### `GET /api/ibpt/nbs/v1/{uf}`

Retorna as alíquotas de todos os NBSs do estado

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |

- **200** Successo → `ListaNBS`
- **400** UF inválida → `ErrorMessage`

#### `GET /api/ibpt/nbs/v1/{uf}/{codigo}`

Retorna as alíquotas do NBS específico

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |
| `codigo` | path | sim | string | Código do NBS, por exemplo 101011000, 101012000, etc. |
| `ex` | query | não | string | Exceção aplicada ao código do NBS, por exemplo 01, 02, etc. |

- **200** Successo → `ObjetoNBS`
- **400** NBS inválido → `ErrorMessage`
- **404** NBS inexistente → `ErrorMessage`

#### `GET /api/ibpt/lc116/v1/{uf}`

Retorna as alíquotas de todos os LCs 116 do estado

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |

- **200** Successo → `ListaLC116`
- **400** UF inválida → `ErrorMessage`

#### `GET /api/ibpt/lc116/v1/{uf}/{codigo}`

Retorna as alíquotas do LC 116 específico

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `uf` | path | sim | string | Sigla da unidade federativa, por exemplo SP, RJ, SC, etc. |
| `codigo` | path | sim | string | Código do LC 116, por exemplo 0101, 0102, etc. |
| `ex` | query | não | string | Exceção aplicada ao código do LC 116, por exemplo 01, 02, etc. |

- **200** Successo → `ObjetoLC116`
- **400** LC 116 inválido → `ErrorMessage`
- **404** LC 116 inexistente → `ErrorMessage`

### INDICES

Informações referentes aos indices financeiros brasileiros IGP-M

#### `GET /api/indices/igpm/v1`

IGPM - Lista de indices — Retorna todos os valores de IGP-M desde sua criação

- **200** Success → `IGPM_LISTA[]`
- **500** Error → `IGPM_INTERNAL_ERROR`

#### `GET /api/indices/igpm/v1/ultimos`

IGPM - Últimos indices — Retorna todos os ultimos valores do IGP-M de acordo com a quantidade de meses informada

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `limit` | query | sim | integer | Quantidade de meses a serem obtidos dados Ex: `12` |

- **200** Success → `IGPM_LISTA[]`
- **400** Bad Request → `{message: string, type: string, name: string}`
- **500** Error → `IGPM_INTERNAL_ERROR`

#### `GET /api/indices/igpm/v1/intervalo`

IGPM - Lista de indices por Intervalo — Retorna todos os valores de IGP-M de acordo com o intervalo de datas informado

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `initial_date` | query | sim | date | Data inicial do intervalo Ex: `2005-02-10` |
| `final_date` | query | sim | date | Data final do intervalo Ex: `2005-03-10` |

- **200** Success → `IGPM_LISTA[]`
- **400** Bad Request → `{message: string, type: string, name: string}`
- **500** Error → `IGPM_INTERNAL_ERROR`

### ISBN

Informações sobre livros publicados no Brasil (prefixo 65 ou 85) a partir do ISBN, um sistema internacional de identificação de livros que utiliza números para classificá-los por título, autor, país, editora e edição.

#### `GET /api/isbn/v1/{isbn}`

Informações sobre o livro a partir do ISBN — Busca informações detalhadas de um livro utilizando seu código ISBN. Suporta múltiplos provedores de dados e formatos ISBN-10 e ISBN-13.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `isbn` | path | sim | string | O código ISBN do livro. Aceita tanto o formato de 10 dígitos (obsoleto) quanto o de 13 dígitos (atual). Pode conter ou não traços de formatação. Ex: `9788545702870` Padrão: `^[0-9]{10}([0-9]{3})?$|^[0-9-]{13,17}$` |
| `providers` | query | não | string (cbl \| mercado-editorial \| open-library \| google-books)[] | Lista de provedores separados por vírgula para busca do ISBN. Se não especificado, será realizada busca em todos os provedores disponíveis, retornando o resultado mais rápido. Ex: `['cbl', 'google-books']` |

- **200** Sucesso → `ISBNInfo`
- **400** ISBN inválido → `ErrorMessage`
- **404** ISBN não encontrado → `ErrorMessage`
- **500** Todos os serviços de ISBN retornaram erro → `ErrorMessage`

### NCM

Nomenclatura Comum do Mercosul (NCM) - Sistema de classificação de produtos para fins de tributação e controle de comércio exterior. Inclui consulta, busca e listagem completa de códigos NCM.

#### `GET /api/ncm/v1`

Retorna informações de todos os NCMs — Lista completa de todos os códigos NCM (Nomenclatura Comum do Mercosul) cadastrados. Inclui código, descrição e informações de vigência de cada NCM.

- **200** Success → `NCM[]`

#### `GET /api/ncm/v1?search={termo}`

Pesquisa por NCMs a partir de um código ou descrição. — Permite buscar códigos NCM utilizando código parcial ou palavras-chave na descrição. Útil para encontrar NCMs relacionados a um produto específico.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `search` | query | sim | string | Código parcial ou palavra-chave da descrição. Ex: `xampu` |

- **200** Success → `NCM[]`

#### `GET /api/ncm/v1/{code}`

Busca as informações de um NCM a partir de um código — Retorna informações detalhadas de um código NCM específico, incluindo descrição, dados de vigência e informações do ato legal que o criou.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `code` | path | sim | string | Código NCM a ser consultado. Pode conter ou não pontos de formatação (ex: 3305.10.00 ou 33051000). Ex: `33051000` |

- **200** Success → `NCM`
- **404** O código do NCM não foi encontrado → `ErrorMessage`

### OMS

#### `GET /api/oms/cid10/v1`

Lista todos os códigos CID-10 — Retorna a lista completa de códigos da Classificação Internacional de Doenças (CID-10) com seus nomes.

- **200** Lista de códigos CID-10 → `{codigo: string, nome: string}[]`

#### `GET /api/oms/cid10/v1/{code}`

Busca um código CID-10 — Retorna a doença correspondente ao código CID-10 informado.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `code` | path | sim | string | Código CID-10 (ex: A00, B34.2). |

- **200** Dados do código CID-10 → `{codigo: string, nome: string}`
- **404** CID-10 não encontrado → `ErrorMessage`

### PIX

Informações referentes ao PIX

#### `GET /api/pix/v1/participants`

Retorna informações de todos os participantes do PIX no dia atual ou último dia útil. — Os dados são extraídos da lista oficial de participantes publicada pelo Banco Central do Brasil, atualizada neste projeto em dias úteis. Em novembro de 2025 o Banco Central deixou de fornecer a data de início de operação dos participantes, por isso o campo inicio_operacao é retornado como nulo.

- **200** Success → `PIX_PARTICIPANTES[]`
- **500** Error → `{message: string, type: string, name: string}`

### REGISTRO BR

Avalia um dominio no registro.br

#### `GET /api/registrobr/v1/{domain}`

Avalia o status de um dominio .br

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `domain` | path | sim | string | O domínio ou nome a ser avaliado |

- **200** Success → `REGISTROBR`
- **400** Bad Request → `REGISTROBR_BAD_REQUEST`

### Solar Incidence

Informações referentes à incidência solar

#### `GET /api/solar/v1`

Busca por incidência solar para um local específico. — Consulta a incidência solar para um estado, cidade, município ou CEP.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `location` | query | sim | string | A localização para a qual a incidência solar será consultada. Pode ser um estado, cidade, município ou CEP. |

- **200** Success → `SolarIncidence`
- **500** Todos os serviços de incidência solar retornaram erro. → `ErrorMessage`

### Status

#### `GET /api/status/v1`

Status da API — Retorna o status de saúde da API, incluindo ambiente e região de execução.

- **200** Status da API → `{status: string, date: string, environment: string, aws: {region: string, function_version: string}}`

### TAXAS

Taxas de juros e índices oficiais

#### `GET /api/taxas/v1`

Retorna as taxas de juros e alguns índices oficiais do Brasil

- **200** Success → `Taxa[]`

#### `GET /api/taxas/v1/{sigla}`

Busca as informações de uma taxa a partir do seu nome/sigla

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `sigla` | path | sim | string | (não documentado no spec) |

- **200** Success → `Taxa`
- **404** Taxa ou Índice não foi encontrada → `ErrorMessage`

### TICKERS

Tickers do Brasil

#### `GET /api/tickers/b3/acoes/v1`

Retorna a lista de tickers das empresas listadas na B3 — Endpoint para obter a lista completa de tickers de empresas listadas na B3 (Brasil, Bolsa, Balcão)

- **200** Lista de tickers retornada com sucesso → `Ticker[]`
- **500** Erro ao obter os dados dos tickers → `—`

#### `GET /api/tickers/b3/fundos/v1/{typeFund}`

Retorna a lista de tickers de fundos de investimento listados na B3 — Endpoint para obter a lista completa de tickers de fundos de investimento listados na B3 de acordo com o tipo especificado

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `typeFund` | path | sim | string (FII \| SETORIAL \| FIAGRO-FII \| FIAGRO-FIDC \| FIAGRO-FIP \| FIP \| FIA) | Tipo de fundo de investimento |

- **200** Lista de tickers de fundos retornada com sucesso → `TickerInvestmentFund[]`
- **400** Tipo de fundo inválido ou não especificado → `—`
- **500** Erro ao obter os dados dos tickers → `—`

### TUSS

Termos e códigos TUSS (Terminologia Unificada da Saúde Suplementar). Permite listagem completa e busca por nome e por código.

#### `GET /api/tuss/v1`

Lista termos TUSS (Terminologia Unificada da Saúde Suplementar) com suporte a busca por nome e código — Retorna a lista completa de termos TUSS. Quando parâmetros de busca são fornecidos, retorna somente os itens que correspondem ao filtro. A busca por nome é case-insensitive e acento-insensitive; a busca por código considera apenas dígitos e casa pelo início do código. Suporta paginação via parâmetros limit e offset.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `name` | query | não | string | Busca parcial por nome do termo TUSS (ignora acentos e caixa). Ex: `Consulta` |
| `tuss` | query | não | string | Busca por código TUSS (somente dígitos), compara pelo início do código. Ex: `1010` |
| `limit` | query | não | integer | Quantidade máxima de itens a retornar (paginação). Ex: `50` mín: 1. |
| `offset` | query | não | integer | Deslocamento inicial para paginação (número de itens a pular). Ex: `0` mín: 0. |

- **200** Success → `TussResponse`

#### `GET /api/tuss/v1/{tuss}`

Detalhe de um termo TUSS pelo código

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `tuss` | path | sim | string | Código TUSS (somente dígitos) Ex: `10101012` |

- **200** Success → `TussTerm`
- **404** Código TUSS não encontrado → `ErrorMessage`

#### `GET /api/tuss/v1/search`

Busca avançada de termos TUSS — Busca com campo livre `q` mais filtros opcionais `name` e `tuss`. Suporta modos de correspondência via `match=prefix\|exact`, ordenação por `sort=tuss\|name` e `order=asc\|desc`, projeção de campos via `fields`, além de paginação `limit` e `offset`.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `q` | query | não | string | Busca livre; tokens com dígitos aplicam-se ao código TUSS, textos ao nome. Ex: `consulta 1010` |
| `name` | query | não | string | Filtro por nome (acento-insensitive). Ex: `Consulta` |
| `tuss` | query | não | string | Filtro por código TUSS (somente dígitos). Ex: `10101012` |
| `match` | query | não | string (prefix \| exact) | Modo de correspondência para `q`, `name` e `tuss`. Ex: `prefix` |
| `sort` | query | não | string (tuss \| name) | Campo de ordenação. Ex: `tuss` |
| `order` | query | não | string (asc \| desc) | Direção da ordenação. Ex: `asc` |
| `fields` | query | não | string | Projeção de campos (lista separada por vírgula). Ex: `tuss,name` |
| `limit` | query | não | integer | Quantidade máxima de itens a retornar (paginação). Ex: `50` mín: 1. |
| `offset` | query | não | integer | Deslocamento inicial para paginação. Ex: `0` mín: 0. |

- **200** Success → `TussResponse`

#### `GET /api/tuss/v1/autocomplete`

Autocomplete de termos TUSS — Sugestões leves para digitação com correspondência por prefixo em `name` e `tuss`. Limite padrão 10, máximo 20.

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `q` | query | não | string | Texto livre para sugestão. Ex: `consu` |
| `name` | query | não | string | Prefixo do nome. Ex: `Consu` |
| `tuss` | query | não | string | Prefixo do código TUSS (somente dígitos). Ex: `1010` |
| `limit` | query | não | integer | Quantidade máxima de sugestões (padrão 10). Ex: `10` mín: 1. máx: 20. |

- **200** Success → `TussSuggestion[]`

### UNIVERSITY

Informações sobre universidades brasileiras

#### `GET /api/universities/v1`

Busca as informações de universidades do brasil

- **200** Success → `JSON (ver exemplo)`

#### `GET /api/universities/v1/{id}`

Filtra uma universidade pelo id

| Parâmetro | Em | Obrig. | Tipo | Descrição |
|---|---|---|---|---|
| `id` | path | sim | string | (não documentado no spec) |

- **200** Success → `JSON (ver exemplo)`
- **404** O id não foi encontrado → `JSON (ver exemplo)`

## Schemas (modelos de resposta)

### Bank
- `ispb`*: string
- `name`*: string
- `code`*: integer
- `fullName`*: string
- `cnpj`: string? — CNPJ associado a instituicao para enriquecimento de endereco
- `headquarters_address`: {street: string?, number: string?, complement: string?, district: string?, city: string?, state: string?, zipCode: string?}
- `address_source`: string? (bcb_sedes_exact_match \| cnpj_exact_match \| name_based_match)
- `address_last_sync`: string?
- `address_confidence`: string (high \| medium \| low \| none)
- `logo_url`: string|null — URL do logo oficial da instituição (CDN logos-bancos-br, jsDelivr). Null quando não há logo mapeado.

### Moedas
Informações sobre uma moeda disponível para consulta de câmbio
- `simbolo`*: string — Código da moeda (ISO 4217) - exemplo: USD, EUR, BRL
- `nome`*: string — Nome completo da moeda
- `tipo_moeda`*: string — Tipo de moeda para classificação (A, B, etc.)

### CambioRetorno
- `moeda`*: string
- `data`*: string — Data da cotação, no formato YYYY-MM-DD. **OBS: Para finais de semana e feriados, a data retornada será o último dia útil disponível.**
- `cotacoes`*: Cotacao[] — Lista de cotações da moeda em relação ao Real

### Cotacao
- `paridade_compra`*: number — Valor da paridade de compra da moeda em relação ao Real
- `paridade_venda`*: number — Valor da paridade de venda da moeda em relação ao Real
- `cotacao_compra`*: number — Valor da cotação de compra da moeda em relação ao Real
- `cotacao_venda`*: number — Valor da cotação de venda da moeda em relação ao Real
- `data_hora_cotacao`*: string — Data e hora da cotação, no formato YYYY-MM-DD HH:mm:ss.SSS
- `tipo_boletim`*: string (ABERTURA \| INTERMEDIÁRIO \| FECHAMENTO PTAX) — Tipo de boletim da cotação

### Coordinates
- `longitude`*: string?
- `latitude`*: string?

### Location
- `type`*: string (Point)
- `coordinates`*: Coordinates

### AddressV2
Endereço completo com informações de geolocalização incluídas
- `cep`*: string — Código de Endereçamento Postal
- `state`*: string — Sigla do estado (UF)
- `city`*: string — Nome da cidade
- `neighborhood`*: string? — Nome do bairro (pode ser nulo)
- `street`*: string? — Nome da rua/logradouro (pode ser nulo)
- `timezoneName`*: string? — Nome da timezone do local (pode ser nulo)
- `location`*: Location — Coordenadas geográficas do endereço
- `ibge`: IbgeCodes — Códigos IBGE do município e do estado (podem ser nulos quando o provider não disponibiliza)

### Address
- `cep`*: string
- `state`*: string
- `city`*: string
- `neighborhood`*: string
- `street`*: string
- `service`*: string
- `ibge`: IbgeCodes — Códigos IBGE do município e do estado (podem ser nulos quando o provider não disponibiliza)

### IbgeCodes
Códigos IBGE associados ao endereço
- `city`: string? — Código IBGE do município (7 dígitos), pode ser nulo se o provider não disponibiliza
- `state`: string? — Código IBGE do estado (2 dígitos), pode ser nulo se a UF não puder ser identificada

### CepError
- `name`*: string
- `message`*: string
- `type`*: string
- `errors`*: Error[]

### Error
- `name`*: string
- `message`*: string
- `service`*: string

### AddressV3
Endereço completo com múltiplos providers de fallback e autocomplete de faixas
- `cep`*: string — Código de Endereçamento Postal
- `state`*: string — Sigla do estado (UF)
- `city`*: string — Nome da cidade
- `neighborhood`*: string? — Nome do bairro (pode ser nulo)
- `street`*: string? — Nome da rua/logradouro (pode ser nulo)
- `timezoneName`*: string? — Nome da timezone do local (pode ser nulo)
- `location`*: Location — Coordenadas geográficas do endereço
- `ibge`: IbgeCodes — Códigos IBGE do município e do estado (podem ser nulos quando o provider não disponibiliza)

### CNPJ
- `uf`: string — Sigla da unidade da federação em que se encontra o estabelecimento. Quando o estabelecimento estiver localizado no exterior, o campo será preenchido com 'EX'.
- `cep`: string — Código de endereçamento postal referente ao logradouro no qual o estabelecimento esta localizado
- `qsa`: {pais: string?, nome_socio: string, codigo_pais: integer?, faixa_etaria: string, cnpj_cpf_do_socio: string, qualificacao_socio: string, codigo_faixa_etaria: integer, data_entrada_sociedade: string, identificador_de_socio: integer (1 \| 2 \| 3), cpf_representante_legal: string?, nome_representante_legal: string?, codigo_qualificacao_socio: integer, qualificacao_representante_legal: string, codigo_qualificacao_representante_legal: integer}[] — Quadro de sócios e administradores
- `cnpj`: string — Número Cadastro Nacional da Pessoa Jurídica
- `pais`: string? — Nome do país onde se localiza o estabelecimento
- `email`: string? — E-mail do contribuinte
- `porte`: string? (NÃO INFORMADO \| MICRO EMPRESA \| EMPRESA DE PEQUENO PORTE \| DEMAIS) — Descrição do porte da empresa
- `bairro`: string — Bairro onde se localiza o estabelecimento
- `numero`: string — Número onde se localiza o estabelecimento. Quando não houver preenchimento do número haverá 'S/N'
- `ddd_fax`: string? — Contém o ddd e o número do fax
- `municipio`: string? — Nome do município de jurisdição onde se encontra o estabelecimento
- `logradouro`: string — Nome do logradouro onde se localiza o estabelecimento
- `cnae_fiscal`: integer — Código da Atividade Econômica PRINCIPAL do estabelecimento
- `codigo_pais`: integer? — Código do país onde se localiza o estabelecimento
- `complemento`: string — Complemento do endereço de localização do estabelecimento
- `codigo_porte`: integer (0 \| 1 \| 3 \| 5) — Código do porte da empresa. Valores possíveis: 0 (NÃO INFORMADO), 1 (MICRO EMPRESA), 3 (EMPRESA DE PEQUENO PORTE), 5 (DEMAIS).
- `razao_social`: string — Nome empresarial da pessoa jurídica
- `nome_fantasia`: string — Corresponde ao nome fantasia
- `capital_social`: integer — Capital social da empresa
- `ddd_telefone_1`: string — Contém o ddd e o número do telefone 1
- `ddd_telefone_2`: string? — Contém o ddd e o número do telefone 2
- `opcao_pelo_mei`: boolean? — Indicador da existência da opção pelo MEI. Valores possíveis: true (SIM), false (NÃO), null (OUTROS).
- `codigo_municipio`: integer? — Código do município de jurisdição onde se encontra o estabelecimento
- `cnaes_secundarios`: {codigo: integer, descricao: string}[]
- `natureza_juridica`: string — Natureza jurídica da empresa
- `regime_tributario`: {ano: integer?, cnpj_da_scp: string?, forma_de_tributacao: string, quantidade_de_escrituracoes: integer}[]
- `situacao_especial`: string? — Situação especial
- `opcao_pelo_simples`: boolean? — Indicador da existência da opção pelo Simples. Valores possíveis: true (SIM), false (NÃO), null (OUTROS).
- `situacao_cadastral`: integer (1 \| 2 \| 3 \| 4 \| 8) — Identifica a situação cadastral da empresa. Valores possíveis: 1 (NULA), 2 (ATIVA), 3 (SUSPENSA), 4 (INAPTA), 8 (BAIXADA).
- `data_opcao_pelo_mei`: string? — Data de opção pelo MEI
- `data_exclusao_do_mei`: string? — Data de exclusão do MEI
- `cnae_fiscal_descricao`: string — Descrição da Atividade Econômica PRINCIPAL do estabelecimento
- `codigo_municipio_ibge`: integer — Código do IBGE do município de jurisdição onde se encontra o estabelecimento
- `data_inicio_atividade`: string — Data de início das atividades
- `data_situacao_especial`: string? — Data em que a empresa entrou em situação especial
- `data_opcao_pelo_simples`: string? — Data da opção pelo Simples
- `data_situacao_cadastral`: string — Data da situação cadastral
- `nome_cidade_no_exterior`: string? — Nome da cidade no exterior
- `codigo_natureza_juridica`: integer — Código da natureza jurídica
- `data_exclusao_do_simples`: string? — Data da exclusão do Simples
- `motivo_situacao_cadastral`: integer — Código do motivo da situação cadastral.
- `ente_federativo_responsavel`: string — O ente federativo responsável é preenchido para os casos de órgãos e entidades do grupo de natureza jurídica 1XXX. Para as demais naturezas, este atributo fica em branco.
- `identificador_matriz_filial`: integer (1 \| 2) — Identifica se o CNPJ pertence a uma matriz ou filial. Valores possíveis: 1 (MATRIZ), 2 (FILIAL).
- `qualificacao_do_responsavel`: integer — Código de qualificação da pessoa física responsável pela empresa
- `descricao_situacao_cadastral`: string (NULA \| ATIVA \| SUSPENSA \| INAPTA \| BAIXADA) — Descrição textual da situação cadastral da empresa. Valores possíveis: 'NULA', 'ATIVA', 'SUSPENSA', 'INAPTA', 'BAIXADA'.
- `descricao_tipo_de_logradouro`: string — Descrição do tipo de logradouro
- `descricao_motivo_situacao_cadastral`: string — Descrição do motivo da situação cadastral
- `descricao_identificador_matriz_filial`: string (MATRIZ \| FILIAL) — Descrição textual do identificador de matriz ou filial. Valores possíveis: 'MATRIZ' ou 'FILIAL'.

### Corretora
- `cnpj`*: string
- `nome_social`*: string
- `nome_comercial`*: string
- `bairro`*: string
- `cep`*: string
- `codigo_cvm`*: string
- `complemento`*: string
- `data_inicio_situacao`*: string
- `data_patrimonio_liquido`*: string
- `data_registro`*: string
- `email`*: string
- `logradouro`*: string
- `municipio`*: string
- `pais`*: string
- `telefone`*: string
- `uf`*: string
- `valor_patrimonio_liquido`*: string

### CPFInfo
- `cpf`*: string
- `isValid`*: boolean
- `rf`*: integer
- `ufs`*: object

### City
Informações de uma cidade disponível nos serviços do CPTEC
- `nome`*: string — Nome da cidade
- `estado`*: string — Sigla do estado (UF)
- `regiao`*: string — Região geográfica do estado (Norte, Nordeste, Centro-Oeste, Sudeste ou Sul)
- `id`*: integer — Código único da cidade no sistema CPTEC

### Currentcondicao
- `codigo_icao`*: string — Código ICAO do aeroporto
- `atualizado_em`*: string — Data de última atualização em formato ISO.
- `pressao_atmosferica`*: integer — Pressão atmosférica medida na estação meteorológica do aeroporto expressa em hPa (Hectopascal).
- `visibilidade`*: string — Condição atual de visibilidade em metros.
- `vento`*: integer — Intensidade do vendo em km/h.
- `direcao_vento`*: integer — Direção do vento em graus (de 0° a 360°
- `umidade`*: integer — Umidade relativa do ar em porcentagem.
- `condicao`: string — Código da condição meteorológica
- `condicao_desc`: string — Texto descritivo para a condição meteorológica.
- `temp`*: float — Temperatura (em graus celsius)

### ClimaPrediction
- `cidade`*: string
- `estado`*: string
- `atualizado_em`*: string
- `clima`*: Clima[] — Lista com condições climáticas dia a dia

### Clima
- `data`*: string — Data em formato ISO
- `condicao`*: string — Código da condição meteorológica
- `min`*: integer — Temperatura mínima (em graus celsius) prevista.
- `max`*: integer — Temperatura máxima (em graus celsius) prevista.
- `indice_uv`*: float — O IUV representa o valor máximo diário da radiação ultravioleta, isto é, no período referente ao meio-dia solar, o horário de máxima intensidade de radiação solar.
- `condicao_desc`*: string — Texto descritivo para a condição meteorológica.

### OndasPrediction
- `cidade`*: string
- `estado`*: string
- `atualizado_em`*: string — Data no formato ISO
- `ondas`*: ondasdata[]

### ondasdata
- `data`*: string
- `ondas_data`*: ondas[]

### ondas
- `vento`*: float — Velocidade do vento em km/h.
- `direcao_vento`*: string — Sigla do ponto cardeal, colateral ou subcolateral que indica a direção do vento.
- `altura_onda`*: float — Altura em metros das ondas no município ou localidade litorâneo(a) selecionado(a) no determinado período do dia, representada por um número decimal.
- `direcao_onda`*: string — Sigla do ponto cardeal, colateral ou subcolateral que indica a direção das ondas.
- `agitacao`*: string — Texto que indica a agitação do mar.
- `hora`*: string — Hora do dia para a condição prevista

### DDDInfo
- `state`*: string
- `cities`*: string[]
- `ddd`: string
- `nome`: string
- `regiao`: Region

### DDDAll
- `state`*: string
- `ddds`*: string[]

### DiasUteisResponse
- `diasUteis`: string[]

### ErrorMessage
- `message`*: string
- `type`*: string
- `name`*: string

### Candidatura
- `id`: string
- `nome`: string
- `numero`: string
- `partido`: string
- `cargo`: string
- `municipio`: string

### CandidatoDetalhado
- `nome`: string
- `numero`: string
- `cpf`: string
- `dataNascimento`: string
- `municipio`: string
- `cargo`: string
- `partido`: {sigla: string, nome: string}
- `bens`: {descricao: string, valor: number}[]

### CargosPorMunicipio
- `unidadeEleitoral`: {nome: string, sigla: string, estado: string}
- `cargos`: {codigo: integer, nome: string, contagem: integer}[]

### EleicoesOrdinarias
`{id: string, ano: integer, turno: integer, tipo: string}[]`

### TabelaFIPE
- `codigo`*: integer
- `mes`*: string

### MarcaFIPE
- `nome`*: string
- `valor`*: integer

### VeiculoFIPE
Dados completos de um veículo conforme a tabela FIPE, incluindo preço e especificações
- `valor`*: string — Preço do veículo formatado em reais (ex: R$ 6.022,00)
- `marca`*: string — Nome da marca do veículo
- `modelo`*: string — Nome do modelo específico do veículo
- `anoModelo`*: integer — Ano de fabricação do modelo
- `combustivel`*: string — Tipo de combustível (Gasolina, Álcool, Flex, Diesel, etc.)
- `codigoFipe`*: string — Código FIPE único do veículo (formato: XXXXXX-X)
- `mesReferencia`*: string — Mês e ano de referência da tabela FIPE utilizada
- `tipoVeiculo`*: integer — Código do tipo de veículo (1=carro, 2=moto, 3=caminhão)
- `siglaCombustivel`*: string — Sigla do tipo de combustível (G, Á, F, D, etc.)
- `dataConsulta`*: string — Data e hora da consulta realizada

### VeiculoMarcaFIPE
- `modelo`*: string
- `valor`*: string

### AnoFIPE
- `nome`*: string
- `valor`*: string

### FundListResponse
- `data`*: any[]
- `page`*: number
- `size`*: number

### FundListData
- `cnpj`*: string
- `denominacao_social`*: string
- `codigo_cvm`*: string
- `tipo_fundo`*: string
- `situacao`*: string

### FundDetails
- `tipo_fundo`*: string|null
- `cnpj`*: string|null
- `denominacao_social`*: string|null
- `data_registro`*: string|null
- `data_constituicao`*: string|null
- `codigo_cvm`*: string|null
- `data_cancelamento`*: string|null
- `situacao`*: string|null
- `data_inicio_situacao`*: string|null
- `data_inicio_atividade`*: string|null
- `data_inicio_exercicio`*: string|null
- `data_fim_exercicio`*: string|null
- `classe`*: string|null
- `data_inicio_classe`*: string|null
- `rentabilidade`*: string|null
- `condominio`*: string|null
- `cotas`*: string|null
- `fundo_exclusivo`*: string|null
- `tributacao_longo_prazo`*: string|null
- `publico_alvo`*: string|null
- `entidade_investimento`*: string|null
- `taxa_performance`*: string|null
- `informacao_taxa_performance`*: string|null
- `taxa_administracao`*: string|null
- `informacao_taxa_administracao`*: string|null
- `valor_patrimonio_liquido`*: string|null
- `data_patrimonio_liquido`*: string|null
- `diretor`*: string|null
- `cnpj_administrador`*: string|null
- `administrador`*: string|null
- `tipo_pessoa_gestor`*: string|null
- `cpf_cnpj_gestor`*: string|null
- `gestor`*: string|null
- `cnpj_auditor`*: string|null
- `auditor`*: string|null
- `cnpj_custodiante`*: string|null
- `custodiante`*: string|null
- `cnpj_controlador`*: string|null
- `controlador`*: string|null
- `investimento_externo`*: string|null
- `classe_anbima`*: string|null

### GeolocationInfo
- `city`*: string
- `country`*: string

### Holiday
- `date`*: string — Data do feriado no formato ISO 8601 (YYYY-MM-DD)
- `type`*: string — Tipo do feriado (national, regional, etc.)
- `name`*: string — Nome resumido do feriado
- `fullName`: string — Nome completo do feriado (opcional)

### HospitalFonte
Procedência dos dados. `oficial` é sempre `false`: os dados vêm de documentos públicos do Ministério da Saúde, mas nem o MapaSUS nem a BrasilAPI são serviços oficiais do órgão.
- `nome`: string
- `url`: string
- `oficial`: boolean
- `documentos_de_origem`: string
- `aviso`: string

### Emergencia
Orientação de segurança devolvida em toda resposta. Exiba para o usuário final em qualquer interface construída sobre estes dados.
- `aviso`: string
- `samu`: string
- `disque_intoxicacao`: string
- `ciatox`: string

### Atendimento
- `vertical`: string
- `valor`: string — Valor a passar em `?atendimento=`.
- `rotulo`: string
- `aliases`: string[] — Outras grafias aceitas para o mesmo atendimento.
- `codigos`: string[] — Códigos de portaria cobertos. Presente apenas nas habilitações de oncologia e doenças raras.
- `total`: integer — Quantidade de estabelecimentos que oferecem este atendimento.

### OpcoesResponse
- `atualizado_em`: string
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `verticais`: {valor: string, total: integer}[]
- `atendimentos`: Atendimento[]

### HospitalHabilitacao
- `specialty`: string
- `habilitado_em`: string?
- `qualification_codes`: string[]

### Hospital
- `id`: integer — Identificador do estabelecimento, estável entre coletas.
- `state_code`: string — Sigla da unidade federativa.
- `city`: string — Município do estabelecimento.
- `name`: string — Nome como consta no documento oficial do Ministério da Saúde.
- `address`: string? — Endereço como consta no documento oficial. Pode vir incompleto ou sem número.
- `phones`: string? — Telefones publicados, em texto livre. Pode conter mais de um número.
- `cnes`: string? — Código do estabelecimento no Cadastro Nacional de Estabelecimentos de Saúde.
- `treatments`: string[] — Soros antiveneno que o estabelecimento mantém, em nomenclatura canônica. Preenchido na vertical de peçonhentos.
- `specialties`: HospitalHabilitacao[] — Habilitações oficiais com os códigos da portaria que as concede. Preenchido nas verticais de oncologia e doenças raras.
- `verticals`: string[] — Em quais verticais o estabelecimento é habilitado: venomous_animals, oncology e/ou rare_diseases. Um mesmo hospital pode estar em mais de uma.
- `lat`: number? — Latitude geocodificada a partir do endereço — não vem da fonte oficial e está sujeita a erro. Nulo quando não foi possível resolver.
- `lng`: number? — Longitude geocodificada. Mesmas ressalvas de lat.
- `extraction_source`: string — Como o registro foi extraído da fonte oficial: `pdf_text`, `pdf_ocr` ou `xlsx`.
- `requires_verification`: boolean — Indica extração de baixa confiança — o registro merece verificação manual antes de uso crítico.

### HospitalProximo
`Hospital + {distancia_metros: integer, distancia_km: number}`

### CiatoxCentro
- `id`: integer — Identificador do centro, estável entre coletas.
- `state_code`: string — Sigla da unidade federativa.
- `name`: string — Nome do centro como consta na publicação do Ministério da Saúde.
- `emergency_phone`: string? — Telefone de plantão para emergência toxicológica.
- `phones`: string[] — Demais telefones do centro.
- `source_url`: string — Página do Ministério da Saúde de onde o registro foi extraído.

### HospitaisResponse
- `total`: integer — Total de registros que atendem ao filtro, antes da paginação.
- `limit`: integer
- `offset`: integer
- `atualizado_em`: string — Data da última coleta do snapshot.
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `items`: Hospital[]

### HospitaisProximosResponse
- `total`: integer
- `limit`: integer
- `offset`: integer
- `origem`: {latitude: number, longitude: number}
- `raio_km`: number
- `atualizado_em`: string
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `items`: HospitalProximo[]

### CiatoxResponse
- `total`: integer
- `atualizado_em`: string
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `items`: CiatoxCentro[]

### HospitalCnesResponse
- `total`: integer — Quantidade de registros com o CNES informado (pode ser maior que 1 quando o estabelecimento aparece em mais de um programa).
- `atualizado_em`: string
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `items`: Hospital[]

### EstadoResumo
- `uf`: string
- `total_hospitais`: integer
- `total_ciatox`: integer
- `status`: string? — Resultado da extração da fonte para a UF (ex: ok, ok_ocr, error). Nulo quando o snapshot é anterior a essa coleta.
- `synced_at`: string? — Última checagem dos documentos do Ministério da Saúde pela fonte.
- `updated_at`: string? — Data de publicação do documento informada pelo gov.br. Nulo quando a fonte está despublicada.

### EstadosResponse
- `total`: integer — Quantidade de UFs presentes no dataset.
- `atualizado_em`: string
- `fonte`: HospitalFonte
- `emergencia`: Emergencia
- `items`: EstadoResumo[]

### State
- `id`*: integer
- `sigla`*: string
- `nome`*: string
- `regiao`*: Region
- `populacao_estimada`: integer? — Estimativa populacional mais recente do IBGE
- `periodo`: string? — Ano de referência da estimativa populacional

### Region
- `id`*: integer
- `sigla`*: string
- `nome`*: string

### Group
- `id`*: string
- `descricao`*: string
- `divisao`*: Division

### Section
- `id`*: string
- `descricao`*: string

### Division
- `id`*: string
- `descricao`*: string
- `secao`*: Section

### Class
- `id`*: string
- `descricao`*: string
- `grupo`*: Group
- `observacoes`*: any[]

### ListaNCM
- `codigo`*: string — Código do NCM.
- `ex`: string — Indica a exceção para um código do NCM. Um mesmo NCM pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 0 = NCM.
- `descricao`*: string — Descrição do NCM.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no NCM.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no NCM.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no NCM.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no NCM.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### ObjetoNCM
- `codigo`*: string — Código do NCM.
- `ex`: string — Indica a exceção para um código do NCM. Um mesmo NCM pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 0 = NCM.
- `descricao`*: string — Descrição do NCM.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no NCM.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no NCM.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no NCM.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no NCM.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### ListaNBS
- `codigo`*: string — Código do NBS.
- `ex`: string — Indica a exceção para um código do NBS. Um mesmo NBS pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 1 = NBS.
- `descricao`*: string — Descrição do NBS.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no NBS.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no NBS.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no NBS.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no NBS.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### ObjetoNBS
- `codigo`*: string — Código do NBS.
- `ex`: string — Indica a exceção para um código do NBS. Um mesmo NBS pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 1 = NBS.
- `descricao`*: string — Descrição do NBS.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no NBS.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no NBS.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no NBS.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no NBS.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### ListaLC116
- `codigo`*: string — Código do LC 116.
- `ex`: string — Indica a exceção para um código do LC 116. Um mesmo LC 116 pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 2 = LC 116.
- `descricao`*: string — Descrição do LC 116.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no LC 116.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no LC 116.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no LC 116.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no LC 116.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### ObjetoLC116
- `codigo`*: string — Código do LC 116.
- `ex`: string — Indica a exceção para um código do LC 116. Um mesmo LC 116 pode ter alíquotas incidentes diferentes para cada valor de exceção.
- `tipo`*: string — Tipo do código, 2 = LC 116.
- `descricao`*: string — Descrição do LC 116.
- `nacional_federal`*: float — Valor nacional (em porcentagem '%') da alíquota incidente no LC 116.
- `importados_federal`*: float — Valor importado (em porcentagem '%') da alíquota incidente no LC 116.
- `estadual`*: float — Valor estadual (em porcentagem '%') da alíquota incidente no LC 116.
- `municipal`*: float — Valor municipal (em porcentagem '%') da alíquota incidente no LC 116.
- `vigencia_inicio`*: string — Data inicio da vigência dessa alíquota.
- `vigencia_fim`*: string — Data final da vigência dessa alíquota.
- `chave`*: string — Chave da alíquota.
- `versao`*: string — Versão da tabela IBPT.
- `fonte`*: string — Fonte de onde foi retirado os dados da alíquota.

### IGPM_LISTA
- `date`*: string — Data/Hora de criação indice
- `value`*: number — Valor do indice

### IGPM_INTERNAL_ERROR
- `message`*: string — Mensagem do erro
- `type`*: string — Tipo do erro
- `name`*: string — Nome do erro

### Dimensions
- `width`*: float
- `height`*: float
- `unit`*: string (CENTIMETER \| INCH)

### Price
- `currency`*: string — Código ISO 4217
- `amount`*: float

### ISBNInfo
Dados completos de um livro obtidos através do ISBN, incluindo informações bibliográficas e comerciais
- `isbn`*: string — Código ISBN do livro (10 ou 13 dígitos)
- `title`*: string — Título principal do livro
- `subtitle`: string? — Subtítulo do livro (se disponível)
- `authors`: string[] — Lista de autores, tradutores e colaboradores
- `publisher`: string — Nome da editora responsável pela publicação
- `synopsis`: string? — Sinopse ou resumo do conteúdo do livro
- `dimensions`: Dimensions — Dimensões físicas do livro (largura x altura)
- `year`: integer — Ano de publicação
- `format`: string (PHYSICAL \| DIGITAL) — Formato de publicação do livro
- `page_count`: integer? — Número total de páginas
- `subjects`: string[] — Assuntos e categorias do livro
- `location`: string? — Local de publicação (cidade, estado)
- `retail_price`: Price — Preço de varejo sugerido (se disponível)
- `cover_url`: string? — URL da imagem da capa do livro
- `provider`*: string (cbl \| mercado-editorial \| open-library \| google-books) — Provedor que forneceu as informações do livro

### NCM
- `codigo`*: string — Código NCM formatado com pontos
- `descricao`*: string — Descrição do produto ou categoria
- `data_inicio`*: string — Data de início da vigência do código NCM
- `data_fim`*: string — Data de fim da vigência do código NCM
- `tipo_ato`*: string — Tipo do ato legal que criou o código NCM
- `numero_ato`*: string — Número do ato legal
- `ano_ato`*: string — Ano do ato legal

### PIX_PARTICIPANTES
- `ispb`*: string — ISPB
- `nome`*: string — Nome do participante
- `nome_reduzido`*: string — Nome reduzido do participante
- `modalidade_participacao`*: string — Modalidade de Participação
- `tipo_participacao`*: string — Tipo de participante
- `inicio_operacao`*: string — Date de inicio da operação

### REGISTROBR
- `status_code`*: integer — 0 - domínio disponível \| 1 - disponível com tickets concorrentes \| 2 - já registrado \| 3 - indisponível \| 4 - inválido \| 5 - aguardando processo de liberação \| 6 - disponível no processo de liberação em andamento \| 7 - disponível no processo de liberação em andamento com tickets concorrentes \| 8 - erro \| 9 - domínio em processo de liberação competitivo \| 10 - desconhecido
- `status`*: string — AVAILABLE \| AVAILABLE_WITH_TICKET \| REGISTERED \| UNAVAILABLE \| INVALID_QUERY \| RELEASE_WAITING \| RELEASE_IN_PROGRESS \| RELEASE_IN_PROGRESS_WITH_TICKETS \| ERROR \| DOMAIN_PROCESS_RELEASE \| UNKNOW
- `fqdn`*: string — Domínio pesquisado
- `fqdnace`: string — fqdnace
- `suggestions`: any[] — Caso o dominio esteja indisponivel o registro podera sugerir extensões disponíveis para o registro
- `hosts`: any[] — CDN's de um domínio publicado
- `publication-status`: string — Status de um dominio registrado
- `expires-at`: Date — Vencimento do domínio
- `reasons`: any[] — Justificativas da indisponibilidade de registro ainda não registrado

### REGISTROBR_BAD_REQUEST
- `message`*: string — Mensagem de erro
- `type`*: string — Tipo do erro
- `name`*: string — Nome do erro

### SolarIncidence
- `sunrise`*: string
- `sunset`*: string
- `solar_noon`*: string
- `day_length`*: string
- `civil_twilight_begin`: string
- `civil_twilight_end`: string

### statewideHolidays
- `date`*: string
- `type`*: string
- `name`*: string
- `fullName`: string

### Taxa
- `nome`*: string
- `valor`*: decimal

### Ticker
- `code_CVM`: string
- `issuing_company`: string
- `company_name`: string
- `trading_name`: string
- `cnpj`: string
- `market_indicator`: string
- `type_BDR`: string
- `date_listing`: string
- `status`: string
- `segment`: string
- `segment_eng`: string
- `type`: string
- `market`: string

### TickerInvestmentFund
- `id`: number
- `type_name`: string?
- `acronym`: string
- `fund_name`: string
- `trading_name`: string

### TussTerm
- `tuss`*: string — Código TUSS do procedimento/evento.
- `name`*: string — Nome/descrição do procedimento/evento.

### TussResponse
- `total`*: integer — Total de itens encontrados antes da paginação.
- `limit`: integer? — Limite aplicado na paginação. Pode ser nulo quando não informado.
- `offset`*: integer — Deslocamento aplicado na paginação.
- `items`*: TussTerm[]

### TussSuggestion
- `tuss`*: string
- `name`*: string
# Índice de referência — documentação NF-e (mod. 55) e NFC-e (mod. 65)

> **Para o agente de IA:** este é o arquivo central de consulta da pasta `nfe-nfce/`.
> Leia este índice **antes** de abrir qualquer PDF. Ele existe para você abrir **apenas o documento
> (e, de preferência, apenas as páginas) de que precisa**, sem reler a pasta inteira a cada tarefa.

Atualizado em: 13/12/2026 · 21 documentos (todos PDF).

---

## 1. Como usar este índice

1. Procure a tarefa na **Seção 2 (Roteamento rápido)**. Na maioria dos casos isso basta para escolher o arquivo.
2. Se precisar de mais contexto, leia a ficha do documento na **Seção 4**. Ela traz o resumo, as seções e as páginas.
3. Leia só o intervalo de páginas necessário. Exemplo:
   `pdftotext -layout -f 49 -l 83 nt-2025-002-v1-61-rtc.pdf -`
   As páginas citadas seguem o sumário de cada documento ("Página X / Y"), que coincide com a página do PDF.
4. Nunca leia inteiros os três documentos grandes sem necessidade:
   - `anexo1-leiaute-e-regra-validacao.pdf`: 153 páginas, cerca de 770 mil caracteres.
   - `moc-v7-nfe-nfce.pdf`: 150 páginas.
   - `nt-2025-002-v1-61-rtc.pdf`: 98 páginas.
   Use as páginas indicadas nas fichas.

### Regra de precedência (importante)
O **MOC 7.0 (2020)** e seus anexos são a **base**. As **Notas Técnicas (NT)** alteram essa base. Quando houver conflito:

**NT mais recente > NT mais antiga > Anexos do MOC > MOC Visão Geral > manuais históricos.**

Exemplos:
- Os campos e as regras de IBS/CBS/IS **não existem** no Anexo I do MOC. Eles estão na NT 2025.002.
- Os eventos da Reforma Tributária saíram da NT 2025.002 e agora estão na NT 2026.011.

### Legenda de status
- 🟢 **Vigente**: usar como referência normativa.
- 🟡 **Vigente com ressalvas**: a base continua válida, mas há partes alteradas por NTs posteriores.
- 🔴 **Histórico/obsoleto**: só para contexto. Não usar para implementar.

---

## 2. Roteamento rápido (tarefa → documento)

| Preciso de… | Abrir | Páginas |
|---|---|---|
| Leiaute XML base da NF-e/NFC-e (todos os grupos/campos, tamanhos, ocorrências) | `anexo1-leiaute-e-regra-validacao.pdf` | 8–66 |
| Regras de validação base e códigos de rejeição (cStat) | `anexo1-leiaute-e-regra-validacao.pdf` | 71–153 (tabela cStat/rejeições a partir da p.143) |
| Campos e regras de **IBS / CBS / IS** (grupo UB, totais W03, cClassTrib, notas de débito/crédito) | `nt-2025-002-v1-61-rtc.pdf` | leiaute 16–36; regras 37–95 |
| **Eventos** da Reforma Tributária (crédito presumido, estornos, pagamento antecipado, imobilização etc.) | `nt-2026-011-v1-00-eventos-rtc.pdf` | lista na p.6 |
| Valor líquido do item (`vUnComLiq`, `vProdLiq`, `vProdLiqTot`) e `vICMSPrevisto` | `nt-2026-008-v1-02-rtc-valor-liquido.pdf` | todo (8 p.) |
| Emitente sem Inscrição Estadual (contribuinte só de IBS/CBS) e validação de cadastro LCC-RFB/CCC | `nt-2026-007-v1-11-emissao-nfe-sem-ie.pdf` | todo (11 p.) |
| NF-e no lugar de NFC-e com **DANFE Simplificado Tipo 2**, autorização com alerta, contingência off-line tpEmis=9 na NF-e, limite por UF de NFC-e sem destinatário | `nt-2026-002-v1-11-danfe-simplificado-tipo2.pdf` | 4–8 e regras 8+ |
| **QR-Code v3** da NFC-e (sem CSC), resposta síncrona para lote de 1 NF-e, NFC-e de produtor rural PF | `nt-2025-001-v1-03-nfce-qrcode-v3.pdf` | 4–15 |
| **CNPJ alfanumérico**: formação, DV, chave de acesso, código de barras | `nt-conjunta-2025-001-v1-00-cnpj-alfanumerico.pdf` | 4–13 (exemplos de código: 14–15) |
| Impressão do **DANFE NFC-e** (cupom), QR Code v2/v3, CSC, consulta pública, exibição de IBS/CBS/IS | `manual-danfe-nfce-proposta-ibs-cbs-is-v6-1.pdf` | 6–24 (leiaute); 25–40 (QR Code) |
| Impressão do **DANFE NF-e** (A4), código de barras CODE-128C, DANFE Simplificado/Etiqueta | `anexo2-especificacoes-tecnicas-danfe-cod-barras.pdf` | 6–23 |
| Web services: endpoints, mensagens SOAP, certificado, TLS, assinatura, fluxo de autorização | `moc-v7-nfe-nfce.pdf` | 49–123 |
| Conceitos gerais: chave de acesso, eventos (cancelamento, CC-e, manifestação), EPEC, tabelas IBGE/BACEN/CFOP | `moc-v7-nfe-nfce.pdf` | 16–48; tabelas 129–147 |
| Contingência da **NF-e** (FS-DA, SVC-AN/SVC-RS, EPEC) | `anexo3-manual-de-contingencia-nfe.pdf` | 5–21 |
| Contingência **off-line da NFC-e** (tpEmis=9) | `anexo4-manual-de-contingencia-nfce.pdf` | 5–12 |
| Requisitos de um sistema emissor de NFC-e (boas práticas, timeout, filas, retransmissão) | `manual-de-boas-praticas-nfc-e-bp-2018-001-versao-1-0.pdf` | todo (12 p.) |

---

## 3. Mapa da pasta

| Arquivo | Tipo | Versão / data | Págs | Modelo | Status |
|---|---|---|---|---|---|
| `moc-v7-nfe-nfce.pdf` | Manual (MOC) – Visão Geral | 7.00 – nov/2020 | 150 | 55 e 65 | 🟡 |
| `anexo1-leiaute-e-regra-validacao.pdf` | MOC – Anexo I | 7.00 – nov/2020 | 153 | 55 e 65 | 🟡 |
| `anexo2-especificacoes-tecnicas-danfe-cod-barras.pdf` | MOC – Anexo II | 7.00 – out/2020 | 28 | 55 | 🟡 |
| `anexo3-manual-de-contingencia-nfe.pdf` | MOC – Anexo III | 7.00 – nov/2020 | 21 | 55 | 🟡 |
| `anexo4-manual-de-contingencia-nfce.pdf` | MOC – Anexo IV | 7.00 – nov/2020 | 12 | 65 | 🟡 |
| `nt-2025-002-v1-61-rtc.pdf` | NT – Reforma Tributária | 1.61 – dez/2026 | 98 | 55 e 65 | 🟢 |
| `nt-2026-011-v1-00-eventos-rtc.pdf` | NT – Eventos RTC | 1.00 – dez/2026 | 53 | 55 e 65 | 🟢 |
| `nt-2026-008-v1-02-rtc-valor-liquido.pdf` | NT – Valor líquido | 1.02 – nov/2026 | 8 | 55 e 65 | 🟢 |
| `nt-2026-007-v1-11-emissao-nfe-sem-ie.pdf` | NT – Emissão sem IE / LCC-RFB | 1.11 – out/2026 | 11 | 55 e 65 | 🟢 |
| `nt-2026-002-v1-11-danfe-simplificado-tipo2.pdf` | NT – DANFE Simplif. Tipo 2 | 1.11 – set/2026 | 24 | 55 e 65 | 🟢 |
| `nt-2025-001-v1-03-nfce-qrcode-v3.pdf` | NT – QR-Code v3 e simplificações | 1.03 – set/2025 | 15 | 55 e 65 | 🟢 |
| `nt-conjunta-2025-001-v1-00-cnpj-alfanumerico.pdf` | NT Conjunta – CNPJ alfanumérico | 1.00 – abr/2025 | 15 | todos os DF-e | 🟢 |
| `manual-danfe-nfce-proposta-ibs-cbs-is-v6-1.pdf` | Manual de Padrões DANFE NFC-e e QR Code | 6.1 – dez/2026 | 47 | 65 | 🟢 (seção IBS/CBS é *proposta*) |
| `manual-de-boas-praticas-nfc-e-bp-2018-001-versao-1-0.pdf` | Boas práticas NFC-e | BP 2018.001 v1.0 – mai/2018 | 12 | 65 | 🟡 |
| `manual-de-especificacoes-tecnicas-da-contingencia-off-line-versao-2-0.pdf` | Contingência off-line NFC-e | 2.0 – dez/2016 | 10 | 65 | 🔴 (substituído pelo Anexo IV) |
| `manual-contingencia.pdf` | Contingência NF-e (SCAN/DPEC) | 1.01 – mar/2009 | 52 | 55 | 🔴 |
| `manual-emissor-nfe.pdf` | Manual do emissor gratuito SEFAZ-SP | nov/2007 | 25 | 55 | 🔴 |
| `manual-usuarios-svrs.pdf` | Credenciamento emissor NF-e (RS/SVRS) | 3.1 – mar/2008 | 20 | 55 | 🔴 |
| `svan-manual-da-sefaz-virtual-para-empresas.pdf` | Sefaz Virtual Ambiente Nacional | 1.0 – fev/2008 | 14 | 55 | 🔴 |
| `svan-anexo-i.pdf` | SVAN – Anexo I (cadastro) | 2008 | 3 | 55 | 🔴 |
| `svan-anexo-ii.pdf` | SVAN – Anexo II (certificados) | 2008 | 14 | 55 | 🔴 |

---

## 4. Fichas dos documentos

### 4.1 Base normativa — MOC 7.0 e anexos

#### `moc-v7-nfe-nfce.pdf` — Manual de Orientação do Contribuinte, Visão Geral (v7.00, nov/2020) 🟡
**O que é:** é o manual principal do Sistema NF-e. Descreve a arquitetura, os conceitos, os eventos, os web services e as tabelas de código. Vale para a NF-e (55), a NFA-e e a NFC-e (65).

**Seções e páginas:**
- **Conceitos (p.16–26):**
  - NF-e, NFA-e e NFC-e;
  - DANFE e DANFE NFC-e;
  - chave de acesso (44 posições, composição e DV);
  - chave natural;
  - séries reservadas;
  - GTIN;
  - responsável técnico;
  - CCC (Cadastro Centralizado de Contribuintes).
- **Modelo operacional e modalidades de emissão (p.25–26).**
- **Eventos (p.27–48):**
  - eventos do emitente, do destinatário, do fisco e de outros órgãos;
  - eventos propagados;
  - Manifestação do Destinatário (tipos, operacionalização, obrigatoriedade);
  - EPEC: visão geral, entrada em contingência, impressão, lote, conciliação pendente.
- **Arquitetura de comunicação (p.49–70):**
  - modelo conceitual;
  - padrões técnicos (XML, SOAP 1.2, TLS, certificado digital ICP-Brasil, assinatura XMLDSig);
  - modelo operacional síncrono/assíncrono;
  - padrão de mensagens;
  - versionamento de schemas (pacotes de liberação).
- **Web services (p.71–123):**

  | Serviço | Páginas |
  |---|---|
  | NfeAutorizacao | 71 |
  | NfeRetAutorizacao | 75 |
  | NfeInutilizacao | 78 |
  | NfeConsultaProtocolo | 81 |
  | NfeStatusServico | 84 |
  | NfeConsultaCadastro | 87 |
  | NfeDistribuicaoDFe | 90 |
  | NFeRecepcaoEvento – parte geral | 99 |
  | NFeRecepcaoEvento – cancelamento e cancelamento por substituição | 105 |
  | NFeRecepcaoEvento – carta de correção | 109 |
  | NFeRecepcaoEvento – manifestação | 112 |
  | NFeRecepcaoEvento – EPEC | 114 |
  | NFeRecepcaoEvento – prorrogação | 117 |
  | NFeRecepcaoEvento – ator interessado (transportador) | 119 |

- **Distribuição de DF-e (p.124–125) e consulta pública (p.126–128).**
- **Tabelas (p.129–147):**
  - UF e município IBGE;
  - país BACEN;
  - SUFRAMA;
  - RECOPI;
  - NVE;
  - enquadramento IPI;
  - selo;
  - CFOP específicos;
  - produtos ANP;
  - NCM específicos.
- **Cálculo interestadual (EC 87/2015, DIFAL) (p.148–150).**

**Quando consultar:**
- para entender um web service (formato da mensagem, retorno, fluxo);
- para conceitos;
- para eventos clássicos (cancelamento, CC-e, manifestação, EPEC);
- para tabelas de código.

**Ressalvas:** é de 2020. Para o leiaute e as regras atuais, prevalecem o Anexo I mais as NTs. A NT 2023.002 v1.02 (não está na pasta) elimina a autorização assíncrona e a inutilização. Confira antes de implementar NfeRetAutorizacao ou NfeInutilizacao.

#### `anexo1-leiaute-e-regra-validacao.pdf` — MOC Anexo I: Leiaute e Regras de Validação (v7.00) 🟡
**O que é:** é a especificação campo a campo do XML da NF-e/NFC-e e de todas as regras de validação aplicadas pela SEFAZ. É o documento mais consultado para implementar a geração do XML.

**Seções e páginas:**
- **Leiaute (p.8–66):** grupos A (versão/Id), B (`ide`), BA (referenciadas), C (`emit`), D (`avulsa`), E (`dest`), F/G (retirada/entrega), H/I (`det`/`prod`), J/K/L/LA/LB (veículos, medicamentos, armas, combustíveis, papel imune), M–U (impostos: ICMS, IPI, II, PIS, COFINS, ISSQN), W (totais), X (transporte), Y (cobrança), YA (pagamento), Z (informações adicionais), ZA–ZD (exportação, compras, cana, responsável técnico), ZX (`infNFeSupl`/QR Code).
- **Para cada campo:** ID, tag, descrição, elemento-pai, tipo, ocorrência, tamanho e observações (valores de domínio, como `tpNF`, `finNFe`, `tpEmis`, `tpImp`, `indFinal`, `tpAmb`).
- **Orientações gerais (p.67–70):** abreviações das colunas, regras de preenchimento e URL do QR Code.
- **Regras de validação (p.71–142):**
  - gerais: A (TLS), B (mensagem), D (área de dados), E (certificado de assinatura), F (assinatura);
  - de negócio por grupo, com código da regra, critério e código de rejeição;
  - consultas a banco de dados (emitente, NF-e, inutilização, destinatário, cadastro SEFAZ, CCG/GTIN);
  - validações por serviço (lote, inutilização, consulta, eventos).
- **Tabela cStat e códigos de rejeição/denegação (p.143–153).**

**Quando consultar:** para montar ou validar o XML, para interpretar uma rejeição (procure o código na p.143+) e para conhecer valores válidos de um campo.

**Ressalvas:** não contém IBS/CBS/IS, valor líquido, DANFE Simplificado Tipo 2 nem CNPJ alfanumérico. Para esses assuntos, procure a NT correspondente. Ao buscar uma regra (ex.: `N12-70`), confira se uma NT mais recente a alterou: as NTs listam as RVs criadas, alteradas e removidas no cronograma.

#### `anexo2-especificacoes-tecnicas-danfe-cod-barras.pdf` — MOC Anexo II: DANFE e Código de Barras (v7.00) 🟡
**O que é:** é a especificação de impressão do **DANFE da NF-e (modelo 55)** em papel A4 e do código de barras da chave de acesso.

**Seções e páginas:**
- **Código de barras CODE-128C (p.6–7):** cálculo do DV e representação.
- **Campos do DANFE (p.8–13):**
  - chave de acesso;
  - dados da NF-e;
  - emitente;
  - destinatário;
  - fatura/duplicatas;
  - produtos;
  - informações complementares;
  - reservado ao fisco;
  - transportador.
- **Supressões permitidas (p.13):** canhoto, fatura e ISSQN.
- **Verso e folhas adicionais (p.14).**
- **Formulário (p.14–15):** papel, margens e modelos permitidos.
- **Fontes (p.15).**
- **Tamanho dos campos, retrato e paisagem (p.16–19).**
- **Conteúdo variável conforme a emissão (p.20):** normal, SVC, FS-DA ou EPEC.
- **Marca d'água (p.22).**
- **DANFE Simplificado (p.22) e DANFE Simplificado – Etiqueta da NT 2020.004 (p.23).**
- **Anexos com modelos visuais (p.24–28).**

**Quando consultar:** para gerar o PDF do DANFE A4 da NF-e.

**Ressalvas:** o DANFE Simplificado **Tipo 2** está na NT 2026.002. O modelo de DANFE com RTC está na NT 2026.010, que não está na pasta.

#### `anexo3-manual-de-contingencia-nfe.pdf` — MOC Anexo III: Contingência da NF-e (v7.00) 🟡
**O que é:** descreve as modalidades de emissão da NF-e (modelo 55) quando não é possível obter autorização normal.

**Conteúdo:**
- **Emissão normal (p.7).**
- **Contingência FS-DA, formulário de segurança (p.7–8).**
- **SVC, SEFAZ Virtual de Contingência (p.8–13):** SVC-AN e SVC-RS, UFs atendidas, ativação e `tpEmis`.
- **EPEC, Evento Prévio de Emissão em Contingência (p.13–16).**
- **Quadro-resumo das modalidades (p.16).**
- **Impressão do DANFE em contingência e estampa fiscal do FS-DA (p.16–20).**
- **Ações após a recuperação (p.20–21):** transmissão das notas em contingência, rejeições e notas pendentes de retorno.

**Quando consultar:** para implementar o fallback da NF-e, escolher o `tpEmis` correto e tratar notas emitidas em contingência.

**Ressalvas:** a NT 2026.002 cria `tpEmis=9` para a NF-e com DANFE Simplificado Tipo 2, que não aparece aqui.

#### `anexo4-manual-de-contingencia-nfce.pdf` — MOC Anexo IV: Contingência Off-line da NFC-e (v7.00) 🟡
**O que é:** é a especificação da contingência off-line da NFC-e (`tpEmis=9`). O documento é emitido e impresso sem autorização e transmitido depois. O prazo é até o fim do 1º dia útil seguinte, salvo regra da UF.

**Conteúdo:**
- conceito e modelo operacional (p.5);
- detalhes técnicos: campos `dhCont` e `xJust`, numeração, QR Code em contingência (p.6–7);
- fluxo operacional (p.8–10);
- exemplo prático passo a passo (p.11–12).

**Quando consultar:** para o modo off-line do PDV ou do emissor de NFC-e.

**Ressalvas:** com o QR-Code v3 (NT 2025.001), a autenticidade em contingência passa a ser garantida por assinatura no QR Code, sem CSC. O manual de DANFE NFC-e v6.1 traz a geração do QR v3.

---

### 4.2 Notas Técnicas vigentes (prevalecem sobre o MOC)

#### `nt-2025-002-v1-61-rtc.pdf` — NT 2025.002-RTC v1.61 (dez/2026): Reforma Tributária, leiaute IBS/CBS/IS 🟢
**O que é:** é a NT principal da Reforma Tributária do Consumo (LC 214/2025) para NF-e e NFC-e. Ela insere no leiaute os grupos, campos e regras de validação do **IBS**, da **CBS** e do **Imposto Seletivo (IS)**. Substitui a antiga NT 2024.002.

**Conteúdo:**
- **Introdução (p.9).** Em 2025 os campos eram opcionais e só eram validados se preenchidos. A partir de jan/2026, as regras de IBS/CBS passaram a valer. A obrigatoriedade geral do preenchimento (RV UB12-10) está como "implementação futura".
- **Tipos básicos (p.10):** arquivo `DFeTiposBasicos_v1.00.xsd`, comum a todos os DF-e.
- **cClassTrib, o código de classificação tributária do IBS/CBS (p.10):** a tabela fica no Anexo III, referenciado na p.98.
- **Finalidades de débito e de crédito, `finNFe` e `tpNFDebito`/`tpNFCredito` (p.10–11):** notas de débito e de crédito para ajustes de apuração.
- **Padrões de numeração de protocolos (p.12–15).**
- **Leiaute alterado (p.16–36):**
  - B (`ide`);
  - BA, BB (compras governamentais), BC/VD (antecipação de pagamento);
  - C (`emit`), E (`dest`);
  - I (`prod`), JA, LC01 (`identProd`);
  - N01, P;
  - **UB, os tributos IBS/CBS/IS por item (p.22–35)**;
  - VB (total do item), VC (DF-e referenciado por item);
  - **W03, os totais de IBS/CBS/IS (p.36)**.
- **Regras de validação (p.37–95):**
  - B, BB, BC, C, E, I, LA, N, NA, Q, S, UA;
  - **UB (p.49–83)**;
  - VB, VC, VD, W03, YA;
  - banco de dados de NF-e referenciada.
- **Eventos (p.96):** removidos desta NT. Ver NT 2026.011.
- **DANFE (p.97).**
- **Anexos (p.98):** NCM do Imposto Seletivo, cClassTrib e cCredPres (crédito presumido). Os anexos apontam para tabelas publicadas à parte no portal.

**Cronograma recente:**

| Versão | Implantação em produção | Alterações |
|---|---|---|
| 1.53 | 14/12/2026 | `tpNFDebito=09`; grupo BC movido para VD (por item); `vBCIBSCBS` facultativo |
| 1.60 | 14/12/2026 | Schema novo: grupos `gIdentificacaoAdicional`, `gContranotaPR`, `identProd`, `gRedBC`, `gPagAntecipado`, `gRefNFe`; campos `cCIBObra`, `nDPI`, `indTransicao408`, `competApur`, `dPerda`, `xDecPag`, `indRefPerda` |
| 1.60 | 22/03/2027 | Novo lote de RVs (C24–C27, E22/E23, VC04, VD01/VD03…) |
| 1.60 | 26/04/2027 | Novo lote de RVs (BC01-10, UB122…, VC02…, 5E17-100…) |
| 1.61 | imediata | Ajustes em RVs (N11-10, N12-110, UB62-10, W16-10…); remoção de UB62a-10 e UB63-10 |

**Quando consultar:** sempre que a tarefa envolver IBS, CBS, IS, cClassTrib, crédito presumido, nota de débito/crédito, compras governamentais ou totais da reforma.

**Dica:** a seção UB (p.22–35 do leiaute e p.49–83 das regras) responde à maioria das dúvidas de cálculo e preenchimento.

#### `nt-2026-011-v1-00-eventos-rtc.pdf` — NT 2026.011-RTC v1.00 (dez/2026): Eventos da Reforma Tributária 🟢
**O que é:** consolida e amplia os **eventos** de NF-e/NFC-e ligados à apuração assistida do IBS/CBS. Substitui a parte de eventos da NT 2025.002. Os eventos são autorizados na **SVRS**. A exceção é o 211122, autorizado no **Ambiente Nacional**.

**Lista de eventos (p.6), por autor:**
- **Emitente:**

  | Código | Evento |
  |---|---|
  | 110300 | Vinculação do pagamento (split payment). Especificado na NT 2026.006 |
  | 112110 | Pagamento integral para liberar crédito presumido (também do destinatário) |
  | 112120 | Importação em ALC/ZFM não convertida em isenção |
  | 112124 | Tributo de bem não internalizado em área incentivada |
  | 112130 | Perecimento/perda/roubo no transporte do fornecedor |
  | 112140 | Fornecimento não realizado com pagamento antecipado |
  | 112150 | Atualização da data de previsão de entrega |
  | 112160 | Informação de pagamento antecipado |

- **Emitente ou destinatário:**

  | Código | Evento |
  |---|---|
  | 211110 | Apropriação de crédito presumido |
  | 211114 | Estorno de crédito presumido apropriado via nota |
  | 211118 | Estorno de crédito presumido apropriado via evento |
  | 211122 | Crédito de CBS de devoluções de vendas anteriores a jan/2027 |

- **Destinatário:**

  | Código | Evento |
  |---|---|
  | 211124 | Perda no transporte do adquirente |
  | 211128 | Aceite de débito por nota de crédito |
  | 211130 | Imobilização de item |
  | 211134 | Aceite de crédito por nota de débito |
  | 211140 / 211144 | Crédito de combustível / estorno |
  | 211150 / 211154 / 211158 | Crédito que depende de atividade do adquirente / estornos |
  | 211170 | IBS na entrada em área incentivada |
  | 211180 | Participação em consórcio |
  | 211190 | Estorno genérico |

- **Sucessora:**

  | Código | Evento |
  |---|---|
  | 212110 / 212120 | Manifestação sobre transferência de crédito de IBS/CBS em sucessão |

- **Fisco:**

  | Código | Evento |
  |---|---|
  | 412120 / 412130 | Manifestação do fisco sobre transferência de crédito |
  | 412140 | Tributação do Simples Nacional. Especificado na NT 2026.005 |
  | 412150 / 412154 | Desembaraço em área incentivada |

**Estrutura:** para cada evento (seções 2.4 a 2.29) há o leiaute da mensagem de entrada, o leiaute do retorno e as regras de negócio específicas. As regras gerais de registro de evento estão nas seções 2.2–2.3.

**Cronograma:**
- 211122, 211134, 412150 e 412154: produção em **18/01/2027**.
- Demais eventos novos: produção em **05/04/2027**.

As datas indicam a disponibilização do serviço, não necessariamente a obrigatoriedade.

**Quando consultar:** para implementar qualquer evento de apuração do IBS/CBS (crédito, estorno, pagamento antecipado, perda, imobilização, transferência de crédito).

#### `nt-2026-008-v1-02-rtc-valor-liquido.pdf` — NT 2026.008 v1.02 (nov/2026): Valor Líquido do Produto 🟢
**O que é:** cria campos para mostrar o valor da mercadoria **sem tributos**, o que dá transparência na formação do preço sob IBS/CBS, que são calculados "por fora". Também cria um campo de ICMS previsto para o pagamento antecipado.

**Campos novos:**
- `vUnComLiq` (I11b): valor líquido unitário.
- `vProdLiq` (I11c): valor líquido do item, sem nenhum tributo.
- `vProdLiqTot`: total, no grupo W.
- `vICMSPrevisto`: ICMS previsto no pagamento antecipado.

**Relação entre os valores do item:**
- `vProdLiq`: sem tributo algum.
- `vProd`: valor total do item sem IBS, CBS e IS.
- `vItem`: valor do item com todos os tributos.

**Regras:**
- incluídas: I11c-10/20, NB01-10/20/30, W01a-10/20;
- alteradas: B25-80, VB01-10/20;
- removida: UB16-10.

**Cronograma:** produção em **14/12/2026**. Exceções:
- NB01-30: 01/03/2027.
- VB01-10/20: implementação futura.

**Quando consultar:** para cálculo ou preenchimento de valor líquido e para conferir a relação entre `vProd`, `vProdLiq` e `vItem`.

#### `nt-2026-007-v1-11-emissao-nfe-sem-ie.pdf` — NT 2026.007 v1.11 (out/2026): Emissão por contribuinte exclusivo do IBS/CBS 🟢
**O que é:** permite que quem **não é contribuinte do ICMS** (prestadores de serviço/ISS e outros contribuintes só de IBS/CBS) emita NF-e **sem Inscrição Estadual**. Exemplos de uso: venda de ativo imobilizado e transferências entre estabelecimentos. O contribuinte exclusivo é identificado pela ausência de `emit/IE` mais a verificação no CCC de que não há IE de ICMS habilitada.

**Outros pontos:**
- cria e atualiza validações de cadastro na **LCC-RFB** (Lista Centralizada de Contribuintes da Receita Federal) e no **CCC**;
- orienta usar sempre a LCC-RFB do ambiente de produção, mesmo em homologação.

**Conteúdo:**
- resumo e visão geral (p.4–5);
- leiaute do grupo C (p.6);
- RVs de B, C, I, N e UB (p.6–8);
- validações de banco de dados: emitente, destinatário, retirada, entrega e LCC-RFB (p.8–10);
- RVs genéricas de eventos (p.11).

**Cronograma:** produção em **16/11/2026**.

**Quando consultar:** se o emitente não tem IE, para tratar rejeições ligadas a cadastro RFB/CCC e para validar emitente ou destinatário.

#### `nt-2026-002-v1-11-danfe-simplificado-tipo2.pdf` — NT 2026.002 v1.11 (set/2026): DANFE Simplificado Tipo 2, autorização com alerta e emissão off-line 🟢
**O que é:** implementa os Ajustes SINIEF 32/25 e 13/26. Os principais pontos:
1. NF-e (55) pode ser usada em operações **presenciais e não presenciais** que normalmente seriam acobertadas por NFC-e, com impressão do **DANFE Simplificado Tipo 2**.
2. **Autorização com alerta:** novo resultado de autorização, inicialmente só para a NFC-e. A nota é autorizada, e o alerta vem no protocolo. É usado, por exemplo, quando o destinatário identificado por CNPJ está irregular.
3. **Vedação** de NF-e de saída que referencie NFC-e (65) ou CF-e (59). A exceção é a NF-e complementar. A regra é a BA02-35.
4. **Contingência off-line `tpEmis=9`** também para a NF-e com DANFE Simplificado Tipo 2.
5. **Limite por UF** para NFC-e sem identificar o destinatário (RV W16-40). O padrão continua R$ 10.000,00.

**Conteúdo:**
- autorização com alerta e web services afetados: NfeAutorizacao, NFeRetAutorizacao, NFeConsultaProtocolo (p.4–6);
- leiaute (`tpImp` e outros domínios) (p.7);
- lista extensa de RVs alteradas por grupo para aceitar o Tipo 2 (p.8+).

**Cronograma:** escalonado entre jun/2026 e out/2026. Veja o histórico no início do documento.

**Quando consultar:** para emitir NF-e no balcão ou varejo no lugar de NFC-e, para tratar o retorno "autorizado com alerta" e para regras de referência a NFC-e/CF-e.

#### `nt-2025-001-v1-03-nfce-qrcode-v3.pdf` — NT 2025.001 v1.03 (set/2025): Simplificação operacional 🟢
**O que é:** reúne várias simplificações:
- **QR-Code versão 3 da NFC-e (p.5):** elimina a necessidade de **CSC** (Código de Segurança do Contribuinte). Em contingência, a autenticidade vem de uma assinatura de campos incluída no próprio QR Code. Há previsão futura de extinguir o CSC.
- **NFC-e para produtor rural pessoa física (p.5).**
- **Resposta síncrona para lote com 1 NF-e (p.6).**
- **Controle de atraso na data de emissão (p.6).**
- **Controle de `indIEDest` (p.7).**
- **Novas regras para cobrança (grupo Y) e pagamento (grupo YA) (p.7).**
- **Preenchimento da URL do QR Code (seção 04).**
- **Códigos de mensagens (seção 90).**

**Cronograma:**
- v1.00: produção até 01/09/2025.
- v1.03: produção em 03/11/2025.

**Quando consultar:** para gerar o QR Code da NFC-e (junto com o manual de DANFE NFC-e v6.1, que traz o algoritmo v3), para regras de pagamento e cobrança e para lote síncrono.

#### `nt-conjunta-2025-001-v1-00-cnpj-alfanumerico.pdf` — NT Conjunta 2025.001 v1.00 (abr/2025): CNPJ Alfanumérico 🟢
**O que é:** orienta todos os DF-e coordenados pelo ENCAT (NF-e, NFC-e, CT-e, MDF-e, BP-e, NF3e, NFCom etc.) sobre o **CNPJ alfanumérico** (IN RFB 2229/2024). Os primeiros CNPJs alfanuméricos estavam previstos para jul/2026.

**Formato do CNPJ:** continua com 14 posições.
- 8 posições alfanuméricas: raiz.
- 4 posições alfanuméricas: ordem do estabelecimento.
- 2 posições numéricas: DV.

O DV continua no módulo 11, usando o valor ASCII − 48 para cada caractere.

**Conteúdo:**
- regra de formação e cálculo do DV (p.4–6);
- campos do tipo CNPJ nos schemas e regras (p.7);
- **chave de acesso** com CNPJ alfanumérico e cálculo do DV da chave (p.8–9);
- **código de barras CODE-128** dos documentos auxiliares, que deixa de ser CODE-128C puro (p.9–13);
- exemplo de validação em JavaScript (p.14);
- exemplo de validação da chave em VB.NET (p.15).

**Quando consultar:** para validar ou gerar CNPJ, chave de acesso ou código de barras com letras e para adaptar tipos de dados no banco e no código.

**Ressalvas:** a atualização do schema da NF-e para o CNPJ alfanumérico está na NT 2026.004, que não está na pasta.

---

### 4.3 Manuais complementares

#### `manual-danfe-nfce-proposta-ibs-cbs-is-v6-1.pdf` — Manual de Padrões DANFE NFC-e e QR Code (v6.1, dez/2026) 🟢
**O que é:** é a especificação de impressão do **DANFE NFC-e** (cupom de consumidor) e do **QR Code**. A versão 6.1 traz uma **proposta** de exibição de IBS, CBS e IS: por item ou em bloco de tributos destacados após o "Valor a Pagar", com exemplos.

**Conteúdo:**
- **Vigência (p.5).**
- **Leiaute de impressão (p.6–7).** Inclui o DANFE resumido, que não discrimina IBS/CBS/IS por item.
- **Divisões do cupom (p.8–19):**
  - I: cabeçalho;
  - II: itens;
  - III: totais;
  - IV: consulta por chave;
  - V: QR Code;
  - VI: consumidor;
  - VII: identificação e protocolo;
  - VIII: mensagem fiscal;
  - IX: mensagem do contribuinte.
- **Exemplos (p.20–23).**
- **Papel, margens e tamanho mínimo do QR Code (p.24).**
- **QR Code (p.25–40):**
  - geração da URL e do hash na **versão 2.00** (on-line e off-line, p.26–34) e na **versão 3.00** (p.35–36);
  - capacidade e correção de erro;
  - fornecimento e uso do CSC;
  - implementação no sistema;
  - URL de consulta no XML.
- **Consulta pública NFC-e (p.41–47):** por chave e por QR Code, com tabela de mensagens.

**Quando consultar:** para gerar o cupom da NFC-e, montar a URL ou o hash do QR Code e definir como mostrar os tributos da reforma no cupom.

**Ressalvas:** a parte de IBS/CBS/IS é proposta, então confirme a vigência no portal. O `vTotTrib` (Lei da Transparência) não se confunde com o bloco de IBS/CBS/IS destacados.

#### `manual-de-boas-praticas-nfc-e-bp-2018-001-versao-1-0.pdf` — Boas Práticas NFC-e BP 2018.001 (v1.0, mai/2018) 🟡
**O que é:** lista o que um **sistema emissor de NFC-e** deve oferecer.

**Itens principais:**
- seguir leiaute e NTs;
- ambiente de homologação;
- cadastros;
- venda rápida;
- identificação do destinatário;
- cálculo automático de tributos;
- certificado A1/A3;
- tempo de transmissão;
- histórico e status das notas;
- impressão do DANFE;
- backup;
- envio por e-mail;
- contingência off-line como exceção, com retransmissão logo após a normalização;
- cancelamento e inutilização;
- integração com TEF;
- exportação de XML para a contabilidade;
- não fazer uso indevido dos web services;
- **tratamento de timeout:** fila de "NFC-e pendente de retorno", emissão da próxima nota em contingência e conciliação no retorno;
- pedido síncrono;
- compactação;
- não alterar `dhCont`.

**Quando consultar:** para desenhar a arquitetura e a resiliência de um emissor de NFC-e (filas, timeout, retransmissão) e como checklist de requisitos.

**Ressalvas:** os conceitos continuam válidos. Detalhes de serviços, como a inutilização, podem ter mudado com NTs posteriores.

---

### 4.4 Documentos históricos (apenas contexto, não implementar a partir deles) 🔴

| Arquivo | Resumo | Substituído por |
|---|---|---|
| `manual-de-especificacoes-tecnicas-da-contingencia-off-line-versao-2-0.pdf` | Contingência off-line da NFC-e (2016): conceito, detalhes técnicos, fluxo e exemplo. Afirma que o off-line é exclusivo da NFC-e e proibido na NF-e, o que mudou com a NT 2026.002. | `anexo4-manual-de-contingencia-nfce.pdf` e NT 2026.002 |
| `manual-contingencia.pdf` | Contingência da NF-e (2009) com SCAN e DPEC: arquitetura do Sistema de Contingência Eletrônica, schemas `envDPEC`/`retDPEC` e web service `SCERecepcaoRFB`. | `anexo3-manual-de-contingencia-nfe.pdf` (SVC e EPEC) |
| `manual-emissor-nfe.pdf` | Manual de uso do antigo emissor gratuito de NF-e da SEFAZ-SP (2007): instalação Java, cadastro de emitente, situações da nota (digitação → validada → assinada → autorizada) e fluxo normal e de contingência. | Programa descontinuado |
| `manual-usuarios-svrs.pdf` | Credenciamento como emissor de NF-e no RS e nos estados atendidos pela SEFAZ Virtual RS (2008): certificado, padrões SOAP/SSL/assinatura, fases de testes, emissão simultânea, produção e testes mínimos sugeridos. | MOC 7.0 e regras atuais de credenciamento de cada UF |
| `svan-manual-da-sefaz-virtual-para-empresas.pdf` | Orientações da Sefaz Virtual Ambiente Nacional (2008): o que é o SVAN, cadastro em homologação e produção e serviços (lote, consulta, cancelamento, inutilização, situação, status). | MOC 7.0 |
| `svan-anexo-i.pdf` | Procedimento por e-mail para incluir, autorizar e excluir contribuinte no SVAN. | — |
| `svan-anexo-ii.pdf` | URLs de 2008 e passo a passo para instalar o certificado da cadeia SVAN. As URLs estão desatualizadas. | — |

---

## 5. Lacunas conhecidas (NTs citadas, mas ausentes da pasta)

Estas NTs existem no Portal NF-e (seção Notas Técnicas) e são referenciadas pelos documentos acima. Se a tarefa depender delas, **peça o download** em vez de supor o conteúdo.

| NT | Versão | Assunto |
|---|---|---|
| 2026.010 | 1.10 | Modelo do DANFE (modelo 55) para a RTC |
| 2026.006 | 1.02 | Vinculação NF-e × transação financeira, *split payment* (evento 110300) |
| 2026.005 | 1.01 | Simples Nacional na NF-e/NFC-e (evento 412140) |
| 2026.004 | 1.01 | Schema da NF-e/NFC-e para o CNPJ alfanumérico |
| 2026.003 | 1.00 | DANFE Simplificado Tipo 2 (modelo de impressão) |
| 2026.001 | 1.02b | Provedor de Assinatura e Autorização (PAA) |
| 2023.002 | 1.02 | Eliminação da autorização assíncrona e da inutilização |
| 2014.002 | 1.40 | Web service de distribuição de DF-e |
| 2020.001 | 1.60 | Manifestação do destinatário |

Além das NTs, faltam os **schemas XSD** (pacotes de liberação) e as **tabelas** cClassTrib, cCredPres e NCM do IS, publicados à parte no portal.

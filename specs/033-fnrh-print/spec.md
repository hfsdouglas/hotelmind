# Feature Specification: Impressão das Fichas FNRH pelo Modal de Check-in

**Feature Branch**: `033-fnrh-print`

**Created**: 2026-11-23

**Status**: Ready for Planning

**Input**: User description: "adicionar botão com icone de impressora. Ao clicar nesse botão, o navegador deve abrir em nova aba a janela de impressão do navegador com as duas fichas de registro nacional de hóspedes (uma em cada página/folha a4) com os campos em formato de tabela. Utilizar a logo para tema light no cabeçalho da ficha. E remover o texto "O preenchimento é opcional" do modal."

**Scope**: Hotel (web, equipe do hotel). Sem escopo de Plataforma. Pacote principal: `web`. `api`: sem mudança de comportamento; recebe apenas testes de caracterização do endpoint de detalhe de reserva já existente (dados completos das fichas e isolamento entre hotéis). `packages/.contracts`: sem tipos novos (`Reserva`, `Hospede`, `FichaFnrh`, `HotelConfiguracaoDTO`, `HotelTemaDTO` já existem).

**Related**: spec 032 (modal "Confirmar check-in" e "Preencher FNRH"), spec 025 (detalhe de reserva e FNRH), spec 028 (configurações do hotel / identidade visual).

## Atores

- **Operador do hotel** (recepcionista, gerente): usuário autenticado no `web` com acesso a `/reservas/calendario`. Nenhuma permissão nova: quem abre o modal "Confirmar check-in" pode imprimir as fichas daquela reserva. Os dados vêm sempre do hotel do token (JWT); a URL só carrega o id da reserva.

## Estados

### Botão "Imprimir fichas FNRH" no modal

| Estado | Condição | Comportamento |
|---|---|---|
| habilitado | modal aberto com reserva e `total_hospedes > 0` | clique abre a página de impressão em nova aba |
| desabilitado | sem reserva no modal ou `total_hospedes = 0` | não abre nada |

O botão não depende do status das fichas (pendente, rascunho ou preenchida) nem do estado `isPending` do check-in. Clicar nele não fecha o modal, não faz check-in e não altera a seleção da reserva no calendário.

### Página de impressão (UI efêmera, não persistida)

| Estado | Entrada | Saída |
|---|---|---|
| `carregando` | página aberta autenticada | `pronta` quando reserva e configuração do hotel terminaram de carregar (configuração com sucesso ou erro) e o logotipo carregou ou falhou (ou não existe); `nao_encontrada` se a reserva não existir para o hotel do token; `sem_fichas` se a reserva não tiver hóspedes; `erro` em outra falha ao carregar a reserva |
| `pronta` | — | abre a janela de impressão do navegador **uma única vez** automaticamente; o botão "Imprimir" (visível só na tela) reabre a janela sob demanda |
| `nao_encontrada` | — | mensagem "Reserva não encontrada"; janela de impressão não abre |
| `sem_fichas` | — | mensagem "Nenhuma ficha FNRH cadastrada para esta reserva"; janela de impressão não abre |
| `erro` | — | mensagem "Não foi possível carregar as fichas FNRH"; janela de impressão não abre |
| não autenticado | sem sessão | redireciona para `/login` (mesma regra das páginas autenticadas) |

## Clarifications

### Session 2026-11-23

Decisões tomadas autonomamente a partir do código e do contexto (sem pergunta ao stakeholder):

- Q: O que são "as duas fichas"? → A: Uma ficha por hóspede registrado na reserva (`hospedes`, ordenados por posição). Na reserva de referência há dois hóspedes, por isso "as duas"; uma reserva com N hóspedes imprime N páginas, uma por folha A4.
- Q: Fichas pendentes ou em rascunho entram na impressão? → A: Sim. Todos os hóspedes são impressos; campos sem valor saem como células vazias para preenchimento à mão no balcão.
- Q: Qual é a "logo para tema light"? → A: O logotipo "Logotipo Principal (Fundo Claro)" da identidade visual do hotel (`tema.logo_principal`). Sem logotipo (tema ausente, campo vazio ou imagem que falha ao carregar), o cabeçalho mostra o nome do hotel em texto (nome fantasia; se vazio, nome do hotel). A marca da plataforma (SuiteSync) nunca é usada.
- Q: Onde fica a página de impressão? → A: Nova rota autenticada `/reservas/:id/fnrh/impressao`, sem barra lateral, barra superior ou banners, aberta em nova aba como já faz "Preencher FNRH".
- Q: Remover "O preenchimento é opcional." onde? → A: Do bloco de fichas pendentes do modal "Confirmar check-in"; a lista de pendências e os contadores permanecem.

### Session 2026-11-23 (revisão: modelo oficial)

Pedido do stakeholder: "Corrija a ficha para ficar parecida com esse modelo. Ao tentar imprimir, eu quero que abra como se fosse aquela tela de pdf do navegador, onde dá a opção de salvar e a opção de imprimir. E precisa corrigir para caber toda ficha dentro de uma única folha A4, respeitando as margens, pois a atual acabou gerando uma segunda página." Complemento: "Labels em português e inglês."

- Q: Qual layout a ficha segue? → A: O modelo oficial da FNRH: título "FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES", campos em caixas com rótulos bilíngues "Português - English", listas de opções estilo rádio (documento, gênero, meio de transporte, motivo da viagem), linha de assinatura do hóspede e a caixa "PARA USO DO MEIO DE HOSPEDAGEM". As tabelas rótulo/valor por seção deixam de existir.
- Q: Como abrir "como a tela de PDF do navegador"? → A: Mantém-se `window.print()`: a pré-visualização nativa do navegador já oferece "Salvar como PDF" e "Imprimir". Nenhum PDF é gerado pelo sistema.
- Q: Como garantir uma folha por ficha? → A: `@page` A4 retrato com margens de 12 mm; na impressão cada ficha tem altura fixa de 272 mm (área útil de 273 mm = 297 − 2 × 12, menos 1 mm de folga) com conteúdo cortado se exceder, sem padding próprio e sem tabelas.
- Q: E o campo "Responsável"? → A: Removido: não existe no modelo oficial.
- Q: Campos do modelo sem dado no sistema (órgão emissor, celular, Facebook, Instagram, última procedência, próximo destino, modelo, placa, horas, registro)? → A: Saem como caixas vazias para preenchimento à mão. Atualização: o quadro "FNRH nº" é preenchido com o código da reserva (`reserva.codigo`).
- Q: A ficha deve fazer referência à Embratur? → A: Não (pedido explícito do usuário): nenhuma menção à Embratur e sem a caixa "PARA USO DA EMBRATUR" (Cód. País, Cód. Prof., Cód. Proced., Cód. Dest.).
- Q: Cabeçalho com código da reserva, suíte, período e "Hóspede X de N"? → A: Saem do papel (não constam do modelo). UH e datas de check-in/check-out vão para a caixa "PARA USO DO MEIO DE HOSPEDAGEM"; "Hóspede X de N" permanece só no nome acessível da ficha.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Imprimir as fichas FNRH a partir do modal de check-in (Priority: P1)

Na recepção, ao confirmar o check-in pelo calendário, o operador clica no botão com ícone de impressora. Uma nova aba abre já com a pré-visualização de impressão do navegador (com as opções "Salvar como PDF" e "Imprimir"), contendo uma ficha FNRH por hóspede no modelo oficial da FNRH (rótulos em português e inglês), cada uma em uma única folha A4, com o logotipo do hotel no cabeçalho, para o hóspede conferir e assinar.

**Why this priority**: É o valor central do pedido: ter as fichas em papel no momento do check-in.

**Independent Test**: Com a reserva de dois hóspedes (um preenchido, um pendente) no calendário, abrir "Confirmar check-in", clicar em "Imprimir fichas FNRH" e verificar que uma nova aba abre em `/reservas/<id>/fnrh/impressao`, exibe duas fichas no modelo oficial (caixas de campos com rótulos bilíngues, sem tabelas) com quebra de página entre elas e o logotipo do hotel, e que a janela de impressão é chamada uma vez; a aba do calendário continua com o modal aberto e a reserva sem check-in.

**Acceptance Scenarios**:

1. **Given** o modal "Confirmar check-in" aberto para uma reserva com 2 hóspedes, **When** o operador olha o rodapé, **Then** vê um botão com ícone de impressora e nome acessível "Imprimir fichas FNRH", tanto quando há fichas pendentes (junto de "Preencher FNRH" e "Check-in") quanto quando todas estão preenchidas (junto de "Check-in").
2. **Given** o modal aberto, **When** o operador clica em "Imprimir fichas FNRH", **Then** uma nova aba abre em `/reservas/<id>/fnrh/impressao`, o modal continua aberto, o status da reserva não muda e a seleção no calendário é mantida.
3. **Given** a página de impressão de uma reserva com 2 hóspedes, **When** os dados terminam de carregar, **Then** a página mostra 2 fichas na ordem da posição dos hóspedes (titular primeiro), cada ficha ocupando uma folha A4 (quebra de página entre elas, nenhuma ficha dividida em duas folhas), e a janela de impressão do navegador abre automaticamente uma única vez.
4. **Given** uma ficha impressa, **When** o operador a lê, **Then** o cabeçalho tem o título "FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES" e o logotipo de fundo claro do hotel; o corpo segue o modelo oficial da FNRH, com cada campo numa caixa rotulada em português e inglês (FR-010), as listas de opções de documento, gênero, meio de transporte e motivo da viagem, a linha "Assinatura do Hóspede" e a caixa "PARA USO DO MEIO DE HOSPEDAGEM"; nenhuma tabela é usada.
5. **Given** um hóspede com ficha preenchida, **When** a ficha é impressa, **Then** os valores aparecem formatados: data de nascimento em DD/MM/AAAA; a opção do documento (`rg` → "Identidade", `passaporte` → "Passaporte"), do gênero (`M` → "Masc. - Male", `F` → "Fem. - Female"), do meio de transporte e do motivo da viagem aparece marcada (●) e as demais desmarcadas (○); a residência junta logradouro, número, complemento e bairro; a caixa do meio de hospedagem traz UH, check-in e check-out (DD/MM/AAAA) e o nº de acompanhantes da reserva.
6. **Given** um hóspede com ficha pendente ou em rascunho, **When** a ficha é impressa, **Then** todas as caixas e listas aparecem, com as caixas vazias e nenhuma opção marcada onde não há dado, para preenchimento manual.
7. **Given** a página de impressão na tela, **When** o operador fecha a janela de impressão sem imprimir, **Then** pode clicar no botão "Imprimir" (que não sai no papel) para abri-la de novo.
8. **Given** uma reserva com N hóspedes, **When** a pré-visualização de impressão abre, **Then** há exatamente N folhas A4 (margens de 12 mm respeitadas), cada ficha inteira em uma única folha, sem segunda folha por ficha.

---

### User Story 2 - Remover a mensagem "O preenchimento é opcional." do modal (Priority: P2)

O modal "Confirmar check-in" deixa de exibir o texto "O preenchimento é opcional." no bloco de fichas pendentes.

**Why this priority**: Ajuste de texto pedido junto; independente da impressão e de baixo risco.

**Independent Test**: Abrir o modal para uma reserva com fichas pendentes e verificar que a lista de pendências e os contadores aparecem e o texto "O preenchimento é opcional." não existe.

**Acceptance Scenarios**:

1. **Given** uma reserva com 2 fichas pendentes, **When** o modal "Confirmar check-in" abre, **Then** aparecem "0 de 2 fichas FNRH preenchidas", "2 fichas FNRH pendentes" e a lista de hóspedes pendentes, e o texto "O preenchimento é opcional." não aparece.
2. **Given** uma reserva com todas as fichas preenchidas, **When** o modal abre, **Then** o texto também não aparece (comportamento já existente, mantido).

---

### User Story 3 - Robustez, ausência de logotipo e isolamento entre hotéis (Priority: P3)

A página de impressão lida com reserva inexistente, reserva de outro hotel, reserva sem hóspedes e hotel sem logotipo, sem abrir a janela de impressão com conteúdo errado ou vazio.

**Why this priority**: Garante segurança multi-tenant e comportamento previsível; depende da US1.

**Independent Test**: Abrir `/reservas/<id>/fnrh/impressao` diretamente para (a) id de reserva de outro hotel, (b) reserva sem hóspedes, (c) hotel sem logotipo, e verificar as mensagens/cabeçalho esperados e que a janela de impressão só abre no caso (c).

**Acceptance Scenarios**:

1. **Given** o operador do Hotel A autenticado, **When** abre a página de impressão com o id de uma reserva do Hotel B, **Then** a API responde 404 (escopo pelo `hotel_id` do token), a página mostra "Reserva não encontrada", nenhum dado do Hotel B é exibido e a janela de impressão não abre.
2. **Given** um id inexistente, **When** a página abre, **Then** mostra "Reserva não encontrada" e não abre a janela de impressão.
3. **Given** uma reserva sem hóspedes cadastrados, **When** a página abre diretamente pela URL, **Then** mostra "Nenhuma ficha FNRH cadastrada para esta reserva" e não abre a janela de impressão; no modal, o botão de impressão dessa reserva fica desabilitado.
4. **Given** um hotel sem tema ou com `logo_principal` vazio, **When** as fichas são impressas, **Then** o cabeçalho mostra o nome fantasia do hotel em texto (ou o nome do hotel se o fantasia estiver vazio) no lugar do logotipo e a impressão segue normalmente.
5. **Given** um logotipo cuja imagem falha ao carregar, **When** a página fica pronta, **Then** o cabeçalho usa o nome do hotel em texto e a janela de impressão abre mesmo assim.
6. **Given** a configuração do hotel falha ao carregar (erro do servidor), **When** a reserva carregou, **Then** as fichas são exibidas apenas com o título no cabeçalho (sem logotipo nem nome do hotel) e a janela de impressão abre.
7. **Given** uma sessão inexistente, **When** a URL de impressão é aberta, **Then** o usuário é redirecionado para `/login`.
8. **Given** uma falha de servidor (5xx) ao carregar a reserva, **When** a página abre, **Then** mostra "Não foi possível carregar as fichas FNRH" e não abre a janela de impressão.

---

### Edge Cases

- Reserva com 1 hóspede: imprime 1 folha. Reserva com N hóspedes: N folhas, sem folha em branco ao final.
- Hóspede sem nome: a caixa "Nome completo - Full name" fica vazia; o nome acessível da ficha ("Ficha FNRH - Hóspede X de N") a identifica.
- Valor de meio de transporte ou motivo da viagem que não corresponde a nenhuma opção do modelo (comparação sem diferenciar maiúsculas/acentos, pelo rótulo completo ou pela parte em português): nenhuma opção marcada. `tipo_documento` `cpf`/`outro` e sexo que não seja masculino/feminino (`Outro`, desconhecido): nenhuma opção marcada. Com `cpf`, o número aparece na caixa "CPF"; nos demais tipos permanece em "Nº do documento".
- Campos longos (residência, e-mail, profissão): quebram linha dentro da caixa sem estourar a largura da folha A4; na impressão a ficha tem altura fixa de uma folha e o excesso é cortado, nunca gera segunda folha.
- Status da reserva (`a_confirmar`, `confirmada`, `check_in`): não interfere na impressão.
- Duplo clique no botão: cada clique abre uma aba (comportamento do navegador; aceito). A janela de impressão abre uma vez por aba.
- Recarregar a aba de impressão: a janela de impressão abre novamente uma vez (é uma nova carga).
- Na impressão, nada da interface de tela (botão "Imprimir", mensagens de carregamento) aparece no papel.
- Valores HTML/script digitados pelo hóspede na ficha pública são exibidos como texto, nunca interpretados.

## Requirements *(mandatory)*

### Functional Requirements

**Modal "Confirmar check-in"**

- **FR-001**: O rodapé do modal MUST exibir um botão somente com ícone de impressora, nome acessível e dica "Imprimir fichas FNRH", em ambas as variações do rodapé (com e sem fichas pendentes), posicionado antes dos demais botões.
- **FR-002**: O botão MUST ficar desabilitado quando não houver reserva no modal ou quando `total_hospedes` for 0, e habilitado nos demais casos, independentemente do status das fichas e de um check-in em andamento.
- **FR-003**: Clicar no botão MUST abrir `/reservas/<id>/fnrh/impressao` em nova aba (sem acesso da nova aba à aba de origem), sem fechar o modal, sem disparar o check-in e sem alterar a seleção no calendário.
- **FR-004**: O modal MUST deixar de exibir o texto "O preenchimento é opcional."; os contadores e a lista de fichas pendentes MUST permanecer inalterados.

**Página de impressão**

- **FR-005**: O sistema MUST oferecer a rota autenticada `/reservas/:id/fnrh/impressao`, sem barra lateral, barra superior nem banners da aplicação; sem sessão, MUST redirecionar para `/login`.
- **FR-006**: A página MUST obter a reserva (com hóspedes e todos os campos da ficha) e a configuração do hotel pelos endpoints existentes, ambos escopados pelo hotel do token; nenhum `hotel_id` é lido da URL.
- **FR-007**: A página MUST renderizar uma ficha por hóspede da reserva, em ordem crescente de posição, cada ficha inteira em uma única folha A4 retrato com margens de 12 mm (`@page`), com quebra de página entre fichas, sem quebra dentro de uma ficha, sem folha em branco extra e sem segunda folha por ficha (altura de impressão fixa de 272 mm, conteúdo excedente cortado, sem padding próprio, sem tabelas).
- **FR-008**: O cabeçalho de cada ficha MUST conter o título "FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES" e o logotipo de fundo claro do hotel (`tema.logo_principal`). A ficha MUST ter o nome acessível "Ficha FNRH - Hóspede X de N" (X = ordem na lista, N = total de fichas). Código da reserva, suíte e período MUST NOT aparecer no cabeçalho.
- **FR-009**: Sem logotipo disponível (tema nulo, campo vazio ou falha ao carregar a imagem), o cabeçalho MUST mostrar o nome fantasia do hotel em texto, ou o nome do hotel se o fantasia estiver vazio; se a configuração não carregar, MUST mostrar só o título. A marca da plataforma MUST NOT ser usada.
- **FR-010**: O corpo de cada ficha MUST seguir o modelo oficial da FNRH, com cada campo numa caixa com rótulo bilíngue, nesta ordem (valor entre colchetes; sem colchete = caixa sempre vazia):
  - "Nome completo - Full name" [nome] · "CPF" [número do documento, só quando o tipo é CPF];
  - lista "Documento de identificação - Travel Document" (Identidade - Identity card · Passaporte - Passport · Certidão de Nasc. - Birth certificate) · "Nº do documento - Document number" [número do documento, vazio quando o tipo é CPF] · "Órgão emissor - Issuing country";
  - lista "Gênero - Gender" (Masc. - Male · Fem. - Female) · "Nasc - Birth date" [nascimento] · "Nacionalidade - Citizenship" [nacionalidade] · "Profissão - Occupation" [profissão];
  - "Telefone - Phone" [telefone] · "Celular - Cell Phone" · "Email" [e-mail];
  - "Residência permanente - Permanent Address" [logradouro, complemento, bairro] · "Número - Number" [número do endereço, caixa estreita ao lado];
  - "Cidade - City" [cidade] · "Estado - State" [estado] · "CEP - ZIP Code" [CEP] · "País - Country" [país de residência];
  - "Facebook (opcional)" · "Instagram (opcional)";
  - "Última procedência - Arriving from" · "Próximo destino - Next destination";
  - lista "Meio de transporte - Arriving by" (Avião - Plane · Ônibus - Bus · Navio/Barco - Ship/Ferry Boat · Automóvel - Car · Moto - Motorcycle · Trem - Train · Outro - Other) · "Modelo - Model" · "Placa - Plate";
  - lista "Motivo da viagem - Purpose of trip" (Lazer/Férias - Leisure/Vacation · Congresso/Feira - Convention - Fair · Estudos/Cursos - Studies/Courses · Saúde - Health · Negócios - Business · Parentes/amigos - Relatives/Friends · Religião - Religion · Compras - Shopping · Outro - Other);
  - linha "Assinatura do Hóspede - Guest signature";
  - caixa "PARA USO DO MEIO DE HOSPEDAGEM": "UH nº - Room" [identificação do quarto] · "Check-in" [data] · "Hora - Time" · "Acompanhantes nº - Companions" [adultos + crianças da reserva; vazio se 0] · "FNRH nº" [código da reserva] · "Check-out" [data] · "Hora - Time" · "Registro - Record";
  Valores de texto vêm do hóspede (ou da reserva, na caixa do meio de hospedagem), aparados. O campo "Responsável" MUST NOT aparecer.
- **FR-011**: Valores MUST ser formatados: datas DD/MM/AAAA a partir da string `AAAA-MM-DD` (sem deslocamento de fuso; inválida → vazio). Nas listas, exatamente uma opção MUST aparecer marcada (●) quando há correspondência, as demais desmarcadas (○): documento `rg`→"Identidade - Identity card", `passaporte`→"Passaporte - Passport" (`cpf`/`outro`/nulo → nenhuma; com `cpf` o número vai para a caixa "CPF" e "Nº do documento" fica vazio); gênero `M`/`Masculino`→"Masc. - Male", `F`/`Feminino`→"Fem. - Female" (`Outro`/outro valor → nenhuma); transporte e motivo pela opção cujo rótulo completo ou parte em português coincide com o valor salvo, ou por alias dos valores reais dos formulários (`Embarcação`→Navio/Barco; `Negócios / Trabalho`→Negócios; `Saúde / Tratamento`→Saúde; `Visita a Parentes` e `Parentes / Amigos`→Parentes/amigos), sem diferenciar maiúsculas e acentos e ignorando espaços ao redor de "/" (`Outro` marca "Outro - Other"; sem correspondência → nenhuma). Valores nulos/vazios MUST sair como caixa vazia, sem placeholder.
- **FR-012**: Todas as caixas e listas MUST aparecer para todos os hóspedes, inclusive fichas pendentes e em rascunho.
- **FR-013**: A impressão MUST usar a pré-visualização nativa do navegador (`window.print()`), que oferece "Salvar como PDF" e "Imprimir"; o sistema MUST NOT gerar PDF. Quando a reserva e a configuração terminarem de carregar (sucesso ou erro da configuração) e o logotipo terminar de carregar ou falhar (ou não existir), a página MUST abrir a janela de impressão do navegador exatamente uma vez por carga da página.
- **FR-014**: A página MUST exibir na tela um botão "Imprimir" que reabre a janela de impressão; ele e qualquer outro elemento de tela MUST NOT aparecer no papel.
- **FR-015**: Reserva inexistente ou de outro hotel (API 404) MUST exibir "Reserva não encontrada"; reserva sem hóspedes MUST exibir "Nenhuma ficha FNRH cadastrada para esta reserva"; outras falhas ao carregar a reserva MUST exibir "Não foi possível carregar as fichas FNRH". Em todos esses casos a janela de impressão MUST NOT abrir.
- **FR-016**: O título do documento (aba) MUST ser "Fichas FNRH - Reserva <código>" (com o sufixo padrão da aplicação) quando a reserva carregar.

**API (sem mudança de comportamento)**

- **FR-017**: `GET /reservas/:id` MUST continuar retornando 404 para reserva de outro hotel e 401 sem token, e retornar os hóspedes com todos os campos de `FichaFnrh` para a reserva do próprio hotel (coberto por testes de caracterização).

### Key Entities

- **Reserva** (existente, `Reserva`): código, suíte, período, `total_hospedes`, `hospedes`.
- **Hóspede / Ficha FNRH** (existente, `Hospede` estende `FichaFnrh`): posição, status da ficha e campos impressos.
- **Configuração do hotel** (existente, `HotelConfiguracaoDTO`): `nome_fantasia`, `nome_hotel`, `tema.logo_principal`.
- **Ficha impressa** (view model plano do `web`, não persistido): ordem/total, valores já formatados de cada caixa do modelo oficial e o rótulo completo da opção marcada em cada lista (documento, gênero, transporte, motivo), além de UH, check-in, check-out e acompanhantes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A partir do modal aberto, o operador chega à janela de impressão com todas as fichas da reserva com 1 clique.
- **SC-002**: 100% das reservas com N ≥ 1 hóspedes produzem exatamente N folhas A4, uma ficha por folha, na pré-visualização de impressão.
- **SC-003**: Em 100% dos testes de isolamento, a página de impressão aberta com id de reserva de outro hotel não exibe nenhum dado dessa reserva.
- **SC-004**: A janela de impressão abre em até 3 segundos após a aba abrir, em condições normais de rede.
- **SC-005**: O texto "O preenchimento é opcional." não aparece em nenhuma variação do modal "Confirmar check-in".

## Assumptions

- "As duas fichas" = uma ficha por hóspede registrado; a reserva de referência tem 2 hóspedes.
- Fichas pendentes/em rascunho são impressas com células vazias para preenchimento à mão.
- "Logo para tema light" = `tema.logo_principal` ("Logotipo Principal (Fundo Claro)"); fallback = nome fantasia, depois nome do hotel, em texto.
- A ficha segue o modelo oficial da FNRH (com linha de assinatura do hóspede); sem termos legais ou QR code: não foram pedidos.
- A impressão usa a pré-visualização nativa do navegador (salvar em PDF ou imprimir), sem geração de PDF; o tamanho A4 e as margens de 12 mm são definidos pela folha de estilo de impressão da página.
- "Acompanhantes nº" = `quantidade_adultos + quantidade_criancas` da reserva, como implementado.
- A sessão é compartilhada entre abas (armazenamento local), como já acontece com "Preencher FNRH".
- O GET de configuração do hotel exige apenas autenticação (sem permissão adicional), então qualquer operador que acessa o calendário consegue carregar o logotipo.
- Sem nova permissão nem item de menu; a rota não aparece na barra lateral.

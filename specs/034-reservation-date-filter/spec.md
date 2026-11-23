# Feature Specification: Filtro de Reservas por Período (Datepicker)

**Feature Branch**: `034-reservation-date-filter`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Adicionar inputs de datepicker para filtro de reservas. O filtro default deve ser do mês atual." Tela "Gestão de Reservas" (`/reservas`, app web do hotel): os campos de data inicial e final ficam entre o campo "Buscar por código ou nome do hóspede..." e o botão "Pesquisar". Default = primeiro ao último dia do mês corrente.

## Clarifications

### Session 2026-11-23 (decisões tomadas pelo engenheiro de requisitos a partir do contexto; sem pergunta pendente)

- Q: O período filtra por qual data da reserva? → A: Pela data de **check-in**, com limites inclusivos (check-in ≥ data inicial e check-in ≤ data final). É a semântica que o servidor já oferece para a listagem e a primeira data da coluna "Período". Sobreposição de estadia (check-in → check-out) fica fora de escopo.
- Q: Quando o filtro é aplicado? → A: Imediatamente ao escolher/digitar uma data completa e válida (mesmo comportamento dos filtros de status e parceiro); o botão "Pesquisar" continua aplicando a busca textual e também mantém o período exibido.
- Q: Data inicial maior que a final? → A: Não é permitido formar um intervalo invertido: ao definir uma data que inverteria o intervalo, a outra data é ajustada para o mesmo dia.
- Q: Como ver reservas fora do mês sem limite? → A: Limpar um campo remove aquele limite (intervalo aberto); limpar os dois remove o filtro de período (todas as reservas). Abrir `/reservas` sem parâmetros de período volta ao mês atual.

## User Scenarios & Testing *(mandatory)*

**Ator**: usuário da equipe do hotel (recepção/reservas) autenticado no app web, com permissão de acesso à listagem de reservas. Escopo: **Hotel** (dados do hotel do usuário logado). Não há recurso de plataforma/admin nesta feature.

### User Story 1 - Ver as reservas do mês atual por padrão (Priority: P1)

Ao abrir "Gestão de Reservas", o atendente vê os campos "Check-in de" e "Check-in até" já preenchidos com o primeiro e o último dia do mês corrente, e a listagem mostra apenas reservas cujo check-in cai nesse mês.

**Why this priority**: É o comportamento padrão pedido; reduz o volume da lista ao que importa na operação do mês.

**Independent Test**: Com a data do sistema fixada em 23/11/2026 e reservas com check-in em outubro, novembro e dezembro de 2026, abrir `/reservas` sem parâmetros e verificar que os campos mostram 01/11/2026 e 30/11/2026 e que somente as reservas de novembro aparecem.

**Acceptance Scenarios**:

1. **Given** hoje é 23/11/2026 e existem reservas com check-in em 31/10/2026, 01/11/2026, 30/11/2026 e 01/12/2026, **When** o atendente abre `/reservas` sem parâmetros de período, **Then** os campos exibem "01/11/2026" e "30/11/2026" e a lista mostra apenas as reservas de 01/11 e 30/11 (limites inclusivos).
2. **Given** hoje é 15/02/2028 (ano bissexto), **When** abre `/reservas`, **Then** o período padrão é 01/02/2028 a 29/02/2028.
3. **Given** o período padrão, **When** a listagem é carregada, **Then** a busca textual, status e parceiro continuam vazios e a paginação começa na página 1.
4. **Given** nenhuma reserva com check-in no mês atual, **When** abre a listagem, **Then** é exibida a mensagem "Nenhuma reserva encontrada." e os campos de data continuam visíveis com o mês atual.

---

### User Story 2 - Escolher outro período de check-in (Priority: P1)

O atendente altera a data inicial e/ou final (digitando dd/mm/aaaa ou escolhendo no calendário) e a lista passa a mostrar as reservas com check-in no novo intervalo, combinada com busca, status e parceiro já aplicados. O período fica na URL para ser compartilhado e preservado ao recarregar ou voltar.

**Why this priority**: Sem poder mudar o período o filtro padrão esconderia reservas de outros meses.

**Independent Test**: Em `/reservas`, mudar o período para 01/12/2026–31/12/2026 e verificar que só reservas de dezembro aparecem, que a URL contém o período e que, ao recarregar, o mesmo período e resultado permanecem.

**Acceptance Scenarios**:

1. **Given** a lista no mês atual, **When** o atendente define "Check-in de" = 01/12/2026 e "Check-in até" = 31/12/2026, **Then** a lista mostra apenas reservas com check-in em dezembro de 2026 e a URL passa a conter `check_in_de=2026-12-01&check_in_ate=2026-12-31`.
2. **Given** o atendente está na página 3 da lista, **When** altera qualquer data do período, **Then** a lista volta para a página 1.
3. **Given** busca "Maria" e status "Confirmada" aplicados, **When** altera o período, **Then** busca e status são mantidos e a lista mostra apenas reservas que atendem a todos os filtros.
4. **Given** um período definido, **When** o atendente digita um termo e clica em "Pesquisar", **Then** a busca é aplicada e o período é mantido.
5. **Given** a URL `/reservas?check_in_de=2026-12-01&check_in_ate=2026-12-31`, **When** a página é aberta (ou recarregada, ou o usuário volta pelo navegador), **Then** os campos exibem 01/12/2026 e 31/12/2026 e a lista corresponde a esse período.
6. **Given** "Check-in até" = 10/12/2026, **When** o atendente define "Check-in de" = 15/12/2026, **Then** "Check-in até" é ajustado para 15/12/2026 (nunca há intervalo invertido) e a lista mostra reservas com check-in em 15/12/2026.
7. **Given** "Check-in de" = 15/12/2026, **When** o atendente define "Check-in até" = 10/12/2026, **Then** "Check-in de" é ajustado para 10/12/2026.
8. **Given** o atendente digita uma data incompleta (ex.: "12/1"), **When** ainda não completou dd/mm/aaaa, **Then** nada é aplicado e a lista permanece com o período anterior.
9. **Given** o atendente clica em "Limpar filtros" dentro de "Mais filtros", **When** status/parceiro são limpos, **Then** o período de check-in não é alterado (o período não conta no contador de "Mais filtros").

---

### User Story 3 - Remover limites do período (Priority: P2)

O atendente apaga uma das datas para ter um intervalo aberto (ex.: "a partir de 01/11/2026") ou apaga as duas para ver todas as reservas, sem filtro de período.

**Why this priority**: Necessário para consultas históricas ou futuras amplas, mas menos frequente que trocar o mês.

**Independent Test**: Apagar os dois campos e verificar que reservas de qualquer mês aparecem e que, ao recarregar, os campos continuam vazios; abrir `/reservas` sem parâmetros e verificar que o mês atual volta.

**Acceptance Scenarios**:

1. **Given** o período padrão de novembro/2026, **When** o atendente apaga "Check-in até", **Then** a lista mostra reservas com check-in a partir de 01/11/2026 (sem limite final) e o campo fica vazio.
2. **Given** o período padrão, **When** o atendente apaga "Check-in de", **Then** a lista mostra reservas com check-in até 30/11/2026 (sem limite inicial).
3. **Given** os dois campos apagados, **When** a lista é carregada, **Then** reservas de qualquer data de check-in são exibidas e, ao recarregar a página, os campos continuam vazios.
4. **Given** qualquer período (ou nenhum) escolhido, **When** o atendente abre `/reservas` sem parâmetros (ex.: pelo menu lateral), **Then** o período volta a ser o mês atual.

---

### Isolamento entre hotéis (transversal, obrigatório)

1. **Given** Hotel A e Hotel B têm reservas com check-in em 10/11/2026, **When** um usuário do Hotel A lista reservas com período 01/11/2026–30/11/2026, **Then** apenas reservas do Hotel A são retornadas; o hotel é sempre o do usuário autenticado e nenhum parâmetro do período (ou outro parâmetro da consulta) permite consultar outro hotel.

### Edge Cases

- URL com data malformada (ex.: `check_in_de=2026-13-45` ou `check_in_de=abc`) ou intervalo invertido (`check_in_de` > `check_in_ate`): a página ignora o período inválido e usa o mês atual nos campos e na consulta; a URL só é reescrita quando o usuário alterar um campo.
- URL com apenas um dos parâmetros (ex.: `check_in_de=2026-12-01`): o outro limite fica aberto (campo vazio), pois a presença de qualquer parâmetro de período indica escolha explícita do usuário.
- Mudança de mês com a página aberta (ex.: virada de 30/11 para 01/12): o período não muda sozinho; o novo mês só é aplicado ao reabrir `/reservas` sem parâmetros.
- Reserva com check-in no último dia do intervalo: é incluída (limite final inclusivo).
- Chamada direta ao servidor com data em formato inválido: rejeitada com erro de validação (400), comportamento já existente; intervalo invertido enviado direto ao servidor retorna lista vazia (200).
- Telas estreitas: busca, campos de data e botões quebram linha sem sobreposição; os campos mantêm rótulos acessíveis.
- Esta feature não cria, altera nem exclui dados (somente leitura), portanto não há cenários de conflito/409.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A tela "Gestão de Reservas" MUST exibir dois campos de data, "Check-in de" e "Check-in até", posicionados entre o campo de busca e o botão "Pesquisar", cada um aceitando digitação no formato dd/mm/aaaa e seleção por calendário.
- **FR-002**: Quando nenhum parâmetro de período estiver presente na URL, o sistema MUST usar como período o primeiro e o último dia do mês corrente (data local do dispositivo), preencher os campos com esses valores e filtrar a lista por eles.
- **FR-003**: O filtro de período MUST considerar a data de check-in da reserva, com limites inclusivos.
- **FR-004**: O período escolhido MUST ser mantido na URL (`check_in_de` e `check_in_ate`, formato AAAA-MM-DD), de modo que recarregar, compartilhar o link ou navegar para trás/frente reproduza o mesmo período.
- **FR-005**: Alterar qualquer data para um valor completo e válido MUST aplicar o filtro imediatamente, voltar a lista para a página 1 e preservar busca, status, parceiro e quantidade por página.
- **FR-006**: O sistema MUST impedir intervalo invertido: ao definir uma data inicial posterior à final (ou final anterior à inicial), a outra data MUST ser ajustada para o mesmo dia, aplicando os dois valores em uma única atualização.
- **FR-007**: Apagar um campo MUST remover aquele limite (intervalo aberto) e essa escolha MUST persistir na URL, diferenciando-se da ausência de parâmetros (que significa mês atual). Apagar os dois campos MUST exibir reservas de qualquer data de check-in.
- **FR-008**: Parâmetros de período inválidos na URL (data malformada/inexistente ou intervalo invertido) MUST ser ignorados em favor do mês atual, sem erro para o usuário.
- **FR-009**: O filtro de período MUST ser combinável com a busca textual, status e parceiro; "Limpar filtros" de "Mais filtros" MUST NOT alterar o período, e o período MUST NOT contar no contador de filtros de "Mais filtros".
- **FR-010**: A consulta de reservas MUST continuar restrita ao hotel do usuário autenticado; o período nunca amplia o escopo para outro hotel.
- **FR-011**: Os campos de data MUST ter rótulos acessíveis ("Check-in de" / "Check-in até") identificáveis por leitores de tela e visíveis como rótulos pequenos (`text-xs`) acima de cada campo.
- **FR-012**: Enquanto um novo período é carregado, a lista anterior MUST permanecer visível (sem piscar para tela vazia), seguindo o padrão das demais listagens.

### Key Entities

- **Período de check-in (filtro)**: par opcional (data inicial, data final) em AAAA-MM-DD; estados: *padrão* (ausente na URL → mês atual), *explícito* (um ou dois limites definidos), *aberto* (limite apagado). Não é persistido no servidor.
- **Reserva**: entidade existente; usa-se apenas sua data de check-in e o hotel ao qual pertence.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das aberturas de "Gestão de Reservas" sem parâmetros exibem apenas reservas com check-in no mês corrente, com os campos preenchidos com o primeiro e o último dia do mês.
- **SC-002**: O atendente consegue trocar a lista para outro mês em no máximo 2 interações por campo (digitar ou escolher no calendário), sem clicar em botão adicional.
- **SC-003**: Um link copiado com período definido reproduz exatamente o mesmo período e resultado ao ser aberto por outro usuário do mesmo hotel.
- **SC-004**: Nenhuma combinação de período retorna reservas de outro hotel (0 vazamentos nos testes de isolamento).
- **SC-005**: Nenhum estado da tela apresenta data inicial posterior à final.

## Assumptions

- O filtro usa a data de check-in (já suportada pelo servidor). Filtrar por sobreposição de estadia ou por check-out está fora de escopo; se desejado no futuro, será outra feature.
- "Mês atual" é calculado pela data local do navegador do atendente; não há configuração de fuso horário do hotel nesta versão.
- Nenhuma alteração de contrato compartilhado ou de API é necessária: os parâmetros `check_in_de`/`check_in_ate` já existem no contrato de listagem e no servidor. Serão adicionados apenas testes de servidor que ainda não cobrem esse filtro (incluindo isolamento entre hotéis).
- Não há botão dedicado "Mês atual"; voltar ao padrão é feito abrindo `/reservas` sem parâmetros (ex.: menu lateral). Pode ser adicionado futuramente.
- Os dados de demonstração/teste (mocks) passarão a respeitar o filtro de período, e os testes existentes que esperam reservas de outros meses fixarão a data do sistema ou informarão o período na URL.
- O calendário de reservas (`/reservas/calendario`) e demais telas não são afetados.

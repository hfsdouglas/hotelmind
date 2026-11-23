# Feature Specification: Sidebar Menu Search

**Feature Branch**: `035-sidebar-menu-search`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Adicionar input de pesquisa de recursos aqui. A pesquisa deve ser direta no front, dentro do array/objeto - não é necessário consulta no backend e nem botão de submit. Seguir padrões de cores do menu." (Screenshot: menu lateral do web; a área marcada fica entre o cartão do usuário e os itens Dashboard/Reservas/Comercial.)

## Context

- **Actor**: membro da equipe do hotel autenticado no app de operações (`web`). Escopo **Hotel**: o menu mostrado é o que a sessão do usuário já recebeu no login (módulos e recursos do seu hotel e do seu grupo de acesso).
- **Scope**: somente o menu lateral do `web`. O menu do `admin` e o pattern genérico `AppSidebar` do `ui` estão fora do escopo.
- **Data**: nenhuma nova informação é buscada ou gravada. A pesquisa filtra apenas a lista de módulos/recursos que já está na sessão do usuário.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Filtrar o menu enquanto digita (Priority: P1)

Com o menu lateral aberto, o operador vê um campo de pesquisa logo abaixo do cartão do usuário e acima dos itens do menu. Ao digitar parte do nome de um recurso (ex.: "calend") ou de um módulo (ex.: "reser"), o menu passa a mostrar apenas o que corresponde, sem precisar apertar Enter ou clicar em botão. Os módulos que têm recursos correspondentes aparecem já expandidos, de modo que o recurso fica visível e clicável imediatamente.

**Why this priority**: É o pedido central: encontrar rapidamente uma tela em um menu que cresce a cada módulo, sem abrir módulo por módulo.

**Independent Test**: Abrir o menu, digitar parte do nome de um recurso que está dentro de um módulo recolhido e verificar que só esse módulo aparece, expandido, com o recurso correspondente visível; clicar no recurso navega para a tela.

**Acceptance Scenarios**:

1. **Given** o menu lateral está aberto, **When** o operador olha a área entre o cartão do usuário e os itens do menu, **Then** há um campo de pesquisa com ícone de lupa, texto de exemplo "Buscar no menu", nome acessível "Filtrar menu" e nenhum botão de envio.
2. **Given** o menu tem os módulos "Geral" (recurso único "Dashboard" na rota raiz, exibido como link direto com o rótulo "Geral"), "Reservas" (Calendário, Orçamentos) e "Configurações" (Hotel), **When** o operador digita "calend", **Then** apenas o módulo "Reservas" aparece, expandido, mostrando somente o recurso "Calendário".
3. **Given** o mesmo menu, **When** o operador digita "reser" (corresponde ao nome do módulo "Reservas"), **Then** o módulo "Reservas" aparece expandido com todos os seus recursos (Calendário e Orçamentos).
4. **Given** o mesmo menu, **When** o operador digita "CONFIGURACOES" (maiúsculas e sem acento), **Then** o módulo "Configurações" aparece com o recurso "Hotel".
5. **Given** o mesmo menu, **When** o operador digita "dash", **Then** o link direto "Geral" (cujo recurso é "Dashboard") aparece e os demais módulos são ocultados.
6. **Given** um filtro mostra mais de um módulo com recursos correspondentes, **When** o resultado é exibido, **Then** todos esses módulos aparecem expandidos ao mesmo tempo.
7. **Given** um filtro está ativo e mostra o recurso "Calendário", **When** o operador clica nele, **Then** o app navega para a rota do recurso, o menu fecha (comportamento atual) e o campo de pesquisa é limpo, de modo que o menu volta completo na próxima abertura.
8. **Given** o operador digita qualquer termo, **When** o menu é filtrado, **Then** nenhuma requisição de rede é feita por causa da pesquisa.

---

### User Story 2 — Nenhum resultado e limpeza do filtro (Priority: P2)

Quando o termo não corresponde a nenhum módulo ou recurso, o menu mostra a mensagem "Nenhum item encontrado". Ao apagar o termo (apagando o texto, usando o "x" nativo do campo ou pressionando Esc), o menu volta exatamente ao estado normal.

**Why this priority**: Sem feedback de vazio, o operador pode achar que o menu quebrou; sem limpeza fácil, ele fica preso no filtro.

**Independent Test**: Digitar "xyz", ver "Nenhum item encontrado"; pressionar Esc e verificar que o campo está vazio e todos os módulos reaparecem recolhidos (exceto o que já estava aberto antes).

**Acceptance Scenarios**:

1. **Given** o menu está aberto, **When** o operador digita "xyz", **Then** nenhum item do menu é exibido e aparece a mensagem "Nenhum item encontrado" anunciada como status para leitores de tela.
2. **Given** um filtro está ativo, **When** o operador apaga todo o texto, **Then** todos os módulos e itens voltam na ordem original e a expansão volta ao estado anterior à pesquisa (o módulo que o operador tinha aberto continua aberto; os demais recolhidos).
3. **Given** um filtro está ativo e o foco está no campo, **When** o operador pressiona Esc, **Then** o campo é limpo e o menu volta ao estado normal.
4. **Given** o operador digitou apenas espaços, **When** o menu é avaliado, **Then** o menu é tratado como sem filtro (completo, sem mensagem de vazio).

---

### User Story 3 — Visual consistente com o menu (Priority: P3)

O campo de pesquisa segue as cores do menu lateral: fundo, texto, ícone, texto de exemplo, borda e foco usam a mesma família de cores do menu (tons de primária escura e texto claro), funcionando nos temas claro e escuro e com as cores de identidade visual do hotel.

**Why this priority**: Pedido explícito ("seguir padrões de cores do menu"), mas não bloqueia o uso da pesquisa.

**Independent Test**: Abrir o menu nos temas claro e escuro e verificar visualmente que o campo usa a paleta do menu (sem fundo branco destoante) e que o texto digitado e o texto de exemplo são legíveis; inspeção do teste de componente confirma as classes de cor do menu.

**Acceptance Scenarios**:

1. **Given** o menu está aberto em qualquer tema, **When** o operador olha o campo, **Then** o fundo do campo usa o mesmo tom dos destaques do menu (tom usado no cabeçalho e no item ativo), o texto é claro como o texto do menu e o texto de exemplo é uma versão atenuada desse texto.
2. **Given** o campo recebe foco pelo teclado, **When** o operador navega com Tab, **Then** há um indicador de foco visível em tom claro sobre o fundo do menu.
3. **Given** o hotel personalizou a cor primária (identidade visual), **When** o menu é exibido, **Then** o campo acompanha a cor personalizada, como o restante do menu.

---

### User Story 4 — Isolamento por hotel e permissão (Priority: P2)

A pesquisa só encontra itens que já estão no menu do usuário logado. Ela nunca revela módulos/recursos de outro hotel nem recursos que o grupo do usuário não pode acessar.

**Why this priority**: Multi-tenancy estrita é princípio do projeto; a pesquisa não pode virar um atalho para descobrir telas fora da permissão.

**Independent Test**: Renderizar o menu com a sessão de um usuário do Hotel B cujo menu não tem "Usuários"; digitar "usu" e verificar "Nenhum item encontrado", mesmo que "Usuários" exista no menu de outro hotel/usuário.

**Acceptance Scenarios**:

1. **Given** um usuário do Hotel B cuja sessão não contém o recurso "Usuários" (presente apenas no menu de um usuário do Hotel A), **When** ele digita "usu", **Then** aparece "Nenhum item encontrado" e nenhum link para a rota de usuários é exibido.
2. **Given** qualquer termo, **When** o menu é filtrado, **Then** o conjunto de itens exibidos é sempre um subconjunto dos itens do menu da sessão atual.

### Edge Cases

- **Sessão sem rotas** (menu vazio): o campo é exibido; com o campo vazio não há mensagem de vazio (comportamento atual: menu vazio); com qualquer termo aparece "Nenhum item encontrado".
- **Termo com espaços nas pontas** ("  calend  "): espaços externos são ignorados.
- **Acentos/maiúsculas**: "orcamento", "ORÇAMENTO" e "Orçamento" encontram "Orçamentos".
- **Caracteres especiais** ("(", "*", "."): tratados como texto literal; não quebram o filtro.
- **Módulo com nome e recurso iguais** ou corresponde por ambos: aparece uma única vez, com todos os recursos (correspondência pelo módulo prevalece).
- **Link direto (módulo com recurso único na rota "/")**: corresponde tanto pelo nome do módulo quanto pelo nome do recurso; exibido como link direto, sem expansão.
- **Item ativo filtrado**: se a rota atual não corresponde ao termo, o item ativo fica oculto durante o filtro; volta ao limpar.
- **Clicar no cabeçalho de um módulo durante o filtro**: o módulo recolhe/expande normalmente sem limpar o termo; ao limpar o termo, volta o estado de expansão anterior à pesquisa.
- **Menu longo**: a área de itens continua rolável; o campo de pesquisa permanece fixo acima dos itens (não rola junto).
- **Módulo com muitos recursos correspondentes**: todos os recursos correspondentes ficam visíveis (sem corte pela altura máxima da animação de expansão).
- **Erros de servidor**: não se aplicam; a pesquisa não chama o servidor e não há status de erro HTTP envolvido.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O menu lateral do `web` MUST exibir um campo de pesquisa entre o cartão do usuário (cabeçalho do menu) e a lista de itens de navegação, sempre visível quando o menu está aberto e fora da área rolável dos itens.
- **FR-002**: O campo MUST ter nome acessível "Filtrar menu", texto de exemplo "Buscar no menu", ícone de lupa decorativo e ser do tipo pesquisa; MUST NOT haver botão de envio.
- **FR-003**: O filtro MUST ser aplicado a cada alteração do texto, sem Enter, sem botão e sem atraso perceptível.
- **FR-004**: O filtro MUST operar exclusivamente sobre os módulos e recursos do menu da sessão atual; MUST NOT disparar nenhuma requisição ao servidor.
- **FR-005**: A comparação MUST ignorar maiúsculas/minúsculas, acentos e espaços nas pontas do termo, e MUST ser por "contém" (substring literal) no nome do módulo e no nome do recurso.
- **FR-006**: Quando o nome do módulo corresponde, o módulo MUST aparecer com todos os seus recursos; quando apenas recursos correspondem, o módulo MUST aparecer somente com os recursos correspondentes; módulos sem correspondência MUST ser ocultados.
- **FR-007**: A ordem dos módulos e recursos exibidos MUST ser a mesma do menu sem filtro.
- **FR-008**: Com filtro ativo, todo módulo exibido que tenha recursos MUST aparecer expandido (vários ao mesmo tempo) e todos os recursos correspondentes MUST ficar visíveis.
- **FR-009**: Com filtro ativo, o operador MAY recolher/expandir um módulo clicando no cabeçalho; isso MUST NOT limpar o termo.
- **FR-010**: Quando nenhum item corresponde a um termo não vazio, o menu MUST mostrar "Nenhum item encontrado" com papel de status (anunciado a leitores de tela).
- **FR-011**: Termo vazio ou só com espaços MUST mostrar o menu completo, com o estado de expansão anterior à pesquisa, e sem mensagem de vazio.
- **FR-012**: Pressionar Esc com o foco no campo MUST limpar o termo.
- **FR-013**: Ao clicar em qualquer link do menu, o termo MUST ser limpo (além do comportamento atual de navegar e fechar o menu).
- **FR-014**: O campo MUST usar a paleta do menu lateral: fundo no tom de destaque do menu (o mesmo do cabeçalho/item ativo), borda no tom de borda do menu, texto e ícone em texto claro do menu (ícone e texto de exemplo atenuados) e indicador de foco visível em tom claro; MUST acompanhar o tema claro/escuro e a cor primária personalizada do hotel, sem cores fixas.
- **FR-015**: Os itens exibidos MUST ser sempre um subconjunto dos itens do menu da sessão atual (isolamento por hotel e permissão).
- **FR-016**: A navegação dinâmica atual (agrupamento por módulo, ordenação, ícones, link direto para módulo de recurso único na raiz, item ativo) MUST continuar funcionando igual quando o campo está vazio.

### Key Entities

- **Item de menu (rota da sessão)**: já existente; módulo, recurso, rota, ícone e ordem, recebido no login. Nenhuma mudança de formato.
- **Termo de pesquisa**: texto efêmero digitado pelo operador; não é persistido, não vai para a URL nem para o servidor.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O operador encontra e abre qualquer recurso do menu digitando no máximo 4 caracteres e com 1 clique, sem expandir módulos manualmente.
- **SC-002**: O menu filtrado é atualizado visualmente a cada tecla digitada, sem atraso perceptível (abaixo de 100 ms para menus de até 100 itens).
- **SC-003**: 0 requisições ao servidor são originadas pela pesquisa.
- **SC-004**: 100% dos cenários de aceitação das histórias 1, 2 e 4 cobertos por testes automatizados de componente e 1 teste ponta a ponta para a jornada principal.
- **SC-005**: O campo é legível e com contraste adequado nos temas claro e escuro (texto digitado e foco visíveis), verificado na revisão visual.

## Assumptions

- O componente alterado é o menu lateral efetivamente renderizado pelo `web`; o pattern `AppSidebar` do `ui` (não usado pelo `web`) e o menu do `admin` ficam fora do escopo.
- A busca é por substring literal, sem busca aproximada (fuzzy), sem destaque do trecho encontrado e sem atalho de teclado global para focar o campo.
- Textos em pt-BR alinhados ao pattern `AppSidebar`: nome acessível "Filtrar menu", texto de exemplo "Buscar no menu", vazio "Nenhum item encontrado".
- O termo é limpo ao navegar por um link do menu, para que o menu volte completo na próxima abertura; fechar o menu sem navegar (clique fora/botão de menu) mantém o termo.
- Esc limpa o termo; não fecha o menu.
- Não há mudança em contratos compartilhados, na API ou no back-end; o isolamento por hotel é garantido porque a pesquisa só lê as rotas já entregues na sessão do usuário (já escopadas por `hotel_id` do JWT no login).
- O rótulo fixo "Gerente" no cartão do usuário e demais itens do cabeçalho não fazem parte desta entrega.

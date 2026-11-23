# Feature Specification: Avatar com anel e formato squircle

**Feature Branch**: `036-avatar-ring-squircle`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "[Image #2] Atualizar o avatar para este modelo. Utilizar padrões de cores do hotelmind." (Imagem de referência: foto recortada em quadrado de cantos arredondados (squircle), um pequeno espaço vazio da cor do fundo e, por fora, um anel colorido (verde na referência) que acompanha o mesmo formato, sobre fundo escuro.)

## Context

- **Actors**: qualquer usuário autenticado que vê o próprio avatar: membro da equipe do hotel no app de operações (`web`, escopo **Hotel**) e administrador da plataforma no app `admin` (escopo **Platform**). A mudança é puramente visual; nenhuma permissão, regra de negócio ou dado muda.
- **Scope**: o primitivo de avatar do design system e todos os lugares que já o usam: cartão de usuário do menu lateral genérico do design system, cabeçalho do menu lateral do `web` (superfície azul escura) e cabeçalho do menu lateral do `admin` (superfície de cartão clara/escura).
- **Out of scope**: upload ou cadastro de foto de perfil (hoje nenhuma sessão traz URL de foto; nos apps o avatar continua mostrando as iniciais), novos lugares com avatar, mudanças no conteúdo do cabeçalho (nome, cargo, hotel), alterações de API ou contratos.
- **Data / tenancy**: nenhum dado novo é lido ou gravado. As iniciais continuam vindo da sessão já carregada (no `web`, do usuário do hotel do JWT); não há superfície de vazamento entre hotéis. O cenário de isolamento entre hotéis não se aplica além de garantir que o avatar exibe somente as iniciais do usuário da sessão atual (já coberto pelos testes existentes do menu lateral).

## Clarifications

### Session 2026-11-23

- Q: A referência usa anel verde; "padrões de cores do HotelMind" pede outra cor? → A: Sim. O verde da referência é apenas o modelo de forma. O anel usa a cor de marca do HotelMind (azul primário) em superfícies claras/neutras e o azul claro de marca para superfícies azuis (variante "sobre primária"). O verde semântico de "sucesso" não é usado, pois significa estado positivo, não identidade. (Decisão por padrão razoável, registrada em Assumptions.)
- Q: O espaço entre a foto e o anel está pequeno e diferente do modelo; quais proporções valem? → A: O avatar é estritamente quadrado (1x1) e o espaço vazio deve ser visivelmente mais largo que o anel, como na referência (anel ~3,4% e espaço ~6% da largura). Valores fixos em todos os tamanhos: anel 3 px, espaço 4 px, raio externo 16 px, raio do conteúdo 9 px (16 - 3 - 4). No cartão de usuário (36 px) a área interna fica com 22 px e as iniciais usam o tamanho de texto extra pequeno. (Pedido do usuário; ver research R2, R3 e R7.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Novo visual do avatar no design system (Priority: P1)

Quem constrói telas com o design system passa a ter um avatar no formato do modelo: conteúdo (foto ou iniciais) em quadrado de cantos arredondados, um pequeno espaço vazio que deixa ver o fundo, e um anel externo na cor de marca do HotelMind que acompanha os cantos arredondados. O visual funciona nos temas claro e escuro e tem uma variante para uso sobre superfícies azuis da marca.

**Why this priority**: É o pedido central e a base de todos os demais lugares; como todos os consumidores usam o mesmo primitivo, entregar só esta história já muda o visual em todos eles.

**Independent Test**: Abrir o catálogo de componentes (Storybook), ver as histórias do avatar com foto, com iniciais (foto quebrada), em tamanhos diferentes e na variante sobre superfície azul, nos temas claro e escuro, comparando com a imagem de referência; a verificação automática de acessibilidade sobre todas as histórias passa.

**Acceptance Scenarios**:

1. **Given** um avatar com foto válida, **When** ele é exibido, **Then** a foto preenche um quadrado de cantos arredondados sem distorção (recortada para cobrir), envolta por um espaço vazio uniforme e por um anel externo uniforme com cantos arredondados concêntricos aos da foto.
2. **Given** um avatar cuja foto não carrega (ou sem foto), **When** ele é exibido, **Then** as iniciais aparecem centralizadas sobre um fundo preenchido com o mesmo formato squircle, com o mesmo espaço vazio e o mesmo anel.
3. **Given** a variante padrão em tema claro, **When** o avatar é exibido sobre fundo claro, **Then** o anel usa o azul primário do HotelMind; **Given** tema escuro, **Then** o anel usa o azul primário do tema escuro.
4. **Given** a variante "sobre primária", **When** o avatar é exibido sobre uma superfície azul escura da marca, **Then** o anel usa o azul claro de marca para superfícies primárias, claramente visível contra o fundo, em ambos os temas.
5. **Given** o espaço entre o conteúdo e o anel, **When** o avatar é colocado sobre qualquer fundo, **Then** esse espaço mostra a cor do próprio fundo (não é uma cor fixa), reproduzindo o "vão escuro" da referência sobre fundo escuro.
6. **Given** o avatar é usado em tamanhos diferentes (36 px, 40 px padrão, 48 px), **When** é exibido, **Then** a espessura do anel e do espaço vazio permanece a mesma e o conteúdo encolhe proporcionalmente, sem cortar as iniciais.
7. **Given** a foto tem texto alternativo, **When** um leitor de tela lê o avatar, **Then** o texto alternativo é anunciado; o anel e o espaço são puramente decorativos e não anunciam nada.

---

### User Story 2 — Avatar novo no menu lateral do app de operações (Priority: P2)

O membro da equipe do hotel, ao abrir o menu lateral do `web`, vê seu avatar de iniciais no novo formato, com o anel na variante "sobre primária" porque o cabeçalho do menu é azul escuro.

**Why this priority**: É o lugar mais visível do avatar no produto e o único sobre superfície azul, onde o anel padrão (azul sobre azul) ficaria invisível.

**Independent Test**: Entrar no `web`, abrir o menu lateral e verificar que o avatar com as iniciais do usuário logado aparece no formato squircle com anel azul claro visível sobre o cabeçalho azul, no tamanho quadrado (1x1) com lado igual à altura do bloco de informações ao lado (nome, cargo, hotel e "Sair"), 68 px.

**Acceptance Scenarios**:

1. **Given** um usuário "Operador Teste" do hotel "Hotel Luxo" logado, **When** abre o menu lateral, **Then** o cabeçalho mostra o avatar com as iniciais "OT", no formato squircle, com anel na variante "sobre primária", ao lado do nome, cargo e hotel (inalterados).
2. **Given** o tema escuro está ativo, **When** o menu é aberto, **Then** o anel continua visível sobre o cabeçalho azul escuro.
3. **Given** um usuário de outro hotel logado em outra sessão, **When** abre o menu, **Then** vê somente as próprias iniciais e o próprio hotel (nenhum dado de outra sessão/hotel).

---

### User Story 3 — Avatar novo no admin e no cartão de usuário genérico (Priority: P3)

O administrador da plataforma vê o avatar no novo formato no cabeçalho do menu lateral do `admin` (superfície de cartão, variante padrão). O cartão de usuário genérico do design system (usado em menus de fundo azul escuro) usa a variante "sobre primária".

**Why this priority**: Completa a consistência visual entre os apps; esses consumidores herdam o formato automaticamente do primitivo e só precisam da variante correta e de verificação.

**Independent Test**: Entrar no `admin`, abrir o menu lateral e ver o avatar com iniciais, formato squircle e anel azul primário sobre o fundo de cartão; no catálogo, a história do cartão de usuário mostra o anel azul claro sobre o fundo escuro do cartão.

**Acceptance Scenarios**:

1. **Given** um administrador "Admin Teste" logado, **When** abre o menu lateral do `admin`, **Then** vê o avatar "AT" no formato squircle com anel na variante padrão, no tamanho quadrado (1x1) com lado igual à altura do bloco de informações ao lado (nome, cargo e "Sair"; sem linha de hotel, escopo Platform; 52 px).
2. **Given** o cartão de usuário genérico expandido, **When** é exibido, **Then** o avatar de iniciais (36 px) usa o formato squircle com anel na variante "sobre primária"; o menu de conta continua abrindo ao clicar.
3. **Given** o cartão de usuário está recolhido, **When** o menu está recolhido, **Then** nada é exibido (comportamento atual preservado).

### Edge Cases

- Foto com proporção não quadrada: é recortada para cobrir o quadrado, sem esticar.
- Foto com URL quebrada: mostra as iniciais (comportamento atual do primitivo mantido).
- Nome com uma única palavra: uma inicial, centralizada, sem quebrar o layout.
- Avatar muito pequeno (36 px): anel e espaço mantêm espessura fixa (área interna de 22 px); as iniciais usam tamanho de texto extra pequeno para que duas letras caibam e continuem legíveis (verificação visual pendente, research R7).
- Consumidor que passa classes de tamanho próprias: o tamanho total (incluindo o anel) respeita o tamanho pedido; o anel não aumenta a área ocupada nem desalinha o cabeçalho.
- Foco do teclado no botão que contém o avatar (cartão de usuário): o indicador de foco existente continua visível e não é confundido com o anel.
- Erros/status HTTP: não se aplicam (nenhuma chamada de rede nova).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O avatar DEVE exibir seu conteúdo (foto ou iniciais) em formato quadrado de cantos arredondados (squircle), nunca circular.
- **FR-002**: O avatar DEVE ter um anel externo contínuo de espessura uniforme, com cantos arredondados concêntricos ao conteúdo.
- **FR-003**: Entre o conteúdo e o anel DEVE existir um espaço vazio de espessura uniforme, transparente, que mostra a cor do fundo onde o avatar está, mais largo que a espessura do anel (proporção da referência; valores em Assumptions).
- **FR-004**: A cor do anel DEVE vir exclusivamente dos tokens de cor do HotelMind já existentes: variante padrão = azul primário (claro/escuro conforme o tema); variante "sobre primária" = azul claro de marca para superfícies primárias. Nenhuma cor fixa fora dos tokens e nenhum verde.
- **FR-005**: O avatar DEVE oferecer exatamente duas variantes de anel, "padrão" e "sobre primária", escolhidas explicitamente pelo consumidor; sem escolha, vale "padrão".
- **FR-006**: A foto DEVE cobrir a área do conteúdo sem distorção; quando a foto falha, as iniciais DEVEM aparecer sobre fundo preenchido no mesmo formato.
- **FR-007**: A espessura do anel e do espaço DEVE ser a mesma em todos os tamanhos; o tamanho informado pelo consumidor DEVE ser o tamanho total, incluindo o anel.
- **FR-008**: O avatar DEVE expor sua variante de forma observável (atributo de dados) para que testes verifiquem qual variante foi aplicada sem depender de classes de estilo.
- **FR-009**: O cabeçalho do menu lateral do `web` DEVE usar a variante "sobre primária", ter o avatar quadrado (1x1) com lado igual à altura do bloco de informações ao lado (nome, cargo, hotel e "Sair"; 68 px) e manter as iniciais atuais.
- **FR-010**: O cabeçalho do menu lateral do `admin` DEVE usar a variante padrão, ter o avatar quadrado (1x1) com lado igual à altura do bloco de informações ao lado (nome, cargo e "Sair"; sem linha de hotel, escopo Platform; 52 px) e manter as iniciais atuais.
- **FR-011**: O cartão de usuário genérico do design system DEVE usar a variante "sobre primária" e manter o tamanho atual (36 px) e o comportamento atual (menu de conta, estado recolhido).
- **FR-012**: O anel e o espaço DEVEM ser decorativos (não anunciados a tecnologias assistivas); o texto alternativo da foto e as iniciais continuam como hoje. Todas as histórias do avatar DEVEM passar na verificação automática de acessibilidade.
- **FR-013**: O catálogo de componentes DEVE documentar o avatar com, no mínimo: foto, iniciais (foto quebrada), tamanhos (36/40/48 px) e variante "sobre primária" sobre superfície azul.

### Key Entities

Nenhuma entidade de dados. Conceitos visuais: **Avatar** (conteúdo + espaço + anel), **Variante de anel** ("padrão" | "sobre primária").

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos avatares exibidos nos apps `web` e `admin` e no cartão de usuário genérico aparecem no formato squircle com espaço e anel (3 de 3 consumidores atuais).
- **SC-002**: Em revisão visual lado a lado com a referência, o avatar reproduz os três elementos do modelo (conteúdo squircle, espaço vazio, anel concêntrico) em ambos os temas.
- **SC-003**: O anel é visível em todas as superfícies onde o avatar aparece hoje: contraste do anel contra o fundo adjacente de pelo menos 3:1 (padrão para elementos gráficos) nas 3 superfícies, nos 2 temas.
- **SC-004**: Zero violações de acessibilidade nas histórias do avatar e do cartão de usuário.
- **SC-005**: Zero regressões nos comportamentos existentes do menu lateral (nome, cargo, hotel, iniciais, menu de conta), medido pelos testes já existentes passando sem alteração de expectativa.

## Assumptions

- "Utilizar padrões de cores do HotelMind" significa trocar o verde da referência pela identidade de marca (azul primário); o verde semântico de "sucesso" não é usado para decoração.
- Sobre superfícies azuis da marca (cabeçalho do `web`, cartão de usuário genérico), o anel usa o azul claro de marca já existente para superfícies primárias, porque azul primário sobre azul escuro não teria contraste.
- Nenhum token novo é necessário: a cor vem de tokens existentes e os cantos usam o raio externo de 16 px (raio "2xl" existente) e um raio de conteúdo de 9 px (16 - anel 3 px - espaço 4 px) para manter os cantos concêntricos.
- Espessuras: anel de 3 px e espaço de 4 px, fixas em px em todos os tamanhos (não proporcionais), derivadas das proporções da referência (anel ~3,4%, espaço ~6% da largura) aplicadas aos avatares de 68 px do menu lateral (research R7).
- O formato squircle é aproximado por cantos arredondados (não uma superelipse matemática), padrão comum em interfaces.
- O cartão de usuário genérico mantém o tamanho atual (36 px). Nos cabeçalhos do menu lateral do `web` e do `admin`, o avatar é um quadrado (1x1) com tamanho explícito igual à soma das alturas das linhas do bloco de informações ao lado (spec 005 FR-010): 68 px no `web` (nome, cargo, hotel e "Sair") e 52 px no `admin` (nome, cargo e "Sair"); o tamanho deve ser atualizado se linhas forem adicionadas ou removidas (research R6). O primitivo mantém o tamanho padrão de 40 px e o consumidor o sobrescreve.
- Como os apps ainda não recebem foto de perfil, a foto só é exercitada no catálogo; os apps exibem iniciais.
- O fundo das iniciais nos consumidores continua o atual (cada consumidor já define o seu).

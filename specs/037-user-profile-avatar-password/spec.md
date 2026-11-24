# Feature Specification: Meu perfil (foto e senha) a partir do avatar do menu lateral

**Feature Branch**: `037-user-profile-avatar-password`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "No avatar do sidebar, adicionar a seguinte funcionalidade: ao passar o mouse, trocar para pointer. O hover também deve escurecer sutilmente o avatar e adicionar icone de edição. Ao clicar, direcionar o usuário para um formulário de edição do seu cadastro. Permitir a edição do avatar e da senha de acesso (pedir senha antiga, senha nova e confirmar a senha nova). Armazenar o hash da foto na tabela usuários, assim como na tabela hoteis (com as logos). Não permitir fazer upload de fotos acima de 1MB."

## Context

- **Actors**: membro da equipe do hotel autenticado no app de operações (`web`), escopo **Hotel**. Ele só edita o **próprio** cadastro. Durante uma sessão de suporte (administrador da plataforma acessando o hotel como um usuário, banner de suporte visível) o ator efetivo é o administrador; ver FR-016.
- **Scope**: (1) affordance de edição no avatar do cabeçalho do menu lateral do `web`; (2) nova tela "Meu perfil" com foto e troca de senha; (3) persistência da foto no cadastro do usuário; (4) exibição da foto salva no avatar do menu lateral.
- **Out of scope**: edição de outros campos do próprio cadastro (nome, e-mail, celular, CPF etc. continuam editáveis apenas na tela de Usuários); foto de perfil no app `admin` e no cartão de usuário genérico do design system; recorte/redimensionamento da imagem no navegador; mudança no limite ou no formato de upload das logos do hotel; recuperação de senha por e-mail; encerramento de outras sessões após trocar a senha; adicionar verificação de "é o próprio usuário" na tela/endpoint existente de edição de usuários.
- **Data / tenancy**: a foto é gravada no registro do usuário (tabela de usuários), no mesmo formato em que as logos do hotel já são gravadas no tema do hotel (imagem codificada em texto, "data URL"). O usuário editado é sempre o da sessão: identificador do usuário e do hotel vêm exclusivamente do token de autenticação, nunca da URL ou do corpo da requisição. Não existe forma de endereçar outro usuário ou outro hotel por esta funcionalidade.

## Clarifications

### Session 2026-11-24

- Q: "Armazenar o hash da foto ... assim como na tabela hoteis (com as logos)": hash criptográfico ou o mesmo formato das logos? → A: O mesmo formato das logos: a imagem codificada em base64 dentro de uma data URL, guardada em uma coluna de texto do usuário. As logos não guardam hash criptográfico; "hash" no pedido refere-se a essa string codificada. Não há armazenamento de arquivos externo. (Padrão razoável a partir do código existente; registrado em Assumptions.)
- Q: O limite de 1 MB vale para o arquivo original ou para o texto codificado? → A: Para o arquivo original escolhido pelo usuário: no máximo 1 MB = 1.048.576 bytes. O servidor aplica o mesmo limite medindo os bytes decodificados da imagem recebida.
- Q: O limite de 1 MB também passa a valer para as logos do hotel? → A: Não. O pedido trata do avatar; as logos ficam como estão (fora de escopo).
- Q: Onde a tela de perfil fica e quem pode acessá-la? → A: Rota própria "Meu perfil", acessível a todo usuário autenticado do `web`, independente dos grupos/permissões de menu, e sem item no menu de navegação (o acesso é pelo avatar).
- Q: A troca de senha encerra a sessão atual? → A: Não. O usuário continua logado; a nova senha passa a valer no próximo login.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Avatar do menu lateral leva ao "Meu perfil" (Priority: P1)

O membro da equipe abre o menu lateral, passa o mouse sobre o próprio avatar e percebe que ele é clicável: o cursor vira "mãozinha", a imagem escurece levemente e aparece um ícone de lápis. Ao clicar, é levado à tela "Meu perfil", que mostra sua foto atual (ou as iniciais), nome e e-mail.

**Why this priority**: É o ponto de entrada de toda a funcionalidade; sem ele as demais histórias não são alcançáveis pelo usuário.

**Independent Test**: Logar no `web`, abrir o menu, passar o mouse sobre o avatar (cursor pointer, escurecimento, ícone de edição visíveis), clicar e verificar que a tela "Meu perfil" abre com nome, e-mail e avatar do usuário logado.

**Acceptance Scenarios**:

1. **Given** o usuário "Test User" logado com o menu lateral aberto, **When** passa o mouse sobre o avatar, **Then** o cursor muda para pointer, a área da foto/iniciais escurece sutilmente (o anel externo não muda) e um ícone de edição aparece centralizado sobre o avatar.
2. **Given** o mouse sai do avatar, **When** o avatar volta ao estado normal, **Then** o escurecimento e o ícone desaparecem.
3. **Given** o menu lateral aberto, **When** o usuário clica no avatar, **Then** é levado à tela "Meu perfil" e o menu lateral fecha.
4. **Given** o usuário navega por teclado, **When** o foco chega ao avatar, **Then** o mesmo escurecimento e ícone aparecem, o avatar é anunciado como link "Editar meu perfil" e Enter abre a tela "Meu perfil".
5. **Given** a tela "Meu perfil" aberta, **When** é exibida, **Then** mostra a foto salva do usuário (ou as iniciais, se não houver), nome completo e e-mail apenas para leitura, um bloco "Foto" e um bloco "Alterar senha".
6. **Given** o usuário não tem nenhuma permissão de menu além do painel, **When** acessa "Meu perfil" pelo avatar, **Then** a tela abre normalmente (não depende de permissões de grupo).

---

### User Story 2 — Alterar a foto de perfil (Priority: P2)

Na tela "Meu perfil" o usuário escolhe uma foto do computador, vê a pré-visualização e salva. A foto passa a aparecer no avatar do menu lateral. Ele também pode remover a foto e voltar às iniciais. Fotos acima de 1 MB ou fora dos formatos aceitos são recusadas antes de salvar.

**Why this priority**: É o principal pedido de edição e o que dá valor visível ao avatar.

**Independent Test**: Na tela "Meu perfil", selecionar uma imagem PNG de 200 KB, salvar, ver a mensagem de sucesso e confirmar que o avatar do menu lateral mostra a nova foto; selecionar uma imagem de 1,5 MB e ver a recusa sem nenhuma alteração salva.

**Acceptance Scenarios**:

1. **Given** o usuário sem foto, **When** escolhe uma imagem PNG, JPEG ou WEBP de até 1 MB, **Then** a pré-visualização mostra a nova foto no avatar da tela (ainda não salva).
2. **Given** uma nova foto pré-visualizada, **When** clica em "Salvar", **Then** a foto é gravada, aparece a mensagem "Perfil atualizado com sucesso." e o avatar do menu lateral passa a exibir a foto sem recarregar a página.
3. **Given** o usuário escolhe uma imagem com mais de 1 MB (1.048.576 bytes), **When** a seleciona, **Then** a imagem é recusada com a mensagem "A foto deve ter no máximo 1 MB.", a pré-visualização não muda e nada é enviado.
4. **Given** o usuário escolhe um arquivo que não é PNG, JPEG ou WEBP (ex.: GIF, SVG, PDF), **When** o seleciona, **Then** é recusado com a mensagem "Formato inválido. Use PNG, JPEG ou WEBP." e nada é enviado.
5. **Given** o usuário tem foto salva, **When** clica em "Remover foto" e depois em "Salvar", **Then** a foto é apagada do cadastro e o avatar (tela e menu) volta a mostrar as iniciais.
6. **Given** alguém envia diretamente ao servidor uma foto com mais de 1 MB decodificados ou fora dos formatos aceitos (contornando a tela), **When** o servidor recebe, **Then** responde 422 com mensagem explicativa e nada é gravado; se o corpo da requisição exceder o tamanho máximo aceito, responde 413.
7. **Given** a foto foi salva, **When** o usuário faz logout e login novamente (ou abre outro navegador), **Then** o avatar do menu lateral mostra a foto salva.

---

### User Story 3 — Alterar a senha de acesso (Priority: P3)

Na mesma tela, o usuário informa a senha atual, a nova senha e a confirmação da nova senha e salva. A partir do próximo login só a nova senha funciona.

**Why this priority**: Pedido explícito e importante para segurança, mas independente da foto e menos frequente.

**Independent Test**: Na tela "Meu perfil", preencher senha atual correta, nova senha "NovaSenha123" e confirmação igual, salvar e ver a mensagem de sucesso; fazer logout e logar com a nova senha (sucesso) e com a antiga (falha).

**Acceptance Scenarios**:

1. **Given** o usuário com senha atual "senha1234", **When** informa a senha atual correta, nova senha "NovaSenha123" e confirmação "NovaSenha123" e salva, **Then** a senha é alterada, aparece "Perfil atualizado com sucesso.", os três campos são limpos e o usuário continua logado.
2. **Given** a senha foi alterada, **When** o usuário faz login com a senha antiga, **Then** o login falha com "Credenciais inválidas"; **When** usa a nova, **Then** entra normalmente.
3. **Given** a senha atual informada está errada, **When** salva, **Then** o servidor responde 422 "Senha atual incorreta.", a mensagem aparece junto ao campo "Senha atual", nada é alterado (nem a foto, se também tiver sido trocada) e o usuário **não** é deslogado.
4. **Given** a confirmação difere da nova senha, **When** tenta salvar, **Then** a tela mostra "As senhas não conferem." no campo de confirmação e nada é enviado; o servidor também rejeita essa combinação com 400.
5. **Given** a nova senha tem menos de 8 caracteres, **When** tenta salvar, **Then** a tela mostra "A nova senha deve ter no mínimo 8 caracteres." e nada é enviado; o servidor também rejeita com 400.
6. **Given** a nova senha é igual à senha atual, **When** salva, **Then** o servidor responde 422 "A nova senha deve ser diferente da senha atual." e nada é alterado.
7. **Given** apenas parte dos campos de senha está preenchida (ex.: só "Nova senha"), **When** tenta salvar, **Then** a tela exige os três campos ("Informe a senha atual.", etc.); se os três estiverem vazios, a senha não é alterada e só a foto (se alterada) é salva.
8. **Given** uma sessão de suporte ativa (administrador da plataforma acessando como usuário do hotel), **When** tenta alterar a senha, **Then** o bloco "Alterar senha" aparece desabilitado com o aviso "A senha não pode ser alterada durante uma sessão de suporte." e o servidor responde 403 se a alteração for enviada mesmo assim.

---

### Cross-cutting scenario — Isolamento entre hotéis e entre usuários

1. **Given** o usuário A do hotel "Hotel Luxo" e o usuário B do hotel "Hotel Praia", **When** A salva uma nova foto e uma nova senha, **Then** apenas o cadastro de A é alterado; a foto e a senha de B permanecem iguais.
2. **Given** o usuário A logado, **When** consulta o próprio perfil, **Then** recebe somente os dados de A; não há parâmetro de identificador de usuário ou de hotel que permita ler ou alterar o perfil de outra pessoa, e qualquer identificador enviado no corpo é ignorado.
3. **Given** o token de A é válido mas o usuário foi removido do hotel, **When** consulta ou altera o perfil, **Then** o servidor responde 404 "Usuário não encontrado.".
4. **Given** nenhuma sessão autenticada, **When** a tela ou o servidor de perfil é acessado, **Then** a tela redireciona para o login e o servidor responde 401.

### Edge Cases

- Foto com proporção não quadrada: exibida recortada para cobrir o quadrado do avatar, sem distorção (comportamento atual do avatar).
- Foto salva corrompida ou que não carrega: o avatar mostra as iniciais.
- Arquivo com exatamente 1.048.576 bytes: aceito. 1.048.577 bytes: recusado.
- Usuário seleciona uma foto e sai da tela sem salvar: nada é gravado.
- Usuário clica "Salvar" sem nenhuma alteração (foto inalterada e campos de senha vazios): o botão "Salvar" fica desabilitado enquanto não houver alteração.
- Foto e senha alteradas juntas e a senha atual está errada: nenhuma das duas alterações é gravada (operação única, tudo ou nada).
- Envio duplo (duplo clique em "Salvar"): o botão fica desabilitado e com indicação de carregamento durante o envio.
- Erro de rede ou 5xx ao salvar: mensagem "Não foi possível atualizar o perfil." e os valores digitados permanecem na tela.
- Nome com uma só palavra: iniciais com uma letra (comportamento atual).
- Menu lateral aberto na própria tela "Meu perfil": clicar no avatar apenas fecha o menu.

## Requirements *(mandatory)*

### Functional Requirements

**Avatar do menu lateral (web)**

- **FR-001**: O avatar do cabeçalho do menu lateral do `web` MUST ser um link para a tela "Meu perfil", com nome acessível "Editar meu perfil".
- **FR-002**: Ao passar o mouse ou focar o avatar pelo teclado, o sistema MUST mostrar cursor pointer, escurecer sutilmente apenas a área interna (foto/iniciais), sem alterar o anel externo, e exibir um ícone de edição centralizado; o efeito MUST desaparecer ao sair o mouse/foco. O foco por teclado MUST ter indicador visível.
- **FR-003**: Ao clicar no avatar, o menu lateral MUST fechar e a tela "Meu perfil" MUST abrir.
- **FR-004**: O avatar do menu lateral MUST exibir a foto salva do usuário da sessão quando existir e as iniciais caso contrário ou enquanto a foto não carrega.

**Tela "Meu perfil" (web)**

- **FR-005**: O sistema MUST oferecer a tela "Meu perfil" a todo usuário autenticado do `web`, independente dos grupos/permissões de menu, sem item próprio no menu de navegação.
- **FR-006**: A tela MUST mostrar nome completo e e-mail do usuário apenas para leitura, um bloco "Foto" (avatar com pré-visualização, ação "Escolher foto" e ação "Remover foto" quando houver foto) e um bloco "Alterar senha" (campos "Senha atual", "Nova senha", "Confirmar nova senha", todos mascarados), em um único formulário com um botão "Salvar" e um botão "Cancelar" que volta para a tela anterior.
- **FR-007**: A tela MUST aceitar apenas imagens PNG, JPEG ou WEBP com até 1.048.576 bytes e MUST recusar as demais no momento da seleção, com as mensagens dos cenários US2-3 e US2-4, sem alterar a pré-visualização.
- **FR-008**: A tela MUST validar os campos de senha antes do envio: todos vazios (sem troca) ou todos preenchidos; nova senha com no mínimo 8 caracteres; confirmação igual à nova senha.
- **FR-009**: O botão "Salvar" MUST ficar desabilitado enquanto não houver alteração e durante o envio. Após sucesso, MUST exibir "Perfil atualizado com sucesso.", limpar os campos de senha e atualizar o avatar da tela e do menu lateral sem recarregar a página. Em erro, MUST exibir a mensagem do servidor (422 de senha atual junto ao campo "Senha atual") ou "Não foi possível atualizar o perfil." para falhas inesperadas, preservando os valores digitados.
- **FR-010**: Uma resposta de senha atual incorreta MUST NOT encerrar a sessão do usuário.

**Servidor (api)**

- **FR-011**: O sistema MUST permitir consultar o próprio perfil (identificador, nome completo, e-mail, foto ou ausência de foto) do usuário identificado pelo token, restrito ao hotel do token.
- **FR-012**: O sistema MUST permitir, em uma única operação atômica, alterar a foto (definir nova foto, remover ou manter) e/ou a senha do usuário identificado pelo token, restrito ao hotel do token. Nenhum identificador de usuário ou hotel é aceito da URL ou do corpo.
- **FR-013**: O sistema MUST armazenar a foto no cadastro do usuário como data URL de imagem codificada em base64 (mesmo formato das logos do hotel), aceitando apenas os tipos PNG, JPEG e WEBP e no máximo 1.048.576 bytes decodificados; fora disso MUST responder 422 sem gravar nada. Requisições cujo corpo exceda o limite máximo aceito para esta operação MUST receber 413.
- **FR-014**: Para trocar a senha o sistema MUST exigir senha atual, nova senha e confirmação; MUST responder 400 se a confirmação diferir, se a nova senha tiver menos de 8 caracteres ou se apenas parte dos campos for enviada; MUST responder 422 "Senha atual incorreta." se a senha atual não conferir e 422 "A nova senha deve ser diferente da senha atual." se forem iguais. A nova senha MUST ser armazenada apenas em forma de hash, como as senhas atuais.
- **FR-015**: Qualquer falha de validação MUST impedir a gravação de toda a operação (foto e senha).
- **FR-016**: Em sessão de suporte, o sistema MUST recusar a troca de senha com 403 "A senha não pode ser alterada durante uma sessão de suporte."; a troca de foto continua permitida.
- **FR-017**: O sistema MUST responder 401 sem sessão válida e 404 "Usuário não encontrado." quando o usuário do token não existir no hotel do token.
- **FR-018**: As listagens e consultas existentes de usuários (tela de Usuários) e as respostas de login/sessão MUST NOT passar a carregar a foto, para não aumentar o tamanho dessas respostas.

### Key Entities

- **Usuário**: membro da equipe de um hotel. Ganha o atributo **foto (avatar)**: opcional, imagem PNG/JPEG/WEBP de até 1 MB guardada como data URL em texto. Pertence a exatamente um hotel.
- **Perfil**: visão do próprio usuário da sessão para esta funcionalidade: identificador, nome completo, e-mail e foto. Não expõe senha, CPF, grupos nem dados de outros usuários.
- **Alteração de perfil**: pedido único com foto (nova, remover ou manter) e troca de senha opcional (senha atual, nova senha, confirmação).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário chega do menu lateral à tela "Meu perfil" com 1 clique e troca a foto em menos de 30 segundos.
- **SC-002**: 100% das fotos acima de 1 MB ou fora de PNG/JPEG/WEBP são recusadas, tanto na tela quanto quando enviadas diretamente ao servidor.
- **SC-003**: Após trocar a senha, 100% das tentativas de login com a senha antiga falham e com a nova funcionam.
- **SC-004**: Em testes com dois hotéis e dois usuários, 0 alterações de perfil afetam outro usuário ou outro hotel.
- **SC-005**: Uma senha atual incorreta nunca desloga o usuário nem altera qualquer dado.
- **SC-006**: A foto salva aparece no avatar do menu lateral imediatamente após salvar e em sessões futuras.

## Assumptions

- "Hash da foto" = imagem codificada em base64 em data URL, gravada em coluna de texto do usuário, como `logo_principal`/`logo_escuro`/`favicon` do tema do hotel. Não há storage de arquivos nem hash criptográfico.
- 1 MB = 1.048.576 bytes do arquivo original; o servidor mede os bytes decodificados. O corpo da requisição de perfil aceita até 2 MiB para acomodar a codificação base64 (cerca de +37%).
- Formatos aceitos: PNG, JPEG e WEBP. SVG é recusado por poder conter scripts; GIF é recusado por ser animado e pesado.
- Sem recorte/redimensionamento no navegador: a imagem é gravada como enviada e exibida recortada para cobrir o avatar.
- Regras de senha: mínimo de 8 caracteres, igual ao cadastro de usuários existente; sem regras extras de complexidade.
- A troca de senha não invalida a sessão atual nem outras sessões (tokens existentes seguem válidos até expirar).
- A mensagem para senha atual incorreta usa 422 (e não 401) para não disparar o encerramento automático de sessão do `web`.
- Em sessão de suporte, a troca de senha é bloqueada (o administrador não conhece a senha do usuário e não deve alterá-la); a troca de foto é permitida.
- A tela "Meu perfil" fica na rota `/perfil` do `web` e não é controlada pelas permissões de grupo.
- A foto não entra nas respostas de login e de sessão (`/auth/me`), nem é guardada no armazenamento local do navegador; o menu lateral obtém a foto pela consulta de perfil.
- Somente o `web` é alterado na interface; o design system não ganha novo primitivo (o efeito de hover é composto sobre o avatar existente no componente do menu do `web`). O `admin` não é alterado.
- A rota e o endpoint existentes de edição de usuários (`/usuarios/:id`) permanecem como estão.

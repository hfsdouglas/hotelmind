---
description: "Task list for 033-fnrh-print"
---

# Tasks: Impressão das Fichas FNRH pelo Modal de Check-in

**Input**: Design documents from `specs/033-fnrh-print/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui_contracts.md, quickstart.md

**Tests**: TDD obrigatório (constituição + `CLAUDE.md`). Cada tarefa de teste vem antes da produção correspondente e DEVE falhar (Red) antes da implementação (exceção: testes de caracterização da API, que podem passar de primeira porque o comportamento já existe).

**Ownership**: tarefas cujo texto começa com **TEST:** escrevem testes, mocks MSW, fixtures ou fakes in-memory → `qa-tester`. As demais são produção → `fullstack-specialist`.

**Escopo de pacotes**: `packages/web` (principal); `packages/api` só testes de caracterização (produção só muda se um teste revelar defeito); `packages/.contracts` sem mudanças (apenas verificação).

**Regras de teste**: MSW apenas (`server.use(...)` para cenários; nunca `vi.mock` de Axios/serviços); asserções por `getByRole`/`getByText`; `window.print` substituído com `vi.spyOn(window, 'print').mockImplementation(() => {})` nos specs de página e restaurado no `afterEach`; `window.open` com `vi.spyOn(window, 'open').mockReturnValue(null)`; no E2E, antes de abrir a aba, `await page.context().addInitScript(() => { (window as unknown as { __impressoes: number }).__impressoes = 0; window.print = () => { (window as unknown as { __impressoes: number }).__impressoes += 1 } })` e ler `await nova_aba.evaluate(() => (window as unknown as { __impressoes: number }).__impressoes)`; relógio fixo em 2026-12-01 como na spec 032; rodar só os arquivos da tarefa (`pnpm exec vitest run <path>`), nunca a suíte inteira nem watch.

**Fixtures existentes usadas** (`packages/web/src/mocks/reservas/reservas_handlers.ts`, spec 032): `reserva-101` / RES-0101 (suíte 101 "Suíte Luxo", 2026-12-02 → 2026-12-04, hóspedes 1 "Ana Souza" preenchida, 2 "Bruno Souza" preenchida); `reserva-102` / RES-0102 (suíte 102, 2026-12-01 → 2026-12-03, hóspedes 1 sem nome pendente, 2 "Carlos Lima" rascunho). Fixture novo (T005): `reserva-sem-hospedes` / RES-0199, só no `GET /reservas/:id`.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 Verificar em `packages/.contracts/src/index.ts` que `Reserva`, `Hospede`, `FichaFnrh`, `HotelConfiguracaoDTO` e `HotelTemaDTO` são exportados. Nenhuma mudança de contrato é esperada; se algum não estiver exportado, exportar ali antes de qualquer consumidor.

---

## Phase 2: Foundational (data model, backend, mocks, regras puras, hooks)

**Bloqueia todas as user stories.**

### Data model (view model do web)

- [X] T002 Criar `packages/web/src/types/fnrh_impressao.ts` (apenas tipos, conforme `data-model.md`): `MarcaHotel = { tipo: 'logo'; src: string; alt: string } | { tipo: 'nome'; texto: string }`; `FichaImpressao` plano (todo campo de texto é `''` quando vazio): `chave`, `ordem`, `total`, `nome`, `nascimento`, `nacionalidade`, `profissao`, `cpf` (só com `tipo_documento === 'cpf'`), `numero_documento`, `telefone`, `email`, `residencia`, `cidade`, `estado`, `cep`, `pais`, `documento`, `genero`, `transporte`, `motivo` (rótulo completo da opção marcada em `OPCOES_*`, ou `''`), `uh`, `codigo_reserva` (impresso em "FNRH nº"), `check_in`, `check_out`, `acompanhantes`; sem seções/tabelas nem `Responsável`; `EstadoFichasImpressao = { tipo: 'carregando' } | { tipo: 'nao_encontrada' } | { tipo: 'sem_fichas' } | { tipo: 'erro' } | { tipo: 'pronta'; reserva_codigo: string; fichas: FichaImpressao[]; logo_src: string | null; nome_hotel: string | null }`; `EstadoImagem = 'ausente' | 'carregando' | 'carregada' | 'falhou'`.

### Backend (api, caracterização + isolamento entre hotéis, US3)

- [X] T003 [P] TEST: Em `packages/api/src/routes/reservas/reservas_routes.spec.ts` adicionar `describe('GET /reservas/:id')` com `app.inject` e `make_token` (mesmo setup do `describe('PATCH /reservas/:id/status')`): (a) 200 para reserva do hotel A com token do hotel A, corpo com `hospedes` contendo todos os campos de `FichaFnrh` (`nome_completo`, `data_nascimento`, `sexo`, `nacionalidade`, `profissao`, `tipo_documento`, `numero_documento`, `logradouro`, `numero_endereco`, `complemento`, `bairro`, `cidade`, `estado`, `cep`, `pais_residencia`, `telefone`, `email`, `motivo_viagem`, `meio_transporte`, `responsavel_posicao`) com os valores semeados num hóspede preenchido; (b) 404 `{ message }` para a mesma reserva com token do hotel B, sem nenhum dado da reserva no corpo; (c) 401 sem token. Se o fake in-memory não suportar hóspedes com endereço, estender apenas o fake em `packages/api/src/core/repositories/reservas/in-memory/`.
- [X] T004 Rodar `pnpm --filter api exec vitest run src/routes/reservas/reservas_routes.spec.ts`. Esperado: verde sem mudança de produção. Se algum caso falhar, corrigir minimamente `packages/api/src/routes/reservas/reservas_routes.ts` ou o use case de detalhe em `packages/api/src/core/usecases/reservas/` (hotel sempre de `request.user.hotelId`).

### Mocks MSW (web)

- [X] T005 [P] TEST: Em `packages/web/src/mocks/reservas/reservas_handlers.ts` adicionar a constante `reservas_somente_detalhe: Reserva[]` com `reserva-sem-hospedes` (codigo `RES-0199`, `quarto` 101 "Suíte Luxo", 2026-12-10 → 2026-12-12, `status: 'confirmada'`, `hospedes: []`, `fichas_preenchidas: 0`, `total_hospedes: 0`, demais campos do `base`), que NÃO entra em `GET /reservas`; o handler `GET /reservas/:id` procura primeiro em `reservas` e depois em `reservas_somente_detalhe` (404 inalterado para id desconhecido). Exportar a constante de id `RESERVA_SEM_HOSPEDES_ID = 'reserva-sem-hospedes'`.
- [X] T006 [P] TEST: Em `packages/web/src/mocks/hotel_configuracao/hotel_configuracao_handlers.ts` adicionar `export const LOGO_FUNDO_CLARO_DATA_URL` (data URL de um SVG mínimo, ex. `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='40'><rect width='120' height='40' fill='%23123456'/></svg>`) e `export function make_hotel_tema(overrides: Partial<HotelTemaDTO> = {}): HotelTemaDTO` (todos os campos de `HotelTemaDTO`, `logo_principal: null`, `logo_escuro: null`, `favicon: null`, cores em HEX válidos). O default de `make_hotel_configuracao()` continua `tema: null`. Criar `packages/web/src/mocks/hotel_configuracao/hotel_configuracao_e2e_handlers.ts` com `hotel_configuracao_e2e_handlers` respondendo `GET http://localhost:3000/hoteis/configuracao` com `make_hotel_configuracao({ nome_hotel: 'Hotel Mar Azul', nome_fantasia: 'Pousada Mar Azul', tema: make_hotel_tema({ logo_principal: LOGO_FUNDO_CLARO_DATA_URL }) })` e registrá-lo em `packages/web/src/mocks/browser.ts` antes de `...handlers` (`setupWorker(...auth_e2e_handlers, ...hotel_configuracao_e2e_handlers, ...handlers)`).

### Regras puras (web) - testes primeiro

- [X] T007 [P] TEST: Criar `packages/web/src/lib/fnrh_impressao.spec.ts` com objetos `Reserva`/`Hospede` locais:
  - `rota_impressao_fnrh('reserva-102')` → `'/reservas/reserva-102/fnrh/impressao'`.
  - `montar_fichas_impressao(reserva)` com hóspedes fora de ordem (posições 2, 1) → 2 fichas `FichaImpressao` planas na ordem da posição; `ordem` 1 e 2; `total` 2; `chave` = id do hóspede; `codigo_reserva` = `codigo`; `uh` = `quarto.identificacao`; `check_in`/`check_out` `'01/12/2026'`/`'03/12/2026'` a partir de `'2026-12-01'` e de `'2026-12-01T00:00:00.000Z'` (sem deslocamento de fuso); `acompanhantes` = `quantidade_adultos + quantidade_criancas` (`''` se 0); `residencia` = logradouro, número, complemento, bairro com vazios omitidos, unidos por `', '`.
  - Opções (rótulos bilíngues exatos de `OPCOES_DOCUMENTO`, `OPCOES_GENERO`, `OPCOES_TRANSPORTE`, `OPCOES_MOTIVO`, ver `data-model.md`): `tipo_documento` `rg` → `'Identidade - Identity card'`, `passaporte` → `'Passaporte - Passport'`, `cpf`/`outro`/`null` → `documento: ''` ("Certidão de Nasc." nunca marcada); `sexo` `M`/`Masculino` → `'Masc. - Male'`, `F`/`Feminino` → `'Fem. - Female'`, `Outro`/desconhecido/`null` → `''`; `meio_transporte`/`motivo_viagem` casados (sem diferenciar maiúsculas/acentos, ignorando espaços ao redor de `/`) pelo rótulo completo ou pela parte PT antes de `' - '`, senão pelo mapa de alias (`Embarcação`/`navio`/`barco` → Navio/Barco; `Negócios / Trabalho`/`trabalho` → Negócios; `Saúde / Tratamento` → Saúde; `Visita a Parentes`/`parentes`/`amigos` → Parentes/amigos), senão `''`.
  - Regra da caixa CPF: com `tipo_documento === 'cpf'`, `cpf` = número aparado e `numero_documento` = `''`; nos demais tipos `cpf` = `''` e `numero_documento` = número aparado.
  - Formatação: `data_nascimento '1990-05-07'` → `nascimento '07/05/1990'`, inválida → `''`; strings com espaços são aparadas; hóspede pendente com todos os campos `null` → todos os campos de texto `''`.
  - `hospedes` ausente ou `[]` → `[]`.
  - `nome_exibicao_hotel(config)`: `nome_fantasia '  Pousada  '` → `'Pousada'`; fantasia vazia → `nome_hotel`; ambos vazios ou `config` `null` → `null`.
  - `resolver_marca_hotel({ logo_src, nome_hotel, estado_imagem })`: logo + `'carregada'` → `{ tipo: 'logo', src, alt: nome_hotel }`; logo + `'carregando'` → logo; logo + `'falhou'` + nome → `{ tipo: 'nome', texto }`; sem logo + nome → nome; logo sem nome → `alt: 'Logotipo do hotel'`; sem logo e sem nome → `null`.

### Hooks (web) - testes primeiro

- [X] T008 [P] TEST: Criar `packages/web/src/hooks/use_carregamento_imagem.spec.ts` com `renderHook`, substituindo `globalThis.Image` por uma classe fake que guarda as instâncias e expõe `onload`/`onerror`: `src` `null` ou `''` → `'ausente'` sem criar imagem; com `src` → `'carregando'` e a instância recebe `src`; disparar `onload` → `'carregada'`; disparar `onerror` → `'falhou'`; trocar `src` reinicia para `'carregando'`; desmontar antes do `onload` não gera atualização (sem warning de act).
- [X] T009 [P] TEST: Criar `packages/web/src/hooks/use_impressao_automatica.spec.ts` com `renderHook` e `imprimir = vi.fn()`: `pronto: false` → não chama; rerender com `pronto: true` → chama 1 vez; novos rerenders com `pronto: true` e de volta a `false`/`true` → continua 1 vez; montar já com `pronto: true` → 1 vez.
- [X] T010 [P] TEST: Criar `packages/web/src/hooks/use_fichas_fnrh_impressao.spec.tsx` com `renderHook` + `QueryClientProvider` (retry desligado) + MSW: `reserva-102` com config default → começa `{ tipo: 'carregando' }` e termina `{ tipo: 'pronta', reserva_codigo: 'RES-0102', fichas: <2 fichas>, logo_src: null, nome_hotel: null }`; com `server.use` config `make_hotel_configuracao({ nome_fantasia: 'Pousada Mar Azul', nome_hotel: 'Hotel Mar Azul', tema: make_hotel_tema({ logo_principal: LOGO_FUNDO_CLARO_DATA_URL }) })` → `logo_src` = data URL e `nome_hotel: 'Pousada Mar Azul'`; config 500 → ainda `pronta` com `logo_src: null`, `nome_hotel: null`; id desconhecido (404) → `{ tipo: 'nao_encontrada' }`; `reserva-sem-hospedes` → `{ tipo: 'sem_fichas' }`; `GET /reservas/:id` 500 → `{ tipo: 'erro' }`; a requisição da reserva usa a query key `['reserva', id]` (verificar com `queryClient.getQueryData(['reserva', 'reserva-102'])`).

### Regras puras e hooks (web) - produção

- [X] T011 [P] Implementar `packages/web/src/lib/fnrh_impressao.ts` até T007 passar: `rota_impressao_fnrh`, `LOGO_ALT_PADRAO = 'Logotipo do hotel'`, listas exportadas `OPCOES_DOCUMENTO`, `OPCOES_GENERO`, `OPCOES_TRANSPORTE`, `OPCOES_MOTIVO` (`as const`, rótulos bilíngues do modelo oficial), mapa `DOCUMENTO_POR_TIPO` (`rg`, `passaporte`), mapas de alias `ALIAS_GENERO`/`ALIAS_TRANSPORTE`/`ALIAS_MOTIVO`, matcher `resolver_opcao(valor, opcoes, alias)` com `normalizar` (NFD sem diacríticos, minúsculas, espaços ao redor de `/` removidos, espaços colapsados), `montar_fichas_impressao` (regra da caixa CPF, `residencia`, `acompanhantes`, `codigo_reserva`), `nome_exibicao_hotel`, `resolver_marca_hotel`. NÃO reusar `formatar_data` de `packages/web/src/lib/reserva_format.ts` para datas `YYYY-MM-DD` (ele usa `new Date(iso)`, que interpreta como UTC e desloca o dia em fusos negativos): formatar pelos 10 primeiros caracteres da string (`AAAA-MM-DD` → `DD/MM/AAAA`), validando com regex.
- [X] T012 [P] Implementar `packages/web/src/hooks/use_carregamento_imagem.ts` (`useCarregamentoImagem(src: string | null): EstadoImagem`, com flag de cancelamento no cleanup do `useEffect`) até T008 passar.
- [X] T013 [P] Implementar `packages/web/src/hooks/use_impressao_automatica.ts` (`useImpressaoAutomatica({ pronto, imprimir })`, `useRef` para disparar uma vez) até T009 passar.
- [X] T014 Implementar `packages/web/src/hooks/use_fichas_fnrh_impressao.ts` (`useFichasFnrhImpressao(reserva_id): EstadoFichasImpressao`) até T010 passar: `useQuery({ queryKey: ['reserva', reserva_id], queryFn: () => reservasService.get(reserva_id), retry: false })` + `useHotelConfiguracao()` de `packages/web/src/hooks/use_hotel_configuracao.ts`; 404 via `isAxiosError(error) && error.response?.status === 404` (constante `HTTP_NOT_FOUND`); a configuração só bloqueia enquanto `isLoading` (erro → sem marca); fichas via `montar_fichas_impressao`; `logo_src` = `tema?.logo_principal?.trim() || null`; `nome_hotel` via `nome_exibicao_hotel`.

**Checkpoint**: base pronta; API caracterizada; regras puras e hooks verdes.

---

## Phase 3: User Story 1 - Imprimir as fichas FNRH a partir do modal de check-in (Priority: P1) MVP

**Goal**: botão de impressora no modal abre a página de impressão em nova aba, com uma ficha por hóspede por folha A4 no modelo oficial bilíngue da FNRH (caixas de campo e listas de opções, sem tabelas), logotipo de fundo claro e janela de impressão automática.

**Independent Test**: no calendário, abrir "Confirmar check-in" da `reserva-102`, clicar "Imprimir fichas FNRH" → nova aba em `/reservas/reserva-102/fnrh/impressao` com 2 fichas no modelo oficial e logotipo; `window.print` chamado 1 vez; modal continua aberto e sem check-in.

### Tests (Red)

- [X] T015 [P] [US1] TEST: Criar `packages/web/src/components/reservas/ficha_fnrh_impressao.spec.tsx` montando as fichas com `montar_fichas_impressao` a partir de uma `Reserva` local (`RES-0102`, suíte 102, 2 hóspedes): renderiza `getByRole('article', { name: 'Ficha FNRH - Hóspede 1 de 2' })`; heading `FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES`; código da reserva, suíte, período e "Hóspede X de N" não aparecem como texto; marca `{ tipo: 'logo', src, alt: 'Pousada Mar Azul' }` → `getByRole('img', { name: 'Pousada Mar Azul' })` com `src`; marca `{ tipo: 'nome', texto: 'Pousada Mar Azul' }` → texto visível e nenhum `img`; marca `null` → sem `img` e sem nome; cada campo é um `role="group"` com nome = rótulo bilíngue exato (ex.: `Nome completo - Full name`, `CPF`, `Nº do documento - Document number`, `Residência permanente - Permanent Address`, `Email`, `Facebook (opcional)`, lista e ordem em spec FR-010) contendo o valor (vazio quando `''`; caixas sem dado no sistema, como `Celular - Cell Phone`, `Modelo - Model`, `Placa - Plate`, `Hora - Time`, `Registro - Record`, saem vazias); regra da caixa CPF (CPF preenchido e `Nº do documento` vazio só para `tipo_documento: 'cpf'`); 4 `radiogroup` com `aria-readonly="true"` (`Documento de identificação - Travel Document`, `Gênero - Gender`, `Meio de transporte - Arriving by`, `Motivo da viagem - Purpose of trip`) com um `radio` por item de `OPCOES_*` e `aria-checked="true"` só na opção marcada; texto `Assinatura do Hóspede - Guest signature`; grupo `PARA USO DO MEIO DE HOSPEDAGEM` com `UH nº - Room`, `Check-in`, `Check-out`, `Acompanhantes nº - Companions` e `FNRH nº` = código da reserva; nenhum texto `Embratur` nem `Responsável`; nenhuma `table` (sem `Table` da `ui`); `article` com `break-after-page break-inside-avoid last:break-after-auto print:h-[272mm] print:overflow-hidden print:p-0`; valor `'<script>alert(1)</script>'` aparece como texto literal.
- [X] T016 [P] [US1] TEST: Criar `packages/web/src/pages/_layouts/impressao.spec.tsx` com `MemoryRouter` + rotas (`/login` e uma filha sob `ImpressaoLayout`) e o `AuthProvider`/helper de sessão usado em `packages/web/src/contexts/auth_context.spec.tsx`: com sessão em `localStorage` renderiza o conteúdo da rota filha e NÃO renderiza sidebar/navbar (`queryByRole('navigation')` nulo); sem sessão redireciona para `/login`.
- [X] T017 [US1] TEST: Criar `packages/web/src/pages/app/reservas/[id]/fnrh/impressao/index.spec.tsx` (render com providers + `MemoryRouter` em `/reservas/reserva-102/fnrh/impressao` e rota `/reservas/:id/fnrh/impressao`; `window.print` espiado; `Image` fake como em T008, disparando `onload` sob demanda): (a) mostra `role="status"` "Carregando fichas FNRH..." e depois 2 `article` na ordem `Hóspede 1 de 2`, `Hóspede 2 de 2`; a ficha 2 contém `Carlos Lima` no grupo `Nome completo - Full name`; (b) config default (`tema: null`) → `window.print` chamado 1 vez após o carregamento; (c) com config com logo (`server.use`), `window.print` NÃO é chamado antes do `onload` da imagem e é chamado 1 vez depois; cada ficha tem `img` com nome `Pousada Mar Azul`; (d) clicar no botão `Imprimir` chama `window.print` de novo (total 2); o botão tem a classe `print:hidden`; (e) `document.title` é `Fichas FNRH - Reserva RES-0102 | HotelMind` (formato de `usePageTitle`); (f) existe um `<style>` com `@page` e `size: A4 portrait` no documento enquanto a página está montada.
- [X] T018 [P] [US1] TEST: Em `packages/web/src/components/reservas/modal_check_in_reserva.spec.tsx` passar `onImprimirFnrh = vi.fn()` no helper `render_modal` e adicionar `describe('ModalCheckInReserva - imprimir fichas FNRH')`: com `make_calendario_reservation_0102()` (pendências) e com reserva toda preenchida, existe `getByRole('button', { name: 'Imprimir fichas FNRH' })` e é o primeiro botão do rodapé (antes de `Preencher FNRH`/`Check-in`); clicar chama `onImprimirFnrh` com a reserva e NÃO chama `onConfirmar` nem `onOpenChange`; habilitado com `isPending: true`; desabilitado com `total_hospedes: 0, hospedes: []`; com `reservation: null` está desabilitado; ao passar o mouse/focar, a dica `Imprimir fichas FNRH` aparece (`findByRole('tooltip')`).
- [X] T019 [P] [US1] TEST: Em `packages/web/src/pages/app/reservas/calendario_check_in.spec.tsx` adicionar cenário: selecionar `reserva-102`, abrir "Check-in", clicar "Imprimir fichas FNRH" → `window.open` chamado com `('/reservas/reserva-102/fnrh/impressao', '_blank', 'noopener,noreferrer')`; o diálogo "Confirmar check-in" continua aberto; nenhuma requisição `PATCH /reservas/:id/status` (verificar `ultimo_corpo_alterar_status()` inalterado).

### Implementation (Green)

- [X] T020 [P] [US1] Criar `packages/web/src/components/reservas/ficha_fnrh_impressao.tsx` (`FichaFnrhImpressao({ ficha, marca })`, contrato em `contracts/ui_contracts.md`) até T015 passar: `<article aria-label=...>` com `break-after-page break-inside-avoid last:break-after-auto`, cartão A4 em tela (`mx-auto mb-6 w-[210mm] bg-white text-black p-[12mm] shadow`) e na impressão `print:h-[272mm] print:overflow-hidden print:p-0 print:w-auto print:mb-0 print:shadow-none` (margem só do `@page`); constante `TITULO_FICHA = 'FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES'`; subcomponentes locais `Marca`, `Campo` (`role="group"`, `aria-label` = rótulo bilíngue, caixa `min-h-[13mm]` com rótulo e valor), `Linha` (grid de colunas), `Opcoes` (`role="radiogroup"` `aria-readonly="true"`, itens `role="radio"` com `aria-checked` e glifo `●`/`○` `aria-hidden`, alimentados por `OPCOES_*` de `@/lib/fnrh_impressao`) e `CaixaReservada` (`role="group"` `PARA USO DO MEIO DE HOSPEDAGEM`, com `FNRH nº` = `ficha.codigo_reserva`); campo `CPF` = `ficha.cpf`; linha `Assinatura do Hóspede - Guest signature`; sem `Table` da `ui`, sem caixa Embratur, sem `Responsável`; logotipo com altura máxima fixa por constante; textos só como filhos React.
- [X] T021 [P] [US1] Criar `packages/web/src/pages/_layouts/impressao.tsx` (`ImpressaoLayout`: `useAuth()`; sem sessão `<Navigate to="/login" replace />`; senão `<main className="min-h-screen bg-muted print:min-h-0 print:bg-white"><Outlet /></main>`, o `print:min-h-0` evita folha extra) até T016 passar.
- [X] T022 [US1] Criar `packages/web/src/pages/app/reservas/[id]/fnrh/impressao/index.tsx` (`FichasFnrhImpressaoPage`) até T017 passar: `useParams` → `useFichasFnrhImpressao`; `useCarregamentoImagem(estado.tipo === 'pronta' ? estado.logo_src : null)`; `resolver_marca_hotel`; `useImpressaoAutomatica({ pronto: estado.tipo === 'pronta' && imagem !== 'carregando', imprimir: () => window.print() })`; `usePageTitle` de `packages/web/src/hooks/use_document_title.ts` com `Fichas FNRH - Reserva <código>`; `<style>` com a constante `ESTILO_PAGINA_A4 = '@page { size: A4 portrait; margin: 12mm; }'`; botão `Imprimir` (`Button`, ícone `Printer`, `print:hidden`); estado `carregando` → `role="status"` "Carregando fichas FNRH...". Os estados de erro podem renderizar um `role="alert"` genérico aqui; as mensagens finais vêm em T030.
- [X] T023 [US1] Em `packages/web/src/routes.tsx` adicionar um bloco `{ element: <ImpressaoLayout />, children: [{ path: '/reservas/:id/fnrh/impressao', element: <FichasFnrhImpressaoPage /> }] }` (fora do `AppLayout`).
- [X] T024 [US1] Em `packages/web/src/components/reservas/modal_check_in_reserva.tsx` adicionar a prop `onImprimirFnrh: (reservation: Reservation) => void` e, como primeiro elemento das duas variações do `DialogFooter`, `Tooltip` + `TooltipTrigger asChild` + `Button type="button" variant="outline" size="icon" aria-label="Imprimir fichas FNRH" disabled={!reservation || reservation.total_hospedes === 0}` com `<Printer aria-hidden="true" />` (lucide-react) e `TooltipContent` "Imprimir fichas FNRH" (constante `ROTULO_IMPRIMIR_FNRH`); clique → `reservation && onImprimirFnrh(reservation)`. Garantir `TooltipProvider` (usar o já existente na árvore ou envolver localmente) até T018 passar.
- [X] T025 [US1] Em `packages/web/src/pages/app/reservas/calendario.tsx` adicionar `handleImprimirFnrh(reserva: { id: string })` → `window.open(rota_impressao_fnrh(reserva.id), '_blank', 'noopener,noreferrer')` (de `@/lib/fnrh_impressao`) e passá-lo como `onImprimirFnrh` ao `ModalCheckInReserva` até T019 passar; rodar também `src/pages/app/reservas/calendario.spec.tsx` e `calendario_selecao.spec.tsx`.

### E2E

- [X] T026 [US1] TEST: Criar `packages/web/src/tests/reservas/calendario_imprimir_fnrh.e2e.ts` (usar `abrir_calendario`, `barra_de`, `QUARTO_102_ID` de `packages/web/src/tests/utils/calendario_reservas.ts` e o `addInitScript` de `window.print` das Regras de teste): selecionar a barra de `reserva-102` em 2026-12-02, abrir "Check-in", clicar `Imprimir fichas FNRH` capturando `page.context().waitForEvent('page')`; na nova aba: URL `/reservas/reserva-102/fnrh/impressao`; 2 `article` (`Ficha FNRH - Hóspede 1 de 2`, `... 2 de 2`); cada uma com `img` de nome `Pousada Mar Azul`, heading `FNRH - FICHA NACIONAL DE REGISTRO DE HÓSPEDES`, grupo `Nome completo - Full name` e nenhuma `table`; ficha 2 tem `Carlos Lima`; `__impressoes` = 1 (`expect.poll`); sem `navigation` (sidebar) na página; com viewport da área útil A4 (703 px) e `nova_aba.emulateMedia({ media: 'print' })` nenhuma ficha transborda (`scrollHeight - clientHeight <= 0`) e o botão `Imprimir` fica oculto; segundo teste: `nova_aba.pdf({ preferCSSPageSize: true })` gera exatamente 2 páginas (uma A4 por ficha, sem folha extra); na aba original o diálogo "Confirmar check-in" continua visível e a barra não tem `data-status="check_in"`.

**Checkpoint**: US1 entregue e testável sozinha (MVP).

---

## Phase 4: User Story 2 - Remover "O preenchimento é opcional." do modal (Priority: P2)

**Goal**: o texto sai do bloco de fichas pendentes; contadores e lista ficam.

**Independent Test**: modal da `reserva-102` mostra "2 fichas FNRH pendentes" e a lista, sem o texto.

### Tests (Red)

- [X] T027 [US2] TEST: Em `packages/web/src/components/reservas/modal_check_in_reserva.spec.tsx` renomear o teste `'lists the pending forms and says filling is optional'` para `'lists the pending forms without the optional-filling notice'`, trocar a asserção `getByText('O preenchimento é opcional.')` por `expect(within(dialog).queryByText('O preenchimento é opcional.')).toBeNull()` (mantendo as asserções de contadores e lista) e adicionar a mesma ausência para uma reserva toda preenchida.

### Implementation (Green)

- [X] T028 [US2] Em `packages/web/src/components/reservas/modal_check_in_reserva.tsx` remover o `<p className="text-muted-foreground">O preenchimento é opcional.</p>` do bloco `tem_pendencias` até T027 passar.

### E2E

- [X] T029 [US2] TEST: Em `packages/web/src/tests/reservas/calendario_check_in_fnrh.e2e.ts` adicionar teste: `abrir_check_in_da_102(page)` → `await expect(dialog.getByText('O preenchimento é opcional.')).toHaveCount(0)` e `dialog.getByText('Carlos Lima - Rascunho')` visível.

**Checkpoint**: US2 entregue.

---

## Phase 5: User Story 3 - Robustez, ausência de logotipo e isolamento entre hotéis (Priority: P3)

**Goal**: mensagens claras sem janela de impressão para reserva inexistente/de outro hotel, sem hóspedes ou erro; fallback de cabeçalho sem logotipo. Isolamento de API coberto por T003.

**Independent Test**: abrir a URL de impressão para id desconhecido, `reserva-sem-hospedes`, falha 500 e hotel sem logotipo; verificar mensagens e chamadas de `window.print`.

### Tests (Red)

- [X] T030 [US3] TEST: Em `packages/web/src/pages/app/reservas/[id]/fnrh/impressao/index.spec.tsx` adicionar `describe('estados de erro e fallback')`: id `reserva-de-outro-hotel` (404 do MSW) → `role="alert"` com `Reserva não encontrada`, nenhum `article`, `window.print` não chamado; `reserva-sem-hospedes` → alerta `Nenhuma ficha FNRH cadastrada para esta reserva`, sem print; `GET /reservas/:id` 500 → alerta `Não foi possível carregar as fichas FNRH`, sem print; config com `nome_fantasia: 'Pousada Mar Azul'` e `tema: null` → cada ficha mostra `Pousada Mar Azul` em texto, sem `img`, print 1 vez; config com `nome_fantasia: ''`, `nome_hotel: 'Hotel Mar Azul'` → `Hotel Mar Azul`; logo com `onerror` disparado → sem `img`, nome em texto, print 1 vez; config 500 → fichas sem `img` e sem nome, print 1 vez.

### Implementation (Green)

- [X] T031 [US3] Em `packages/web/src/pages/app/reservas/[id]/fnrh/impressao/index.tsx` renderizar, por estado, `role="alert"` com as constantes `MENSAGEM_NAO_ENCONTRADA = 'Reserva não encontrada'`, `MENSAGEM_SEM_FICHAS = 'Nenhuma ficha FNRH cadastrada para esta reserva'`, `MENSAGEM_ERRO = 'Não foi possível carregar as fichas FNRH'` (sem botão `Imprimir` nesses estados) e confirmar o fallback de marca via `resolver_marca_hotel` com `imagem === 'falhou'` até T030 passar.

### E2E

- [X] T032 [US3] TEST: Criar `packages/web/src/tests/reservas/fnrh_impressao_erros.e2e.ts` (login via `login_as_staff` de `packages/web/src/tests/utils/login_as_staff.ts`, `addInitScript` de `window.print`, navegação direta por `page.goto`): `/reservas/reserva-de-outro-hotel/fnrh/impressao` → `Reserva não encontrada`, `__impressoes` = 0, nenhum `article`; `/reservas/reserva-sem-hospedes/fnrh/impressao` → `Nenhuma ficha FNRH cadastrada para esta reserva`, `__impressoes` = 0; sem login (contexto novo, `page.goto` direto) → URL `/login`.

**Checkpoint**: todas as histórias entregues.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T033 Rodar os comandos de `specs/033-fnrh-print/quickstart.md` (apenas os arquivos listados, Vitest + Playwright + api) e corrigir falhas.
- [X] T034 Rodar `pnpm biome check --write packages/web packages/api` na raiz e resolver os avisos restantes nos arquivos tocados.
- [X] T035 Revisão final: nenhum `as` fora de fronteira nos arquivos novos (só `as const` nas listas `OPCOES_*`), nenhum literal mágico (listas de opções, título, rota, mensagens, estilo `@page` em constantes), nenhum componente em `src/pages/**` além de `index.tsx`, nenhum `hotel_id` lido da URL.

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → (US2 ∥ US3).
- T002 antes de T007–T014 e T015. T005/T006 antes de T010, T017, T026, T030, T032. T003 → T004.
- Testes antes da produção correspondente: T007→T011, T008→T012, T009→T013, T010→T014, T015→T020, T016→T021, T017→T022/T023, T018→T024, T019→T025, T027→T028, T030→T031.
- E2E por história depois da produção da história: T026 após T020–T025; T029 após T028; T032 após T031.
- US2 é independente de US1 em código, mas T024 e T028 editam o mesmo arquivo: executar em sequência.
- US3 depende da página criada em US1 (T022).

## Parallel Examples

- Phase 2 (qa-tester): T003, T005, T006, T007, T008, T009 em paralelo; T010 após T005/T006.
- Phase 2 (fullstack-specialist): T011, T012, T013 em paralelo; T014 após T011.
- US1 testes: T015, T016, T018, T019 em paralelo; T017 após T005/T006.
- US1 produção: T020 e T021 em paralelo; depois T022 → T023; T024 → T025.

## Implementation Strategy

1. MVP = Phases 1–3 (US1): impressão funcional a partir do modal.
2. US2 (ajuste de texto) pode ser entregue em seguida, isoladamente.
3. US3 fecha robustez e isolamento.
4. Polish: quickstart, Biome, revisão.
